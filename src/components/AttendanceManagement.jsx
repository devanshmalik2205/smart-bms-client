import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  CheckSquare, Edit2, Plus, Trash2, X, AlertTriangle, Users,
  MapPin, Clock, LogIn, LogOut, RefreshCw,
  CheckCircle, XCircle, Loader2, Search, Filter, TrendingUp, User,
  Fingerprint, ShieldAlert, Wifi, WifiOff,
} from 'lucide-react';
import apiClient from '../services/apiClient';
import { getDistanceMeters, hasWorkforceAccess } from '../config/workforceConfig';
import { useBranches } from '../context/BranchContext';
import GlassDatePicker from './common/GlassDatePicker';
import GlassTimePicker from './common/GlassTimePicker';

// ─── Status colour map ────────────────────────────────────────────────────────
const STATUS_STYLES = {
  Present: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60', dot: 'bg-emerald-500' },
  present: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60', dot: 'bg-emerald-500' },
  Absent: { badge: 'bg-rose-50     text-rose-700     border-rose-200     dark:bg-rose-950/40     dark:text-rose-300     dark:border-rose-800/60', dot: 'bg-rose-500' },
  absent: { badge: 'bg-rose-50     text-rose-700     border-rose-200     dark:bg-rose-950/40     dark:text-rose-300     dark:border-rose-800/60', dot: 'bg-rose-500' },
  'Half Day': { badge: 'bg-orange-50  text-orange-700  border-orange-200  dark:bg-orange-950/40  dark:text-orange-300  dark:border-orange-800/60', dot: 'bg-orange-500' },
  half_day: { badge: 'bg-orange-50  text-orange-700  border-orange-200  dark:bg-orange-950/40  dark:text-orange-300  dark:border-orange-800/60', dot: 'bg-orange-500' },
  'On Leave': { badge: 'bg-purple-50  text-purple-700  border-purple-200  dark:bg-purple-950/40  dark:text-purple-300  dark:border-purple-800/60', dot: 'bg-purple-500' },
  on_leave: { badge: 'bg-purple-50  text-purple-700  border-purple-200  dark:bg-purple-950/40  dark:text-purple-300  dark:border-purple-800/60', dot: 'bg-purple-500' },
  Late: { badge: 'bg-amber-50   text-amber-700   border-amber-200   dark:bg-amber-950/40   dark:text-amber-300   dark:border-amber-800/60', dot: 'bg-amber-500' },
  late: { badge: 'bg-amber-50   text-amber-700   border-amber-200   dark:bg-amber-950/40   dark:text-amber-300   dark:border-amber-800/60', dot: 'bg-amber-500' },
  Holiday: { badge: 'bg-cyan-50   text-cyan-700   border-cyan-200   dark:bg-cyan-950/40      dark:text-cyan-300   dark:border-cyan-800/60', dot: 'bg-cyan-500' },
  holiday: { badge: 'bg-cyan-50   text-cyan-700   border-cyan-200   dark:bg-cyan-950/40      dark:text-cyan-300   dark:border-cyan-800/60', dot: 'bg-cyan-500' },
  Remote: { badge: 'bg-teal-50   text-teal-700   border-teal-200   dark:bg-teal-950/40      dark:text-teal-300   dark:border-teal-800/60', dot: 'bg-teal-500' },
  remote: { badge: 'bg-teal-50   text-teal-700   border-teal-200   dark:bg-teal-950/40      dark:text-teal-300   dark:border-teal-800/60', dot: 'bg-teal-500' },
  in_office: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60', dot: 'bg-emerald-500' }
};

const formatStatusDisplay = (val) => {
  if (!val) return 'Present';
  const st = String(val).trim().toLowerCase().replace(/[\s_]+/g, '');
  if (st === 'present' || st === 'inoffice') return 'Present';
  if (st === 'absent') return 'Absent';
  if (st === 'halfday' || st === 'half') return 'Half Day';
  if (st === 'onleave' || st === 'leave') return 'On Leave';
  if (st === 'late') return 'Late';
  if (st === 'holiday') return 'Holiday';
  if (st === 'remote' || st === 'wfh') return 'Remote';
  return val;
};

const toDbStatus = (val) => {
  if (!val) return 'present';
  const st = String(val).trim().toLowerCase().replace(/[\s_]+/g, '');
  if (st === 'present' || st === 'inoffice') return 'present';
  if (st === 'absent') return 'absent';
  if (st === 'halfday' || st === 'half') return 'half_day';
  if (st === 'onleave' || st === 'leave') return 'on_leave';
  if (st === 'late') return 'late';
  if (st === 'holiday') return 'holiday';
  if (st === 'remote' || st === 'wfh') return 'remote';
  return String(val).trim().toLowerCase();
};

const getStyle = (status) => {
  if (!status) return STATUS_STYLES.Present;
  if (STATUS_STYLES[status]) return STATUS_STYLES[status];
  const st = String(status).trim().toLowerCase().replace(/[\s_]+/g, '');
  if (st === 'present' || st === 'inoffice') return STATUS_STYLES.Present;
  if (st === 'absent') return STATUS_STYLES.Absent;
  if (st === 'halfday' || st === 'half') return STATUS_STYLES['Half Day'];
  if (st === 'onleave' || st === 'leave') return STATUS_STYLES['On Leave'];
  if (st === 'late') return STATUS_STYLES.Late;
  if (st === 'holiday') return STATUS_STYLES.Holiday;
  if (st === 'remote' || st === 'wfh') return STATUS_STYLES.Remote;
  return STATUS_STYLES.Present;
};

// Bug #66: Safe working hours formatting
const formatWorkingHours = (val) => {
  if (val === null || val === undefined || val === '' || String(val).toLowerCase() === 'nan' || String(val).toLowerCase() === 'null') {
    return '—';
  }
  const num = Number(val);
  if (isNaN(num) || num < 0) return '—';
  return Number.isInteger(num) ? `${num} hrs` : `${num.toFixed(2)} hrs`;
};

