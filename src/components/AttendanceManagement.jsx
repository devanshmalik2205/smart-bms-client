import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CheckSquare, Edit2, Plus, Trash2, X, AlertTriangle, Users,
  MapPin, Wifi, Clock, LogIn, LogOut, RefreshCw, ShieldOff,
  CheckCircle, XCircle, Loader2,
} from 'lucide-react';
import apiClient from '../services/apiClient';
import { ATTENDANCE_TIMES, getDistanceMeters } from '../config/workforceConfig';
import { useBranches } from '../context/BranchContext';

// ─── Permission matrix ────────────────────────────────────────────────────────
const CAN_FULL_CRUD = ['SA', 'PA', 'HR'];
const CAN_MARK = ['BM', 'DM'];
const CAN_VIEW_ALL = ['SA', 'PA', 'HR', 'BM', 'DM', 'CEO'];

const hasFull = (rc) => CAN_FULL_CRUD.includes(rc);
const canMark = (rc) => CAN_MARK.includes(rc);
const viewAll = (rc) => CAN_VIEW_ALL.includes(rc);

// ─── Status colour map ────────────────────────────────────────────────────────
const STATUS_STYLES = {
  Present: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60', dot: 'bg-emerald-500' },
  Absent: { badge: 'bg-red-50     text-red-700     border-red-200     dark:bg-red-950/40     dark:text-red-300     dark:border-red-800/60', dot: 'bg-red-500' },
  'Half Day': { badge: 'bg-orange-50  text-orange-700  border-orange-200  dark:bg-orange-950/40  dark:text-orange-300  dark:border-orange-800/60', dot: 'bg-orange-500' },
  'On Leave': { badge: 'bg-purple-50  text-purple-700  border-purple-200  dark:bg-purple-950/40  dark:text-purple-300  dark:border-purple-800/60', dot: 'bg-purple-500' },
  Late: { badge: 'bg-amber-50   text-amber-700   border-amber-200   dark:bg-amber-950/40   dark:text-amber-300   dark:border-amber-800/60', dot: 'bg-amber-500' },
  Holiday: { badge: 'bg-slate-50   text-slate-600   border-slate-200   dark:bg-slate-800      dark:text-slate-300   dark:border-slate-600', dot: 'bg-slate-400' },
};

const getStyle = (status) => STATUS_STYLES[status] || STATUS_STYLES.Absent;