// ─── Time helpers ─────────────────────────────────────────────────────────────
// Bug #69: Safe timestamp parsing
const fmt12 = (val) => {
  if (!val) return '—';
  if (typeof val === 'number' || (typeof val === 'string' && !isNaN(Number(val)) && !val.includes(':') && !val.includes('-'))) {
    const d = new Date(typeof val === 'string' && val.length <= 10 ? Number(val) * 1000 : Number(val));
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    }
  }
  let hhmm = String(val);
  if (hhmm.includes('T') || hhmm.includes(' ')) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    }
  }
  const parts = hhmm.split(':');
  if (parts.length >= 2) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!isNaN(h) && !isNaN(m)) {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
    }
  }
  return hhmm;
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// ─────────────────────────────────────────────────────────────────────────────
export default function AttendanceManagement({ isDark, user, permissions }) {
  const roleCode = user?.roleCode || 'EMP';
  const userId = Number(user?.id || user?.employeeId || 0);
  const isEmp = roleCode === 'EMP';
  const canWrite = hasWorkforceAccess(permissions, roleCode, 'Attendance Management', 'write');
  const showAll = hasWorkforceAccess(permissions, roleCode, 'Attendance Management', 'read');
  // Only PA, SA and HR can permanently delete attendance records
  const hasFull = (rc) => ['PA', 'SA', 'HR'].includes(String(rc || '').toUpperCase());

  // ─── Dynamic Branch Geofencing from Context ─────────────────────────────
  const { getAssignedBranch } = useBranches();
  const assignedBranch = useMemo(() => {
    return getAssignedBranch(user?.branch_id || user?.branchId) || {
      branch_name: 'Assigned Branch',
      latitude: 28.247769,
      longitude: 76.812636,
      radius_meters: 1000,
    };
  }, [getAssignedBranch, user]);

  const targetLat = Number(assignedBranch.latitude) || 28.198169;
  const targetLon = Number(assignedBranch.longitude) || 76.637184;
  const targetRad = Number(assignedBranch.radius_meters) || 1000;
  const targetName = assignedBranch.branch_name || assignedBranch.label || 'Assigned Branch';
  const checkInHour = assignedBranch.check_in_hour != null ? Number(assignedBranch.check_in_hour) : 9;
  const checkInMin = assignedBranch.check_in_minute != null ? Number(assignedBranch.check_in_minute) : 15;
  const checkOutHour = assignedBranch.check_out_hour != null ? Number(assignedBranch.check_out_hour) : 17;
  const checkOutMin = assignedBranch.check_out_minute != null ? Number(assignedBranch.check_out_minute) : 0;

  // ─── Admin state ────────────────────────────────────────────────────────
  const [rows, setRows] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // ─── Admin filters ────────────────────────────────────────────────────────
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('all');

  // ─── EMP state ──────────────────────────────────────────────────────────
  const [todayRecord, setTodayRecord] = useState(undefined); // undefined = loading, null = no record
  const [halfDay, setHalfDay] = useState(null);      // approved half-day record for today
  const [todayLeave, setTodayLeave] = useState(null);  // approved full-day leave today (blocks check-in/out)
  const [historyRows, setHistoryRows] = useState([]);
  const [gpsStatus, setGpsStatus] = useState('idle');    // idle | checking | ok | denied | far
  const [gpsDistance, setGpsDistance] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const isSubmittingRef = useRef(false);
  const [requestingHalfDay, setRequestingHalfDay] = useState(false);
  const [halfDayMsg, setHalfDayMsg] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  // ─── Biometric Scanner State ───────────────────────────────────────────────
  const [biometricStatus, setBiometricStatus] = useState({
    connected: false,
    model: 'R307',
    protocol: 'UART',
    fallbackMode: 'GPS_ONLY',
    lastChecked: null,
    error: null,
    probing: true,
  });

  // ─── Live clock (updates every second) ──────────────────────────────────
  useEffect(() => {
    const tick = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  // ─── Probe biometric scanner hardware on mount ─────────────────────────────
  useEffect(() => {
    if (!isEmp) return;
    let cancelled = false;
    const probe = async () => {
      try {
        const res = await apiClient.get('/api/attendance/biometric/status');
        if (!cancelled) {
          setBiometricStatus({
            ...res.data,
            probing: false,
          });
        }
      } catch {
        if (!cancelled) {
          setBiometricStatus(prev => ({
            ...prev,
            connected: false,
            probing: false,
            fallbackMode: 'GPS_ONLY',
            error: 'Unable to reach biometric service',
          }));
        }
      }
    };
    probe();
    return () => { cancelled = true; };
  }, [isEmp]);

  const fetchEmployeesList = async () => {
    try {
      const res = await apiClient.get('/api/employees');
      setEmployeesList(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to fetch employees list:", e);
    }
  };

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

  // Check for any approved full-day (non-half-day) leave covering today
  const fetchTodayLeaveStatus = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await apiClient.get(`/api/leaves?employee_id=${userId}&start_date=${today}&end_date=${today}`);
      const leaves = Array.isArray(res.data) ? res.data : [];
      const fullDayLeave = leaves.find(
        (l) =>
          Number(l.employee_id) === userId &&
          l.status === 'approved' &&
          String(l.leave_type || '').trim().toLowerCase() !== 'half day'
      );
      setTodayLeave(fullDayLeave || null);
    } catch {
      setTodayLeave(null);
    }
  };

  const fetchMyHistory = async () => {
    try {
      const res = await apiClient.get(`/api/attendance?employee_id=${userId}`);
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

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (isEmp) {
      fetchTodayRecord();
      fetchHalfDayStatus();
      fetchTodayLeaveStatus();
      fetchMyHistory();
    } else {
      fetchAllAttendance();
      fetchEmployeesList();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  // Keep today's status and half-day approval fresh without requiring a manual reload —
  // an admin can approve a half-day or edit today's record while this tab is already open.
  useEffect(() => {
    if (!isEmp) return;
    const poll = setInterval(() => {
      fetchTodayRecord();
      fetchHalfDayStatus();
      fetchTodayLeaveStatus();
    }, 30000);
    return () => clearInterval(poll);
  }, [isEmp]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── EMP: time-gate logic ─────────────────────────────────────────────────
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

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (isEmp) checkGPS();
  }, [isEmp, checkGPS]);
  /* eslint-enable react-hooks/set-state-in-effect */


  // ─── EMP: time-gate logic ─────────────────────────────────────────────────
  // Fixed office hours: check-in opens at 09:00, checkout at 17:00 (IST)
  const CHECKIN_HOUR  = 9;  const CHECKIN_MIN  = 0;   // 09:00
  const CHECKOUT_HOUR = 17; const CHECKOUT_MIN = 0;   // 17:00
  const LATE_HOUR     = 9;  const LATE_MIN     = 10;  // 09:10 threshold

  const isAfterTime = (h, m) => {
    const now = currentTime;
    return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
  };

  // True if current time is after 09:00
  const checkInAllowed = !todayLeave && isAfterTime(CHECKIN_HOUR, CHECKIN_MIN);

  // For checkout: half-day employees use approved_checkout_time, others must wait until 17:00
  const checkOutAllowed = (() => {
    if (todayLeave) return false; // blocked by full-day leave
    if (!halfDay?.approved_checkout_time) {
      return isAfterTime(CHECKOUT_HOUR, CHECKOUT_MIN);
    }
    if (typeof halfDay.approved_checkout_time === 'number' || (!isNaN(Number(halfDay.approved_checkout_time)) && !String(halfDay.approved_checkout_time).includes(':') && !String(halfDay.approved_checkout_time).includes('-'))) {
      const d = new Date(typeof halfDay.approved_checkout_time === 'string' && halfDay.approved_checkout_time.length <= 10 ? Number(halfDay.approved_checkout_time) * 1000 : Number(halfDay.approved_checkout_time));
      if (!isNaN(d.getTime())) return isAfterTime(d.getHours(), d.getMinutes());
    }
    let timeStr = String(halfDay.approved_checkout_time);
    if (timeStr.includes('T') || timeStr.includes(' ')) {
      const d = new Date(timeStr);
      if (!isNaN(d.getTime())) return isAfterTime(d.getHours(), d.getMinutes());
    }
    const parts = timeStr.split(':');
    return isAfterTime(Number(parts[0]) || 0, Number(parts[1]) || 0);
  })();

  // Is the current or already-recorded check-in after 09:10? (used for late badge)
  const isLateCheckin = (() => {
    if (todayRecord?.check_in_time) {
      // Check stored check-in time
      const t = String(todayRecord.check_in_time).slice(0, 5).split(':');
      const h = Number(t[0]); const m = Number(t[1]);
      if (!isNaN(h) && !isNaN(m)) return h * 60 + m > LATE_HOUR * 60 + LATE_MIN;
    }
    return false;
  })();

  // Bug #61: Countdown timer displaying negative values once hour has passed instead of 00:00 or null
  const timeUntil = (h, m) => {
    const now = currentTime;
    const minsLeft = (h * 60 + m) - (now.getHours() * 60 + now.getMinutes());
    if (minsLeft <= 0) {
      const absMins = Math.abs(minsLeft);
      return absMins >= 60
        ? `-${Math.floor(absMins / 60)}h ${absMins % 60}m`
        : `-${absMins}m`;
    }
    return minsLeft >= 60
      ? `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`
      : `${minsLeft}m`;
  };

  // ─── Check-In ─────────────────────────────────────────────────────────────
  // Bug #63: Guard preventing double clicks
  const handleCheckIn = async () => {
    if (!checkInAllowed || gpsStatus !== 'ok' || todayRecord || checkingIn || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setCheckingIn(true);
    setError(null);
    setGpsError('');
    try {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const dist = Math.round(
              getDistanceMeters(pos.coords.latitude, pos.coords.longitude, targetLat, targetLon)
            );
            setGpsDistance(dist);
            if (dist <= targetRad) { setGpsStatus('ok'); resolve(); }
            else {
              const errStr = `You are ${dist}m from ${targetName}. Must be within ${targetRad}m.`;
              setGpsStatus('far');
              setGpsError(errStr);
              reject(new Error(errStr));
            }
          },
          () => {
            const errStr = 'Location access denied.';
            setGpsStatus('denied');
            setGpsError(errStr);
            reject(new Error(errStr));
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
      const res = await apiClient.post('/api/attendance/checkin', { employee_id: userId });
      setTodayRecord(res.data);
    } catch (err) {
      setError(err.message || 'Check-in failed');
      if (err.message && (err.message.includes('from') || err.message.includes('Location'))) {
        setGpsError(err.message);
      }
    } finally {
      setCheckingIn(false);
      isSubmittingRef.current = false;
    }
  };

  // ─── Check-Out ────────────────────────────────────────────────────────────
  // Bug #63, Bug #70: Double click guard + Check-out confirmation summary with elapsed hours
  const handleCheckOut = async () => {
    if (!checkOutAllowed || gpsStatus !== 'ok' || !todayRecord || todayRecord.check_out_time || checkingOut || isSubmittingRef.current) return;
    
    // Bug #70: Check-out confirmation summary showing elapsed working hours before final check-out
    let elapsedStr = 'Unknown';
    if (todayRecord.check_in_time) {
      const checkInDate = new Date(todayRecord.check_in_time);
      if (!isNaN(checkInDate.getTime())) {
        const diffMs = currentTime.getTime() - checkInDate.getTime();
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        elapsedStr = `${diffHrs}h ${diffMins}m`;
      }
    }
    if (!window.confirm(`Confirm Check-Out?\n\nCheck-In Time: ${fmt12(todayRecord.check_in_time)}\nElapsed Working Hours: ${elapsedStr}\n\nClick OK to proceed with check-out.`)) {
      return;
    }

    isSubmittingRef.current = true;
    setCheckingOut(true);
    setError(null);
    setGpsError('');
    try {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const dist = Math.round(
              getDistanceMeters(pos.coords.latitude, pos.coords.longitude, targetLat, targetLon)
            );
            setGpsDistance(dist);
            if (dist <= targetRad) { setGpsStatus('ok'); resolve(); }
            else {
              const errStr = `You are ${dist}m from ${targetName}. Must be within ${targetRad}m.`;
              setGpsStatus('far');
              setGpsError(errStr);
              reject(new Error(errStr));
            }
          },
          () => {
            const errStr = 'Location access denied.';
            setGpsStatus('denied');
            setGpsError(errStr);
            reject(new Error(errStr));
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
      const isHalfDay = !!halfDay?.approved_checkout_time;
      const res = await apiClient.put(`/api/attendance/checkout/${todayRecord.attendance_id}`, { is_half_day: isHalfDay });
      setTodayRecord(res.data);
    } catch (err) {
      setError(err.message || 'Check-out failed');
      if (err.message && (err.message.includes('from') || err.message.includes('Location'))) {
        setGpsError(err.message);
      }
    } finally {
      setCheckingOut(false);
      isSubmittingRef.current = false;
    }
  };

  // Bug #62: Request Half Day action with disabled button and status message
  const handleRequestHalfDay = async () => {
    if (requestingHalfDay || halfDay || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setRequestingHalfDay(true);
    setHalfDayMsg('');
    setError(null);
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const res = await apiClient.post('/api/leaves', {
        employee_id: userId,
        leave_type: 'Half Day',
        start_date: startOfDay.toISOString().split('T')[0],
        end_date: startOfDay.toISOString().split('T')[0],
        reason: 'Half-day requested from Attendance dashboard'
      });
      if (res.data && (res.data.leave_id || res.data.id)) {
        setHalfDayMsg('Half-day leave request submitted successfully!');
        await fetchHalfDayStatus();
      }
    } catch (err) {
      setError(err.message || 'Failed to submit half-day request.');
    } finally {
      setRequestingHalfDay(false);
      isSubmittingRef.current = false;
    }
  };

  // ─── Admin CRUD helpers ───────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!canWrite) return;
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
      const empId = parseInt(fd.get('employee_id'), 10);
      if (!empId || isNaN(empId)) {
        setError("Please select a valid Employee.");
        setIsLoading(false);
        return;
      }
      const checkIn = fd.get('check_in_time') || null;
      const checkOut = fd.get('check_out_time') || null;
      let hrs = 0;
      if (checkIn && checkOut) {
        const [h1, m1] = checkIn.split(':').map(Number);
        const [h2, m2] = checkOut.split(':').map(Number);
        if (!isNaN(h1) && !isNaN(m1) && !isNaN(h2) && !isNaN(m2)) {
          if ((h2 * 60 + m2) < (h1 * 60 + m1)) {
            setError("Check-out time cannot be earlier than check-in time.");
            setIsLoading(false);
            return;
          }
          hrs = Math.max(0, parseFloat((((h2 * 60 + m2) - (h1 * 60 + m1)) / 60).toFixed(2)));
        }
      }

      const payload = {
        employee_id: empId,
        attendance_date: fd.get('attendance_date'),
        attendance_status: toDbStatus(fd.get('attendance_status')),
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

  const baseRows = useMemo(() => {
    const base = Array.isArray(rows) ? rows : [];
    return !showAll ? base.filter((r) => Number(r.employee_id) === userId) : base;
  }, [rows, showAll, userId]);

  const visibleRows = useMemo(() => {
    let filtered = baseRows;
    if (adminSearch.trim()) {
      const q = adminSearch.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.employee_name || r.name || `${r.first_name || ''} ${r.last_name || ''}`).toLowerCase().includes(q) ||
          String(r.employee_id || '').includes(q) ||
          (r.attendance_status || r.status || '').toLowerCase().includes(q)
      );
    }
    if (adminStatusFilter !== 'all') {
      const target = String(adminStatusFilter).trim().toLowerCase().replace(/[\s_]+/g, '');
      filtered = filtered.filter((r) => {
        const st = String(r.attendance_status || r.status || 'Present').trim().toLowerCase().replace(/[\s_]+/g, '');
        return st === target;
      });
    }
    return filtered;
  }, [baseRows, adminSearch, adminStatusFilter]);

  // Admin KPI Stats — computed from baseRows (role-visibility only) so the cards show stable,
  // real totals regardless of what the admin is currently searching/filtering for in the table.
  const adminKpiStats = useMemo(() => {
    const list = Array.isArray(baseRows) ? baseRows : [];
    const total = list.length;
    const present = list.filter(r => {
      const st = String(r.attendance_status || r.status || '').trim().toLowerCase();
      return st === 'present' || st === 'half day' || st === 'half_day';
    }).length;
    const late = list.filter(r => String(r.attendance_status || r.status || '').trim().toLowerCase() === 'late').length;
    const onLeave = list.filter(r => {
      const st = String(r.attendance_status || r.status || '').trim().toLowerCase().replace(/[\s_]+/g, '');
      return st === 'onleave';
    }).length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 100;
    return { total, present, late, onLeave, rate };
  }, [baseRows]);

  // Employee KPI Stats
  const empKpiStats = useMemo(() => {
    const list = Array.isArray(historyRows) ? historyRows : [];
    const total = list.length;
    const present = list.filter(r => {
      const st = String(r.attendance_status || r.status || '').trim().toLowerCase();
      return st === 'present' || st === 'half day' || st === 'half_day';
    }).length;
    const late = list.filter(r => String(r.attendance_status || r.status || '').trim().toLowerCase() === 'late').length;
    const onLeave = list.filter(r => {
      const st = String(r.attendance_status || r.status || '').trim().toLowerCase().replace(/[\s_]+/g, '');
      return st === 'onleave';
    }).length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 100;
    return { total, present, late, onLeave, rate };
  }, [historyRows]);

  // Glassmorphism + Neumorphic + Skeuomorphic shared classes
  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium text-sm';

  const inp = `w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`;

  // ─── GPS status indicator ─────────────────────────────────────────────────
  const renderGPSBadge = () => {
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

  // ─── Biometric scanner status indicator ────────────────────────────────────
  const renderBiometricBadge = () => {
    if (biometricStatus.probing) {
      return (
        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Detecting biometric hardware…</span>
        </div>
      );
    }

    if (biometricStatus.connected) {
      return (
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
          <Fingerprint className="h-3.5 w-3.5" />
          <span>{biometricStatus.model} Scanner — Connected</span>
          <Wifi className="h-3 w-3 ml-0.5" />
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
        <Fingerprint className="h-3.5 w-3.5" />
        <span>{biometricStatus.model || 'R307'} Fingerprint Scanner — Not Connected</span>
        <WifiOff className="h-3 w-3 ml-0.5" />
      </div>
    );
  };

  // ─── EMP: today attendance status display ─────────────────────────────────
  const renderTodayStatusCard = () => {
    if (todayRecord === undefined) {
      return <div className={`h-20 rounded-2xl animate-pulse ${isDark ? 'bg-slate-800/30' : 'bg-slate-100/60'}`} />;
    }

    const checkedIn = !!todayRecord?.check_in_time;
    const checkedOut = !!todayRecord?.check_out_time;
    const status = formatStatusDisplay(todayRecord?.attendance_status || null);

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
    } else if (status === 'On Leave') {
      statusLabel = 'On Leave';
      statusColor = 'text-purple-600 dark:text-purple-400';
      statusDot = 'bg-purple-500';
    } else if (status === 'Holiday') {
      statusLabel = 'Holiday';
      statusColor = 'text-cyan-600 dark:text-cyan-400';
      statusDot = 'bg-cyan-500';
    } else if (status === 'Absent') {
      statusLabel = 'Absent';
      statusColor = 'text-rose-600 dark:text-rose-400';
      statusDot = 'bg-rose-500';
    } else {
      statusLabel = 'Attendance Pending';
      statusColor = 'text-slate-500 dark:text-slate-400';
      statusDot = 'bg-slate-400';
    }

    return (
      <div className={`rounded-2xl border px-5 py-4 flex items-center justify-between backdrop-blur-sm ${!todayRecord
        ? `${isDark ? 'border-slate-600/40 bg-slate-800/20' : 'border-slate-200/60 bg-slate-50/40'}`
        : checkedOut
          ? `${isDark ? 'border-blue-700/40 bg-blue-950/15' : 'border-blue-200/60 bg-blue-50/50'}`
          : `${isDark ? 'border-emerald-700/40 bg-emerald-950/15' : 'border-emerald-200/60 bg-emerald-50/50'}`
        }`}>
        <div className="flex items-center gap-3">
          <span className={`h-3 w-3 rounded-full ${statusDot} ${!checkedOut && checkedIn ? 'animate-pulse' : ''}`} />
          <div>
            <p className={`font-semibold text-base ${statusColor}`}>{statusLabel}</p>
            {checkedIn && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                In: {fmt12(todayRecord.check_in_time)}
                {checkedOut && ` · Out: ${fmt12(todayRecord.check_out_time)} · ${formatWorkingHours(todayRecord.total_hours)}`}
              </p>
            )}
          </div>
        </div>
        {halfDay?.status === 'approved' && (
          <span className={`text-xs px-2.5 py-1 rounded-full border font-medium backdrop-blur-sm ${isDark
            ? 'border-orange-700/40 bg-orange-950/30 text-orange-300'
            : 'border-orange-200/60 bg-orange-50/80 text-orange-700'
            }`}>
            Half Day Approved · Out by {fmt12(halfDay.approved_checkout_time)}
          </span>
        )}
        {halfDay?.status === 'pending' && (
          <span className={`text-xs px-2.5 py-1 rounded-full border font-medium backdrop-blur-sm ${isDark
            ? 'border-amber-700/40 bg-amber-950/30 text-amber-300'
            : 'border-amber-200/60 bg-amber-50/80 text-amber-700'
            }`}>
            Half Day Requested · Pending Approval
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
    const onLeaveToday = !!todayLeave;

    // Disable buttons if on approved full-day leave
    const checkInBtnEnabled = checkInAllowed && gpsOk && !alreadyCheckedIn && !checkingIn && !onLeaveToday;
    const checkOutBtnEnabled = checkOutAllowed && gpsOk && alreadyCheckedIn && !alreadyCheckedOut && !checkingOut && !onLeaveToday;

    const checkInCountdown = !isAfterTime(CHECKIN_HOUR, CHECKIN_MIN) ? timeUntil(CHECKIN_HOUR, CHECKIN_MIN) : null;
    const checkOutCountdown = !checkOutAllowed && !halfDay && !onLeaveToday ? timeUntil(CHECKOUT_HOUR, CHECKOUT_MIN) : null;

    return (
      <div className="space-y-6">
        {/* ── Bento KPI Dashboard for Employee (Skeuomorphic + Bauhaus + Glassmorphism) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>My Days Present</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><CheckCircle className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{empKpiStats.present}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Logged present</span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-blue-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>My Attendance Rate</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200/60 text-blue-600'}`}><TrendingUp className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{empKpiStats.rate}%</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Overall consistency</span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-amber-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Late Arrivals</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/60 text-amber-600'}`}><Clock className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{empKpiStats.late}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>Delayed check-ins</span>
            </div>
          </div>

          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-purple-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Days On Leave</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' : 'bg-purple-50 border-purple-200/60 text-purple-600'}`}><User className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{empKpiStats.onLeave}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>Approved leaves</span>
            </div>
          </div>
        </div>

        {/* Header — glassmorphism */}
        <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
          <div className={`px-6 pt-5 pb-4 sm:px-8 border-b relative z-10 ${isDark ? 'border-slate-700/40' : 'border-slate-200/60'}`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-105 shadow-inner border ${isDark
                ? 'bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border-emerald-500/30 shadow-[0_4px_12px_rgba(16,185,129,0.2)]'
                : 'bg-gradient-to-br from-emerald-100/90 to-teal-100/60 border-emerald-200 shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
                }`}>
                <CheckSquare className="h-6 w-6 text-emerald-500 stroke-[2.2]" />
              </div>
              <div>
                <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>My Attendance</h1>
                <p className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{fmtDate(new Date())}</p>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-8 py-6 space-y-5 relative z-10">
            {error && (
              <div className={`rounded-xl p-3 text-sm flex items-center gap-3 backdrop-blur-sm ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            {/* ── On-Leave Banner: shown when employee has an approved full-day leave today ── */}
            {onLeaveToday && (
              <div className={`rounded-xl p-4 flex items-start gap-3 backdrop-blur-sm ${isDark
                ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                : 'bg-purple-50/80 text-purple-700 border border-purple-200/60'
                }`}>
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">You are on approved {todayLeave.leave_type} today.</p>
                  <p className="text-xs mt-0.5 opacity-80">Check-in and check-out are not available on leave days.</p>
                </div>
              </div>
            )}

            {/* ── Late Arrival Badge ── */}
            {isLateCheckin && (
              <div className={`rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold backdrop-blur-sm ${isDark
                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                : 'bg-amber-50/80 text-amber-700 border border-amber-200/60'
                }`}>
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Late Arrival — Checked in after 09:10 AM
              </div>
            )}

            {/* Verification Status Indicators */}
            <div className="space-y-3">
              {/* GPS status */}
              <div className="flex items-center justify-between">
                {renderGPSBadge()}
                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                  {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>

              {/* Biometric scanner status */}
              <div className="flex items-center justify-between">
                {renderBiometricBadge()}
                {!biometricStatus.connected && !biometricStatus.probing && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isDark
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : 'bg-amber-50 text-amber-600 border border-amber-200'
                    }`}>GPS-Only Mode</span>
                )}
              </div>
            </div>

            {/* Fallback mode warning banner */}
            {!biometricStatus.connected && !biometricStatus.probing && (
              <div className={`rounded-xl p-3 text-xs flex items-start gap-3 backdrop-blur-sm ${isDark
                ? 'bg-amber-500/5 text-amber-300/80 border border-amber-500/15'
                : 'bg-amber-50/60 text-amber-700 border border-amber-200/50'
                }`}>
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Operating in GPS-only mode.</span>{' '}
                  Biometric fingerprint verification is unavailable — no scanner module ({biometricStatus.model || 'R307'}/{biometricStatus.protocol || 'UART'}) detected on the network.
                  Connect a fingerprint scanner for enhanced identity verification.
                </div>
              </div>
            )}

            {/* Today status */}
            {renderTodayStatusCard()}

            {/* Check-In / Check-Out buttons — glassmorphism */}
            <div className="grid grid-cols-2 gap-4">
              {/* CHECK IN */}
              <div className={`rounded-2xl border p-5 flex flex-col gap-3 transition-all duration-200 backdrop-blur-sm ${alreadyCheckedIn
                ? `${isDark ? 'border-emerald-700/40 bg-emerald-950/15' : 'border-emerald-200/60 bg-emerald-50/50'}`
                : `${isDark ? 'border-slate-600/40 bg-slate-800/20' : 'border-slate-200/60 bg-white/40'}`
                }`}>
                <div className="flex items-center gap-2">
                  <LogIn className={`h-5 w-5 ${alreadyCheckedIn ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <span className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Check In</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {alreadyCheckedIn ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      ✓ Checked in at {fmt12(todayRecord.check_in_time)}
                    </span>
                  ) : onLeaveToday ? (
                    <span className="text-purple-600 dark:text-purple-400">Not available — on leave</span>
                  ) : checkInAllowed ? (
                    'Check-in is now open'
                  ) : (
                    <span>Opens in <strong>{checkInCountdown}</strong> (09:00 AM)</span>
                  )}
                </div>
                <button
                  onClick={handleCheckIn}
                  disabled={!checkInBtnEnabled || alreadyCheckedIn}
                  className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${alreadyCheckedIn
                    ? `${isDark ? 'bg-emerald-900/20 text-emerald-400' : 'bg-emerald-100/80 text-emerald-600'} cursor-default`
                    : checkInBtnEnabled
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5'
                      : `${isDark ? 'bg-slate-800/40 text-slate-500' : 'bg-slate-100/60 text-slate-400'} cursor-not-allowed`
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
              <div className={`rounded-2xl border p-5 flex flex-col gap-3 transition-all duration-200 backdrop-blur-sm ${alreadyCheckedOut
                ? `${isDark ? 'border-blue-700/40 bg-blue-950/15' : 'border-blue-200/60 bg-blue-50/50'}`
                : `${isDark ? 'border-slate-600/40 bg-slate-800/20' : 'border-slate-200/60 bg-white/40'}`
                }`}>
                <div className="flex items-center gap-2">
                  <LogOut className={`h-5 w-5 ${alreadyCheckedOut ? 'text-blue-500' : 'text-slate-400'}`} />
                  <span className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Check Out</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {alreadyCheckedOut ? (
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      ✓ Checked out at {fmt12(todayRecord.check_out_time)}
                    </span>
                  ) : onLeaveToday ? (
                    <span className="text-purple-600 dark:text-purple-400">Not available — on leave</span>
                  ) : halfDay?.approved_checkout_time ? (
                    <span className="text-orange-600 dark:text-orange-400">
                      Half Day — early checkout at {fmt12(halfDay.approved_checkout_time)}
                    </span>
                  ) : checkOutAllowed ? (
                    'Check-out is now open'
                  ) : (
                    <span>Opens in <strong>{checkOutCountdown}</strong> (05:00 PM)</span>
                  )}
                </div>
                <button
                  onClick={handleCheckOut}
                  disabled={!checkOutBtnEnabled || alreadyCheckedOut || !alreadyCheckedIn}
                  className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${alreadyCheckedOut
                    ? `${isDark ? 'bg-blue-900/20 text-blue-400' : 'bg-blue-100/80 text-blue-600'} cursor-default`
                    : checkOutBtnEnabled
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5'
                      : `${isDark ? 'bg-slate-800/40 text-slate-500' : 'bg-slate-100/60 text-slate-400'} cursor-not-allowed`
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

            {/* Request Half Day quick action */}
            {!alreadyCheckedOut && !halfDay && (
              <div className={`rounded-2xl border p-4 flex items-center justify-between gap-3 backdrop-blur-sm ${isDark ? 'border-slate-600/40 bg-slate-800/20' : 'border-slate-200/60 bg-white/40'}`}>
                <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>Need to leave early today? You can request a half day.</span>
                </div>
                <button
                  onClick={handleRequestHalfDay}
                  disabled={requestingHalfDay}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed ${isDark
                    ? 'bg-orange-500/10 text-orange-300 border border-orange-500/20 hover:bg-orange-500/20'
                    : 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100'
                    }`}
                >
                  {requestingHalfDay ? (<><Loader2 className="h-3.5 w-3.5 animate-spin" /> Requesting…</>) : 'Request Half Day'}
                </button>
              </div>
            )}
            {halfDayMsg && (
              <div className={`rounded-xl p-3 text-xs flex items-center gap-2 backdrop-blur-sm ${isDark
                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                <CheckCircle className="h-4 w-4 shrink-0" />
                {halfDayMsg}
              </div>
            )}

            {/* Bug #68: GPS & Error alert notification display */}
            {(gpsStatus === 'far' || gpsStatus === 'denied' || error) && (
              <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm backdrop-blur-sm ${isDark
                ? 'border-rose-700/30 bg-rose-900/15 text-rose-300'
                : 'border-rose-200/60 bg-rose-50/80 text-rose-700'
                }`}>
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{error || 'Location verification required'}</p>
                  <p className="mt-0.5 text-xs opacity-80">{gpsError || error}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* My attendance history — glassmorphism */}
        <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
          <div className={`px-6 py-4 border-b relative z-10 ${isDark ? 'border-slate-700/40' : 'border-slate-200/60'}`}>
            <h2 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>My Attendance History</h2>
          </div>
          <div className="overflow-x-auto relative z-10">
            <table className="min-w-full text-sm text-left">
              <thead className={`border-b text-xs font-semibold uppercase tracking-wide ${isDark ? 'bg-slate-800/30 border-slate-700/40 text-slate-400' : 'bg-slate-50/50 border-slate-200/60 text-slate-500'
                }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  {['Date', 'Check In', 'Check Out', 'Hours', 'Status'].map((h) => (
                    <th key={h} className="px-5 py-3 text-xs font-semibold uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-700/30' : 'divide-slate-100/60'}`}>
                {historyRows.length === 0 ? (
                  <tr><td colSpan={5} className={`px-5 py-10 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No history yet.</td></tr>
                ) : (
                  historyRows.map((row) => {
                    const st = formatStatusDisplay(row.attendance_status || 'Present');
                    const s = getStyle(st);
                    return (
                      <tr key={row.attendance_id} className={`transition-all duration-200 ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-white/40'}`}>
                        <td className={`px-5 py-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{row.attendance_date || row.date || '—'}</td>
                        <td className={`px-5 py-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{fmt12(row.check_in_time)}</td>
                        <td className={`px-5 py-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{fmt12(row.check_out_time)}</td>
                        <td className={`px-5 py-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{formatWorkingHours(row.total_hours)}</td>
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

  // ─── Admin / Manager view — glassmorphism ─────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Skeuomorphic + Bauhaus + Glassmorphism ───────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Present Today Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Present Records</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><CheckCircle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{adminKpiStats.present}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Check-ins</span>
          </div>
        </div>

        {/* Attendance Rate Radial Ring */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-teal-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Daily Rate</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-teal-500/10 border-teal-500/20 text-teal-400' : 'bg-teal-50 border-teal-200/60 text-teal-600'}`}><Clock className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div>
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{adminKpiStats.rate}%</span>
              <p className={`text-xs font-semibold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Of shown entries</p>
            </div>
            <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
              <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3" className={isDark ? 'text-slate-800' : 'text-slate-100'} />
                <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="88" strokeDashoffset={88 - (88 * adminKpiStats.rate) / 100} strokeLinecap="round" className="text-teal-500 transition-all duration-1000 ease-out" />
              </svg>
            </div>
          </div>
        </div>

        {/* Late Check-ins Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-amber-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Late Arrival</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/60 text-amber-600'}`}><AlertTriangle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{adminKpiStats.late}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>Needs attention</span>
          </div>
        </div>

        {/* On Leave Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-purple-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>On Leave</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' : 'bg-purple-50 border-purple-200/60 text-purple-600'}`}><Users className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{adminKpiStats.onLeave}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>Excused absence</span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        <div className="px-6 pt-5 pb-4 sm:px-8 relative z-10">
          <div className="flex flex-col gap-4">
            {/* Top row: Title and Primary Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-105 shadow-inner border ${isDark
                  ? 'bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border-emerald-500/30 shadow-[0_4px_12px_rgba(16,185,129,0.2)]'
                  : 'bg-gradient-to-br from-emerald-100/90 to-teal-100/60 border-emerald-200 shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
                  }`}>
                  <CheckSquare className="h-6 w-6 text-emerald-500 stroke-[2.2]" />
                </div>
                <div>
                  <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{isEmp ? 'My Attendance' : 'Attendance Management'}</h1>
                  <p className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{isEmp ? 'View your daily attendance logs and work hours.' : 'Track employee check-in, check-out, and daily attendance status.'}</p>
                </div>
              </div>
            </div>

            {/* Bottom row: Filter Toolbar */}
            <div className="flex items-center gap-3 flex-wrap w-full pt-1">
              {/* Search filter */}
              <div className="relative w-full sm:w-auto min-w-[180px] flex-1 sm:flex-initial">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search employee…"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  className={`pl-9 pr-4 py-2 rounded-xl border text-sm outline-none transition-all w-full backdrop-blur-sm ${glassInput}`}
                />
              </div>
              {/* Status filter */}
              <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={adminStatusFilter}
                  onChange={(e) => setAdminStatusFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                >
                  <option value="all">All Status</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Late">Late</option>
                  <option value="Half Day">Half Day</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Holiday">Holiday</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {(adminSearch || adminStatusFilter !== 'all') && (
                <button
                  onClick={() => { setAdminSearch(''); setAdminStatusFilter('all'); }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all shrink-0 ${isDark ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                  title="Reset Filters"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10">
          {error && (
            <div className={`m-5 rounded-xl p-3.5 text-sm flex items-center gap-3 backdrop-blur-sm ${isDark
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
              }`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className={`border-b-2 font-mono text-[11px] font-bold uppercase tracking-widest ${isDark
                  ? 'bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border-slate-700/80 text-slate-300 shadow-inner'
                  : 'bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100 border-slate-300 text-slate-700 shadow-inner'
                }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  {['Employee', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', ...(canWrite ? ['Actions'] : [])].map((h) => (
                    <th key={h} className={h === 'Actions' ? 'px-4 sm:px-5 py-3.5 whitespace-nowrap text-right' : 'px-4 sm:px-5 py-3.5 whitespace-nowrap'}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-700/30' : 'divide-slate-100/60'}`}>

                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>{Array.from({ length: canWrite ? 7 : 6 }).map((__, j) => (
                      <td key={j} className="px-5 py-4"><div className={`h-4 rounded animate-pulse ${isDark ? 'bg-slate-700/50' : 'bg-slate-200/70'}`} /></td>
                    ))}</tr>
                  ))
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="px-5 py-16 text-center">
                      <div className="mx-auto max-w-xs flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {adminSearch || adminStatusFilter !== 'all' ? 'No records match your filters.' : (canWrite ? "No records yet. Click 'Mark Attendance' to add." : 'No records found.')}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const st = formatStatusDisplay(row.attendance_status || row.status || 'Present');
                    const s = getStyle(st);
                    const empName = row.employee_name || `#${row.employee_id}`;
                    return (
                      <tr key={row.attendance_id} className={`transition-all duration-200 group ${isDark ? 'hover:bg-slate-800/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' : 'hover:bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)]'}`}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-xs font-bold uppercase shadow-md shadow-emerald-500/20">
                                {String(empName)[0]}
                              </div>
                              <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 ${isDark ? 'border-slate-900' : 'border-white'} ${s.dot}`} />
                            </div>
                            <div className="min-w-0">
                              <div className={`font-semibold text-sm leading-tight break-words max-w-[150px] sm:max-w-[240px] truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{empName}</div>
                              <div className="text-xs font-normal text-slate-400 mt-0.5">ID #{row.employee_id}</div>
                            </div>
                          </div>
                        </td>
                        <td className={`px-5 py-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{row.attendance_date || row.date || '—'}</td>
                        <td className={`px-5 py-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{fmt12(row.check_in_time)}</td>
                        <td className={`px-5 py-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{fmt12(row.check_out_time)}</td>
                        <td className={`px-5 py-4 font-mono font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{formatWorkingHours(row.total_hours)}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold shadow-sm ${s.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${s.dot} animate-pulse`} /> {st}
                          </span>
                        </td>
                        {canWrite && (
                          <td className="px-4 sm:px-5 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => { setEditingItem(row); setIsModalOpen(true); }}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`}><Edit2 className="h-4 w-4" /></button>
                              {hasFull(roleCode) && (
                                <button onClick={() => handleDelete(row.attendance_id)}
                                  className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`}><Trash2 className="h-4 w-4" /></button>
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

      {/* Admin Modal — Glassmorphism */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-xl rounded-3xl border shadow-2xl ${isDark
            ? 'bg-slate-900/80 border-slate-700/50 shadow-emerald-950/20'
            : 'bg-white/90 border-white/60 shadow-emerald-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-center justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingItem ? 'Edit Attendance' : 'Mark Attendance'}</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Hours are auto-calculated from check-in and check-out.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }} className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-400 hover:bg-slate-100/80'}`}><X className="h-5 w-5" /></button>
            </div>
            {error && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Employee *</label>
                <select required name="employee_id" defaultValue={editingItem?.employee_id || ''} className={inp}>
                  <option value="">Select Employee...</option>
                  {employeesList.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.first_name} {emp.last_name} (ID: #{emp.employee_id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date *</label>
                <GlassDatePicker required name="attendance_date" defaultValue={editingItem?.attendance_date || new Date().toISOString().slice(0, 10)} isDark={isDark} placeholder="Select Date..." />
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Check In</label>
                <GlassTimePicker name="check_in_time" defaultValue={editingItem?.check_in_time ? String(editingItem.check_in_time).slice(0, 5) : ''} isDark={isDark} placeholder="Check In Time..." />
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Check Out</label>
                <GlassTimePicker name="check_out_time" defaultValue={editingItem?.check_out_time ? String(editingItem.check_out_time).slice(0, 5) : ''} isDark={isDark} placeholder="Check Out Time..." />
              </div>
              <div className="sm:col-span-2">
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Status</label>
                <select name="attendance_status" defaultValue={toDbStatus(editingItem?.attendance_status || 'present')} className={inp}>
                  {[
                    { val: 'present', label: 'Present' },
                    { val: 'absent', label: 'Absent' },
                    { val: 'late', label: 'Late' },
                    { val: 'half_day', label: 'Half Day' },
                    { val: 'on_leave', label: 'On Leave' },
                    { val: 'holiday', label: 'Holiday' },
                  ].map((s) => <option key={s.val} value={s.val}>{s.label}</option>)}
                </select>
              </div>
              <div className={`sm:col-span-2 flex justify-end gap-3 pt-2 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>Cancel</button>
                <button type="submit" disabled={isLoading}
                  className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02]">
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