// ─── Time helpers ─────────────────────────────────────────────────────────────
const fmt12 = (hhmm) => {
  if (!hhmm) return '—';
  const [h, m] = String(hhmm).split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// ─────────────────────────────────────────────────────────────────────────────
export default function AttendanceManagement({ onBack, isDark, user }) {
  const roleCode = user?.roleCode || 'EMP';
  const userId = Number(user?.id);
  const isEmp = roleCode === 'EMP';
  const canWrite = hasFull(roleCode) || canMark(roleCode);
  const showAll = viewAll(roleCode);

  // ─── Dynamic Branch Geofencing from Context ─────────────────────────────
  const { getAssignedBranch } = useBranches();
  const assignedBranch = useMemo(() => {
    return getAssignedBranch(user?.branch_id || user?.branchId) || {
      branch_name: 'Assigned Branch',
      latitude: 28.198169,
      longitude: 76.637184,
      radius_meters: 1000,
    };
  }, [getAssignedBranch, user]);

  const targetLat = Number(assignedBranch.latitude) || 28.198169;
  const targetLon = Number(assignedBranch.longitude) || 76.637184;
  const targetRad = Number(assignedBranch.radius_meters) || 1000;
  const targetName = assignedBranch.branch_name || assignedBranch.label || 'Assigned Branch';

  // ─── Admin state ────────────────────────────────────────────────────────
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // ─── EMP state ──────────────────────────────────────────────────────────
  const [todayRecord, setTodayRecord] = useState(undefined); // undefined = loading, null = no record
  const [halfDay, setHalfDay] = useState(null);      // approved half-day record for today
  const [historyRows, setHistoryRows] = useState([]);
  const [gpsStatus, setGpsStatus] = useState('idle');    // idle | checking | ok | denied | far
  const [gpsDistance, setGpsDistance] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // ─── Live clock (updates every second) ──────────────────────────────────
  useEffect(() => {
    const tick = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  // ─── On mount ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isEmp) {
      fetchTodayRecord();
      fetchHalfDayStatus();
      fetchMyHistory();
    } else {
      fetchAllAttendance();
    }
  }, []);

  // ─── GPS verification ─────────────────────────────────────────────────────
  const checkGPS = useCallback(() => {
    setGpsStatus('checking');
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = Math.round(
          getDistanceMeters(pos.coords.latitude, pos.coords.longitude, targetLat, targetLon)
        );
        setGpsDistance(dist);
        if (dist <= targetRad) {
          setGpsStatus('ok');
          setGpsError('');
        } else {
          setGpsStatus('far');
          setGpsError(`You are ${dist}m from ${targetName}. Must be within ${targetRad}m.`);
        }
      },
      (err) => {
        setGpsStatus('denied');
        setGpsError(
          err.code === 1
            ? 'Location access denied. Please allow GPS in your browser settings.'
            : 'Unable to determine your location. Please try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, [targetLat, targetLon, targetRad, targetName]);

  useEffect(() => {
    if (isEmp) checkGPS();
  }, [isEmp, checkGPS]);

  // ─── EMP data fetchers ────────────────────────────────────────────────────
  const fetchTodayRecord = async () => {
    try {
      const res = await apiClient.get(`/api/attendance/today/${userId}`);
      setTodayRecord(res.data);
    } catch {
      setTodayRecord(null);
    }
  };

  const fetchHalfDayStatus = async () => {
    try {
      const res = await apiClient.get(`/api/leaves/halfday-today/${userId}`);
      setHalfDay(res.data);
    } catch {
      setHalfDay(null);
    }
  };

  const fetchMyHistory = async () => {
    try {
      const res = await apiClient.get('/api/attendance');
      const all = Array.isArray(res.data) ? res.data : [];
      setHistoryRows(all.filter((r) => Number(r.employee_id) === userId));
    } catch {
      setHistoryRows([]);
    }
  };

  // ─── Admin data fetcher ───────────────────────────────────────────────────
  const fetchAllAttendance = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get('/api/attendance');
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch attendance records');
    } finally {
      setIsLoading(false);
    }
  };

  // ─── EMP: time-gate logic ─────────────────────────────────────────────────
  const isAfterTime = (h, m) => {
    const now = currentTime;
    return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
  };

  const checkInAllowed = isAfterTime(ATTENDANCE_TIMES.checkIn.hour, ATTENDANCE_TIMES.checkIn.minute);
  const checkOutAllowed = (() => {
    if (!halfDay?.approved_checkout_time) {
      return isAfterTime(ATTENDANCE_TIMES.checkOut.hour, ATTENDANCE_TIMES.checkOut.minute);
    }
    const [h, m] = halfDay.approved_checkout_time.split(':').map(Number);
    return isAfterTime(h, m);
  })();

  const timeUntil = (h, m) => {
    const now = currentTime;
    const minsLeft = (h * 60 + m) - (now.getHours() * 60 + now.getMinutes());
    if (minsLeft <= 0) return null;
    return minsLeft >= 60
      ? `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`
      : `${minsLeft}m`;
  };

  // ─── Check-In ─────────────────────────────────────────────────────────────
  const handleCheckIn = async () => {
    if (!checkInAllowed || gpsStatus !== 'ok' || todayRecord || checkingIn) return;
    setCheckingIn(true);
    setError(null);
    // Re-verify GPS on click for accuracy
    try {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const dist = Math.round(
              getDistanceMeters(pos.coords.latitude, pos.coords.longitude, targetLat, targetLon)
            );
            setGpsDistance(dist);
            if (dist <= targetRad) { setGpsStatus('ok'); resolve(); }
            else { setGpsStatus('far'); reject(new Error(`You are ${dist}m from ${targetName}. Must be within ${targetRad}m.`)); }
          },
          (err) => { setGpsStatus('denied'); reject(new Error('Location access denied.')); },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
      const res = await apiClient.post('/api/attendance/checkin', { employee_id: userId });
      setTodayRecord(res.data);
    } catch (err) {
      setError(err.message || 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  // ─── Check-Out ────────────────────────────────────────────────────────────
  const handleCheckOut = async () => {
    if (!checkOutAllowed || gpsStatus !== 'ok' || !todayRecord || todayRecord.check_out_time || checkingOut) return;
    setCheckingOut(true);
    setError(null);
    try {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const dist = Math.round(
              getDistanceMeters(pos.coords.latitude, pos.coords.longitude, targetLat, targetLon)
            );
            setGpsDistance(dist);
            if (dist <= targetRad) { setGpsStatus('ok'); resolve(); }
            else { setGpsStatus('far'); reject(new Error(`You are ${dist}m from ${targetName}. Must be within ${targetRad}m.`)); }
          },
          (err) => { setGpsStatus('denied'); reject(new Error('Location access denied.')); },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
      const isHalfDay = !!halfDay?.approved_checkout_time;
      const res = await apiClient.put(`/api/attendance/checkout/${todayRecord.attendance_id}`, { is_half_day: isHalfDay });
      setTodayRecord(res.data);
    } catch (err) {
      setError(err.message || 'Check-out failed');
    } finally {
      setCheckingOut(false);
    }
  };

  // ─── Admin CRUD helpers ───────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!hasFull(roleCode)) return;
    if (!window.confirm('Delete this attendance record?')) return;
    setError(null);
    try {
      await apiClient.delete(`/api/attendance/${id}`);
      setRows((prev) => prev.filter((r) => r.attendance_id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const fd = new FormData(e.target);
      const empId = parseInt(fd.get('employee_id') || '1', 10);
      const checkIn = fd.get('check_in_time');
      const checkOut = fd.get('check_out_time');
      const [h1, m1] = checkIn.split(':').map(Number);
      const [h2, m2] = checkOut.split(':').map(Number);
      const hrs = Math.max(0, parseFloat((((h2 * 60 + m2) - (h1 * 60 + m1)) / 60).toFixed(2)));

      const payload = {
        employee_id: empId,
        attendance_date: fd.get('attendance_date'),
        attendance_status: fd.get('attendance_status'),
        check_in_time: checkIn,
        check_out_time: checkOut,
        total_hours: hrs,
      };

      if (editingItem) {
        await apiClient.put(`/api/attendance/${editingItem.attendance_id}`, payload);
      } else {
        await apiClient.post('/api/attendance', payload);
      }
      await fetchAllAttendance();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save');
    } finally {
      setIsLoading(false);
    }
  };

  const visibleRows = useMemo(() => {
    const base = Array.isArray(rows) ? rows : [];
    if (!showAll) return base.filter((r) => Number(r.employee_id) === userId);
    return base;
  }, [rows, showAll, userId]);

  const inp = `w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500`;

  // ─── GPS status indicator ─────────────────────────────────────────────────
  const GPSBadge = () => {
    const states = {
      idle: { color: 'text-slate-400', icon: <MapPin className="h-3.5 w-3.5" />, label: 'Checking location…' },
      checking: { color: 'text-blue-500', icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />, label: 'Detecting location…' },
      ok: { color: 'text-emerald-500', icon: <CheckCircle className="h-3.5 w-3.5" />, label: `${targetName} — ${gpsDistance}m away` },
      far: { color: 'text-rose-500', icon: <XCircle className="h-3.5 w-3.5" />, label: gpsError },
      denied: { color: 'text-amber-500', icon: <XCircle className="h-3.5 w-3.5" />, label: gpsError },
    };
    const s = states[gpsStatus] || states.idle;
    return (
      <div className={`flex items-center gap-1.5 text-xs font-medium ${s.color}`}>
        {s.icon} <span>{s.label}</span>
        {(gpsStatus === 'far' || gpsStatus === 'denied') && (
          <button onClick={checkGPS} className="ml-1 underline hover:no-underline flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        )}
      </div>
    );
  };

  // ─── EMP: today attendance status display ─────────────────────────────────
  const TodayStatusCard = () => {
    if (todayRecord === undefined) {
      return <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />;
    }

    const checkedIn = !!todayRecord?.check_in_time;
    const checkedOut = !!todayRecord?.check_out_time;
    const status = todayRecord?.attendance_status || null;

    let statusLabel, statusColor, statusDot;
    if (!todayRecord) {
      statusLabel = 'Not Checked In';
      statusColor = 'text-slate-500 dark:text-slate-400';
      statusDot = 'bg-slate-400';
    } else if (checkedIn && !checkedOut) {
      statusLabel = 'In Office';
      statusColor = 'text-emerald-600 dark:text-emerald-400';
      statusDot = 'bg-emerald-500';
    } else if (checkedOut) {
      statusLabel = status || 'Checked Out';
      statusColor = status === 'Half Day' ? 'text-orange-600 dark:text-orange-400' : 'text-blue-600 dark:text-blue-400';
      statusDot = status === 'Half Day' ? 'bg-orange-500' : 'bg-blue-500';
    }

    return (
      <div className={`rounded-2xl border px-5 py-4 flex items-center justify-between ${!todayRecord ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/30' :
          checkedOut ? 'border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/20' :
            'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/20'
        }`}>
        <div className="flex items-center gap-3">
          <span className={`h-3 w-3 rounded-full ${statusDot} ${!checkedOut && checkedIn ? 'animate-pulse' : ''}`} />
          <div>
            <p className={`font-semibold text-base ${statusColor}`}>{statusLabel}</p>
            {checkedIn && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                In: {fmt12(todayRecord.check_in_time)}
                {checkedOut && ` · Out: ${fmt12(todayRecord.check_out_time)} · ${todayRecord.total_hours || '—'} hrs`}
              </p>
            )}
          </div>
        </div>
        {halfDay && (
          <span className="text-xs px-2.5 py-1 rounded-full border border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300 font-medium">
            Half Day Approved · Out by {halfDay.approved_checkout_time}
          </span>
        )}
      </div>
    );
  };

  // ─── EMP view ─────────────────────────────────────────────────────────────
  if (isEmp) {
    const alreadyCheckedIn = !!todayRecord?.check_in_time;
    const alreadyCheckedOut = !!todayRecord?.check_out_time;
    const gpsOk = gpsStatus === 'ok';

    const checkInBtnEnabled = checkInAllowed && gpsOk && !alreadyCheckedIn && !checkingIn;
    const checkOutBtnEnabled = checkOutAllowed && gpsOk && alreadyCheckedIn && !alreadyCheckedOut && !checkingOut;

    const checkInCountdown = !checkInAllowed ? timeUntil(ATTENDANCE_TIMES.checkIn.hour, ATTENDANCE_TIMES.checkIn.minute) : null;
    const checkOutCountdown = !checkOutAllowed && !halfDay ? timeUntil(ATTENDANCE_TIMES.checkOut.hour, ATTENDANCE_TIMES.checkOut.minute) : null;

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-6 sm:px-8 border-b border-slate-200 dark:border-slate-700">
            {onBack && (
              <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                ← Back to Modules
              </button>
            )}
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">My Attendance</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {fmtDate(new Date())}
            </p>
          </div>

          <div className="px-6 sm:px-8 py-6 space-y-5">
            {error && (
              <div className="bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            {/* GPS status */}
            <div className="flex items-center justify-between">
              <GPSBadge />
              <span className="text-xs text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>

            {/* Today status */}
            <TodayStatusCard />

            {/* Check-In / Check-Out buttons */}
            <div className="grid grid-cols-2 gap-4">
              {/* CHECK IN */}
              <div className={`rounded-2xl border p-5 flex flex-col gap-3 transition-colors ${alreadyCheckedIn
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B]'
                }`}>
                <div className="flex items-center gap-2">
                  <LogIn className={`h-5 w-5 ${alreadyCheckedIn ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Check In</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {alreadyCheckedIn ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      ✓ Checked in at {fmt12(todayRecord.check_in_time)}
                    </span>
                  ) : checkInAllowed ? (
                    'Check-in is now open'
                  ) : (
                    <span>Opens in <strong>{checkInCountdown}</strong> (9:15 AM)</span>
                  )}
                </div>
                <button
                  onClick={handleCheckIn}
                  disabled={!checkInBtnEnabled || alreadyCheckedIn}
                  className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${alreadyCheckedIn
                      ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 cursor-default'
                      : checkInBtnEnabled
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:-translate-y-0.5'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                >
                  {checkingIn ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Verifying…</>
                  ) : alreadyCheckedIn ? (
                    <><CheckCircle className="h-4 w-4" /> Checked In</>
                  ) : !gpsOk && !alreadyCheckedIn ? (
                    <><MapPin className="h-4 w-4" /> GPS Required</>
                  ) : !checkInAllowed ? (
                    <><Clock className="h-4 w-4" /> Locked</>
                  ) : (
                    <><LogIn className="h-4 w-4" /> Check In Now</>
                  )}
                </button>
              </div>

              {/* CHECK OUT */}
              <div className={`rounded-2xl border p-5 flex flex-col gap-3 transition-colors ${alreadyCheckedOut
                  ? 'border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/20'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B]'
                }`}>
                <div className="flex items-center gap-2">
                  <LogOut className={`h-5 w-5 ${alreadyCheckedOut ? 'text-blue-500' : 'text-slate-400'}`} />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Check Out</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {alreadyCheckedOut ? (
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      ✓ Checked out at {fmt12(todayRecord.check_out_time)}
                    </span>
                  ) : halfDay?.approved_checkout_time ? (
                    <span className="text-orange-600 dark:text-orange-400">
                      Half Day — early checkout at {fmt12(halfDay.approved_checkout_time)}
                    </span>
                  ) : checkOutAllowed ? (
                    'Check-out is now open'
                  ) : (
                    <span>Opens in <strong>{checkOutCountdown}</strong> (5:15 PM)</span>
                  )}
                </div>
                <button
                  onClick={handleCheckOut}
                  disabled={!checkOutBtnEnabled || alreadyCheckedOut || !alreadyCheckedIn}
                  className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${alreadyCheckedOut
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 cursor-default'
                      : checkOutBtnEnabled
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:-translate-y-0.5'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                >
                  {checkingOut ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Verifying…</>
                  ) : alreadyCheckedOut ? (
                    <><CheckCircle className="h-4 w-4" /> Checked Out</>
                  ) : !alreadyCheckedIn ? (
                    <><LogOut className="h-4 w-4" /> Check In First</>
                  ) : !gpsOk ? (
                    <><MapPin className="h-4 w-4" /> GPS Required</>
                  ) : !checkOutAllowed ? (
                    <><Clock className="h-4 w-4" /> Locked</>
                  ) : (
                    <><LogOut className="h-4 w-4" /> Check Out Now</>
                  )}
                </button>
              </div>
            </div>

            {/* GPS off-range warning */}
            {(gpsStatus === 'far' || gpsStatus === 'denied') && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-700/40 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Location verification required</p>
                  <p className="mt-0.5 text-xs opacity-80">{gpsError}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* My attendance history */}
        <div className="bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">My Attendance History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-700">
                <tr>
                  {['Date', 'Check In', 'Check Out', 'Hours', 'Status'].map((h) => (
                    <th key={h} className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {historyRows.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No history yet.</td></tr>
                ) : (
                  historyRows.map((row) => {
                    const st = row.attendance_status || 'Present';
                    const s = getStyle(st);
                    return (
                      <tr key={row.attendance_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3 text-slate-700 dark:text-slate-300">{row.attendance_date || row.date || '—'}</td>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{fmt12(row.check_in_time)}</td>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{fmt12(row.check_out_time)}</td>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{row.total_hours || '—'}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${s.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} /> {st}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ─── Admin / Manager view ─────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                  ← Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Attendance Management</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Track employee check-in, check-out, and daily attendance status.</p>
            </div>
            {canWrite && (
              <button onClick={() => { setEditingItem(null); setIsModalOpen(true); }}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-sm transition-colors">
                <Plus className="h-4 w-4" /> Mark Attendance
              </button>
            )}
          </div>
        </div>

        <div>
          {error && (
            <div className="m-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-700">
                <tr>
                  {['Employee', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', ...(canWrite ? ['Actions'] : [])].map((h) => (
                    <th key={h} className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-[#1E293B]">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: canWrite ? 7 : 6 }).map((__, j) => (
                      <td key={j} className="px-5 py-4"><div className="h-4 rounded bg-slate-200 dark:bg-slate-700/50 animate-pulse" /></td>
                    ))}</tr>
                  ))
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="px-5 py-16 text-center">
                      <div className="mx-auto max-w-xs flex flex-col items-center">
                        <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3 mb-3"><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{canWrite ? "No records yet. Click 'Mark Attendance' to add." : 'No records found.'}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const st = row.attendance_status || row.status || 'Present';
                    const s = getStyle(st);
                    return (
                      <tr key={row.attendance_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                          {row.employee_name || `#${row.employee_id}`}
                          <div className="text-xs font-normal text-slate-400">ID #{row.employee_id}</div>
                        </td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{row.attendance_date || row.date || '—'}</td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{fmt12(row.check_in_time)}</td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{fmt12(row.check_out_time)}</td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{row.total_hours || '—'}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${s.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} /> {st}
                          </span>
                        </td>
                        {canWrite && (
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => { setEditingItem(row); setIsModalOpen(true); }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"><Edit2 className="h-4 w-4" /></button>
                              {hasFull(roleCode) && (
                                <button onClick={() => handleDelete(row.attendance_id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"><Trash2 className="h-4 w-4" /></button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Admin Modal */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{editingItem ? 'Edit Attendance' : 'Mark Attendance'}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Hours are auto-calculated from check-in and check-out.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
            </div>
            {error && (
              <div className="mx-6 mt-4 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Employee ID *</label>
                <input type="number" required name="employee_id" defaultValue={editingItem?.employee_id || ''} placeholder="e.g. 5" className={inp} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Date *</label>
                <input type="date" required name="attendance_date" defaultValue={editingItem?.attendance_date || new Date().toISOString().slice(0, 10)} className={inp} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Check In *</label>
                <input type="time" required name="check_in_time" defaultValue={(editingItem?.check_in_time || '09:15').slice(0, 5)} className={inp} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Check Out *</label>
                <input type="time" required name="check_out_time" defaultValue={(editingItem?.check_out_time || '17:15').slice(0, 5)} className={inp} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Status</label>
                <select name="attendance_status" defaultValue={editingItem?.attendance_status || 'Present'} className={inp}>
                  {['Present', 'Absent', 'Late', 'Half Day', 'On Leave', 'Holiday'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
                <button type="submit" disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors">
                  {isLoading ? 'Saving…' : editingItem ? 'Save Changes' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
