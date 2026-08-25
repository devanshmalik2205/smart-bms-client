import React, { useState, useEffect, useMemo, useRef } from 'react';
import ParkingUtilizationAnalytics from "./ParkingUtilizationAnalytics";
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus,
  Edit2,
  Trash2,
  Car,
  X,
  ParkingSquare,
  CheckCircle2,
  Ban,
  Clock3,
  BarChart3,
  Search,
  MapPin,
  Users,
  CalendarClock,
  ShieldCheck,
  ShieldAlert,
  Bike,
  Accessibility,
  Loader2,
  ChevronDown,
  UserCircle2,
  QrCode,
  ScanLine,
  Printer,
  Download,
  AlertCircle,
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// ---------------------------------------------------------------------------
// Small reusable building blocks
// ---------------------------------------------------------------------------

const MetricCard = ({ title, value, icon: Icon, colorTheme, isDark, active, onClick }) => {
  const themes = {
    emerald: { light: 'bg-[#a3f0c2] text-[#135730]', dark: 'bg-[#0d4023]/40 border-[#156336] text-[#a3f0c2]', icon: 'text-[#1b8045]' },
    rose: { light: 'bg-[#ffc6c8] text-[#731a1e]', dark: 'bg-[#5c1619]/40 border-[#852024] text-[#ffc6c8]', icon: 'text-[#a12529]' },
    amber: { light: 'bg-[#ffe4a8] text-[#7a4a06]', dark: 'bg-[#4d3208]/40 border-[#7a4f0d] text-[#ffe4a8]', icon: 'text-[#b5790f]' },
    sky: { light: 'bg-[#c3eafb] text-[#124d6b]', dark: 'bg-[#0f3b54]/40 border-[#1a5b82] text-[#c3eafb]', icon: 'text-[#1e7ca8]' },
    indigo: { light: 'bg-[#c8cff4] text-[#242b5c]', dark: 'bg-[#1b224d]/40 border-[#2a3473] text-[#c8cff4]', icon: 'text-[#3c4a9e]' },
  };
  const theme = themes[colorTheme] || themes.sky;
  const styles = isDark ? `${theme.dark} border` : theme.light;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left p-5 rounded-[1.5rem] flex flex-col justify-between transition-all hover:scale-[1.02] shadow-sm ${styles} ${active ? 'ring-2 ring-offset-2 ring-blue-500 ' + (isDark ? 'ring-offset-[#0f1623]' : 'ring-offset-white') : ''}`}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-bold tracking-tight">{title}</span>
        <Icon className={`w-5 h-5 ${isDark ? 'opacity-80' : theme.icon}`} />
      </div>
      <span className="text-4xl font-black tracking-tighter mt-4">{value}</span>
    </button>
  );
};

const FieldLabel = ({ children }) => (
  <label className="text-[11px] font-bold uppercase tracking-wider opacity-60">{children}</label>
);

const inputClasses = (isDark) =>
  `w-full p-3 rounded-xl border font-medium outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-600 focus:border-blue-500 [color-scheme:dark]' : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'}`;

const selectClasses = (isDark) =>
  `w-full p-3 rounded-xl border font-medium outline-none cursor-pointer transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500 [color-scheme:dark]' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-blue-500'}`;

// Compact pill-style select used inside filter bars (status/employee/etc.)
// NOTE: backgrounds are kept fully opaque (no /alpha) on purpose — native
// <select> dropdown popups don't composite translucent backgrounds well,
// so a semi-transparent bg-slate-900/50 renders as a washed-out grey
// popup in Chrome/Edge instead of solid navy. Opaque colors fix that.
const filterSelectClasses = (isDark, active) =>
  `rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer transition-colors ${
    active
      ? isDark
        ? 'border-blue-500/60 text-blue-400 bg-blue-950 [color-scheme:dark]'
        : 'border-blue-500 text-blue-500 bg-blue-50'
      : isDark
        ? 'bg-slate-900 border-slate-700 text-slate-200 [color-scheme:dark]'
        : 'bg-slate-50 border-slate-300 text-slate-800'
  }`;

// Explicit inline styling for <option> elements. Some browsers (notably
// Windows Chrome/Edge) render the native option-list popup using the
// option's own background/color rather than inheriting the parent
// <select>'s Tailwind classes, so we set it directly to guarantee a dark
// popup instead of falling back to the OS default light grey list.
const optionStyle = (isDark) =>
  isDark ? { backgroundColor: '#0f172a', color: '#e2e8f0' } : undefined;

const slotTypeIcon = (type) => {
  if (type === 'handicap') return Accessibility;
  if (type === 'reserved') return ShieldCheck;
  return ParkingSquare;
};

const vehicleIcon = (category) => (category === '2_wheeler' ? Bike : Car);

const StatusBadge = ({ status, isDark }) => {
  const map = {
    available: { label: 'Available', cls: isDark ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-emerald-600 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
    occupied: { label: 'Occupied', cls: isDark ? 'text-rose-400 bg-rose-500/10 border-rose-500/30' : 'text-rose-600 bg-rose-50 border-rose-200', icon: Ban },
    reserved: { label: 'Reserved', cls: isDark ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' : 'text-amber-600 bg-amber-50 border-amber-200', icon: Clock3 },
    active: { label: 'Active', cls: isDark ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-emerald-600 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
    completed: { label: 'Completed', cls: isDark ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' : 'text-amber-600 bg-amber-50 border-amber-200', icon: Clock3 },
    unauthorized: { label: 'Unauthorized', cls: isDark ? 'text-rose-400 bg-rose-500/10 border-rose-500/30' : 'text-rose-600 bg-rose-50 border-rose-200', icon: Ban },
  };
  const conf = map[status] || { label: status, cls: isDark ? 'text-slate-400 bg-slate-500/10 border-slate-500/30' : 'text-slate-600 bg-slate-50 border-slate-200', icon: Clock3 };
  const Icon = conf.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-full text-[11px] font-bold uppercase tracking-wide ${conf.cls}`}>
      <Icon className="w-3 h-3" /> {conf.label}
    </span>
  );
};

const Avatar = ({ name }) => {
  const initials = name
    ? name.split(' ').filter(Boolean).slice(0, 2).map((n) => n[0]).join('').toUpperCase()
    : '?';
  return (
    <div className="w-7 h-7 shrink-0 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
      {initials}
    </div>
  );
};

const EmptyState = ({ isDark, label }) => (
  <div className="flex flex-col items-center justify-center text-center gap-2 py-16">
    <Car className={`h-10 w-10 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
    <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'} font-medium`}>{label}</p>
  </div>
);

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function SmartParkingManagement({ onBack, isDark, user }) {
  const roleCode = String(user?.roleCode || 'EMP').toUpperCase();
  const isEmployeeRole = roleCode === 'EMP';

  const [activeTab, setActiveTab] = useState("slots");

  const [slots, setSlots] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Slot tab filters
  const [slotSearch, setSlotSearch] = useState("");
  const [slotStatusFilter, setSlotStatusFilter] = useState("");

  // Reservation tab filters
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [isReservationModalOpen, setIsReservationModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // QR features state
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrSlot, setQrSlot] = useState(null);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scannerError, setScannerError] = useState(null);
  const [scanMessage, setScanMessage] = useState(null); // { type: 'success' | 'error', text }

  const tableRef = useRef(null);

  const [reservationForm, setReservationForm] = useState({
    employee_id: "",
    slot_id: "",
    reservation_date: "",
    start_time: "",
    end_time: "",
    reservation_type: "temporary",
    vehicle_number: ""
  });

  const [formData, setFormData] = useState({
    parking_zone_id: '',
    slot_number: '',
    slot_type: 'standard',
    vehicle_category: '4_wheeler',
    status: 'available'
  });

  const fetchSlots = async () => {
    try {
      const response = await fetch(`${API}/api/parking-slots`);
      const data = await response.json();
      setSlots(data);
    } catch (error) {
      console.error("Error fetching parking slots:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReservations = async () => {
    try {
      const response = await fetch(`${API}/api/parking-reservations`);
      const data = await response.json();
      setReservations(data);
    } catch (error) {
      console.error("Error fetching reservations:", error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API}/api/employees`);
      const data = await response.json();
      setEmployees(data);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const deleteSlot = async (id) => {
    try {
      const response = await fetch(`${API}/api/parking-slots/${id}`, { method: "DELETE" });
      await response.json();
      fetchSlots();
    } catch (error) {
      console.error("Error deleting slot:", error);
    }
  };

  const deleteReservation = async (id) => {
    try {
      const response = await fetch(`${API}/api/parking-reservations/${id}`, { method: "DELETE" });
      await response.json();
      fetchReservations();
    } catch (error) {
      console.error(error);
    }
  };

  const openModal = (slot = null) => {
    if (slot) {
      setEditingSlot(slot);
      setFormData({
        parking_zone_id: slot.parking_zone_id,
        slot_number: slot.slot_number,
        slot_type: slot.slot_type,
        vehicle_category: slot.vehicle_category,
        status: slot.status
      });
    } else {
      setEditingSlot(null);
      setFormData({
        parking_zone_id: '',
        slot_number: '',
        slot_type: 'standard',
        vehicle_category: '4_wheeler',
        status: 'available'
      });
    }
    setIsModalOpen(true);
  };

  const openReservationModal = (reservation = null, presetSlotId = null) => {
    if (reservation) {
      setEditingReservation(reservation);
      setReservationForm({
        employee_id: reservation.employee_id,
        slot_id: reservation.slot_id,
        reservation_date: reservation.reservation_date,
        start_time: reservation.start_time,
        end_time: reservation.end_time,
        reservation_type: reservation.reservation_type,
        vehicle_number: reservation.vehicle_number
      });
    } else {
      setEditingReservation(null);
      setReservationForm({
        employee_id: "",
        slot_id: presetSlotId ? String(presetSlotId) : "",
        reservation_date: presetSlotId ? new Date().toISOString().split("T")[0] : "",
        start_time: "",
        end_time: "",
        reservation_type: "temporary",
        vehicle_number: ""
      });
    }
    setIsReservationModalOpen(true);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const url = editingSlot
        ? `${API}/api/parking-slots/${editingSlot.slot_id}`
        : `${API}/api/parking-slots`;
      const method = editingSlot ? "PUT" : "POST";

      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      setIsModalOpen(false);
      fetchSlots();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    if (!reservationForm.employee_id) {
      alert("Please select an employee.");
      return;
    }
    if (!reservationForm.slot_id) {
      alert("Please select a parking slot.");
      return;
    }
    if (!reservationForm.vehicle_number.trim()) {
      alert("Vehicle number is required.");
      return;
    }
    if (reservationForm.end_time <= reservationForm.start_time) {
      alert("End time must be after Start time.");
      return;
    }

    const conflictingReservation = reservations.find((reservation) => {
      if (editingReservation && reservation.reservation_id === editingReservation.reservation_id) {
        return false;
      }
      return (
        Number(reservation.slot_id) === Number(reservationForm.slot_id) &&
        reservation.reservation_date.split("T")[0] === reservationForm.reservation_date &&
        reservationForm.start_time < reservation.end_time &&
        reservationForm.end_time > reservation.start_time
      );
    });

    if (conflictingReservation) {
      alert("This parking slot is already reserved for the selected date and time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const url = editingReservation
        ? `${API}/api/parking-reservations/${editingReservation.reservation_id}`
        : `${API}/api/parking-reservations`;
      const method = editingReservation ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: Number(reservationForm.employee_id),
          slot_id: Number(reservationForm.slot_id),
          reservation_date: reservationForm.reservation_date,
          start_time: reservationForm.start_time,
          end_time: reservationForm.end_time,
          reservation_type: reservationForm.reservation_type,
          vehicle_number: reservationForm.vehicle_number
        })
      });

      if (!response.ok) throw new Error("Failed to save reservation");

      await fetchReservations();
      setIsReservationModalOpen(false);
      setEditingReservation(null);
    } catch (error) {
      console.error(error);
      alert("Failed to save reservation");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    fetchSlots();
    fetchReservations();
    fetchEmployees();
  }, []);

  // Safety net: employees are never allowed to view Analytics, even if
  // activeTab was left in that state from a previous session/role.
  useEffect(() => {
    if (isEmployeeRole && activeTab === "analytics") {
      setActiveTab("slots");
    }
  }, [isEmployeeRole, activeTab]);

  const availableSlots = slots.filter((slot) => {
    if (slot.status !== "available") return false;
    if (!reservationForm.reservation_date || !reservationForm.start_time || !reservationForm.end_time) {
      return true;
    }
    const conflict = reservations.some((reservation) => {
      return (
        Number(reservation.slot_id) === Number(slot.slot_id) &&
        reservation.reservation_date.split("T")[0] === reservationForm.reservation_date &&
        reservationForm.start_time < reservation.end_time &&
        reservationForm.end_time > reservation.start_time &&
        (!editingReservation || reservation.reservation_id !== editingReservation.reservation_id)
      );
    });
    return !conflict;
  });

  useEffect(() => {
    if (
      reservationForm.slot_id &&
      !availableSlots.some((slot) => Number(slot.slot_id) === Number(reservationForm.slot_id))
    ) {
      setReservationForm((prev) => ({ ...prev, slot_id: "" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationForm.reservation_date, reservationForm.start_time, reservationForm.end_time, availableSlots, reservationForm.slot_id]);

  const employeeName = (id) => {
    const emp = employees.find((e) => e.employee_id === id);
    return emp ? `${emp.first_name} ${emp.last_name}` : id;
  };

  // -----------------------------------------------------------------------
  // QR code generation (per-slot) — mirrors Building Management's approach
  // -----------------------------------------------------------------------
  const currentQrUrl = useMemo(() => {
    if (!qrSlot) return '';
    const qrDataObj = {
      type: 'parking_slot',
      id: qrSlot.slot_id,
      zone: qrSlot.parking_zone_id,
      slot_number: qrSlot.slot_number,
    };
    const qrDataStr = encodeURIComponent(JSON.stringify(qrDataObj));
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrDataStr}`;
  }, [qrSlot]);

  const openQRModal = (slot) => {
    setQrSlot(slot);
    setShowQRModal(true);
  };

  const handleDownloadQR = async () => {
    if (!currentQrUrl || !qrSlot) return;
    try {
      const response = await fetch(currentQrUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${qrSlot.slot_number.replace(/\s+/g, '_')}_QR.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      alert("Failed to download QR code. You can right-click and save the image directly.");
    }
  };

  const handlePrintQR = () => {
    if (!currentQrUrl || !qrSlot) return;
    const printWin = window.open('', '_blank');
    printWin.document.write(`
      <html>
        <head><title>Print QR - ${qrSlot.slot_number}</title></head>
        <body style="display:flex; flex-direction:column; justify-content:center; align-items:center; height:100vh; margin:0; font-family:sans-serif;">
          <h1 style="margin-bottom: 5px;">Slot ${qrSlot.slot_number}</h1>
          <h3 style="margin-top: 0; color: #555;">Zone ${qrSlot.parking_zone_id}</h3>
          <img src="${currentQrUrl}" style="width:350px; height:350px; margin: 20px 0;" />
          <p style="font-size: 1.2rem; max-width: 400px; text-align: center;">Scan this QR code using the Smart BMS Portal to instantly reserve this parking slot.</p>
        </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 500);
  };

  // -----------------------------------------------------------------------
  // QR scanning — loads the html5-qrcode library at runtime and opens the
  // device's real camera (rear camera preferred on phones via
  // facingMode: "environment"), exactly like Building Management's scanner.
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (!showScannerModal) return;

    setScannerError(null);
    let html5QrCode;
    let isComponentMounted = true;

    const loadScanner = async () => {
      if (!window.Html5Qrcode) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/html5-qrcode';
          script.onload = resolve;
          script.onerror = () => reject(new Error("Failed to load QR scanner library."));
          document.body.appendChild(script);
        });
      }

      if (!isComponentMounted) return;

      html5QrCode = new window.Html5Qrcode("parking-qr-reader");

      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
          (decodedText) => {
            if (html5QrCode) {
              html5QrCode.stop().then(() => {
                html5QrCode.clear();
                setShowScannerModal(false);

                try {
                  const data = JSON.parse(decodedText);
                  if (data.type === 'parking_slot' && data.id) {
                    const slot = slots.find((s) => Number(s.slot_id) === Number(data.id));
                    if (!slot) {
                      setScanMessage({ type: 'error', text: "This QR code doesn't match any known parking slot." });
                    } else if (slot.status !== 'available') {
                      setScanMessage({ type: 'error', text: `Slot ${slot.slot_number} is currently ${slot.status} and can't be reserved right now.` });
                    } else {
                      setActiveTab('reservations');
                      openReservationModal(null, slot.slot_id);
                      setScanMessage({ type: 'success', text: `QR Validated! Slot ${slot.slot_number} selected — complete the reservation below.` });
                    }
                  } else {
                    setScanMessage({ type: 'error', text: "Invalid Parking QR Code format." });
                  }
                } catch (e) {
                  setScanMessage({ type: 'error', text: "Unrecognized QR Code. Please scan a valid Smart Parking QR." });
                }
                setTimeout(() => setScanMessage(null), 5000);
              }).catch((e) => console.error("Error stopping scanner:", e));
            }
          },
          () => {
            // Suppress continuous frame processing errors silently
          }
        );
      } catch (err) {
        if (isComponentMounted) {
          setScannerError("Camera access denied or unavailable. Please ensure camera permissions are granted.");
        }
      }
    };

    loadScanner().catch((err) => {
      if (isComponentMounted) setScannerError(err.message);
    });

    return () => {
      isComponentMounted = false;
      if (html5QrCode) {
        try {
          html5QrCode.stop().then(() => {
            html5QrCode.clear();
          }).catch(() => {
            html5QrCode.clear();
          });
        } catch (e) {
          try { html5QrCode.clear(); } catch (err) {}
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showScannerModal]);

  // Derived, filtered lists -----------------------------------------------
  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (slotStatusFilter && slot.status !== slotStatusFilter) return false;
      if (slotSearch) {
        const q = slotSearch.toLowerCase();
        const hay = `${slot.slot_number} zone ${slot.parking_zone_id} ${slot.slot_type} ${slot.vehicle_category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [slots, slotStatusFilter, slotSearch]);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (employeeFilter && String(r.employee_id) !== String(employeeFilter)) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (dateFilter && r.reservation_date.split("T")[0] !== dateFilter) return false;
      return true;
    });
  }, [reservations, employeeFilter, statusFilter, dateFilter]);

  const scrollToTable = () => {
    setTimeout(() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  };

  const counts = {
    available: slots.filter((s) => s.status === 'available').length,
    occupied: slots.filter((s) => s.status === 'occupied').length,
    reserved: slots.filter((s) => s.status === 'reserved').length,
  };

  if (loading) {
    return (
      <div className={`w-full h-full min-h-[500px] flex flex-col items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
        <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-bold tracking-widest uppercase opacity-50">Loading Parking Data...</p>
      </div>
    );
  }

  return (
    <div className={`font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            Smart Parking Management
            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
              Live
            </span>
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Manage parking slots, reservations and monitor utilization in real time.
          </p>
        </div>

        {activeTab !== "analytics" && (
          <button
            onClick={() => (activeTab === "slots" ? openModal() : openReservationModal())}
            className="flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 transition-all w-full sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            {activeTab === "slots" ? "Add Slot" : "Add Reservation"}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className={`inline-flex items-center gap-1 p-1 rounded-xl mb-8 border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
        {[
          { key: 'slots', label: 'Parking Slots', icon: ParkingSquare },
          { key: 'reservations', label: 'Reservations', icon: CalendarClock },
          ...(isEmployeeRole ? [] : [{ key: 'analytics', label: 'Analytics', icon: BarChart3 }]),
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow'
                  : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SLOTS TAB                                                      */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "slots" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MetricCard
              title="Available Slots" value={counts.available} icon={CheckCircle2}
              colorTheme="emerald" isDark={isDark}
              active={slotStatusFilter === 'available'}
              onClick={() => { setSlotStatusFilter(slotStatusFilter === 'available' ? '' : 'available'); scrollToTable(); }}
            />
            <MetricCard
              title="Occupied Slots" value={counts.occupied} icon={Ban}
              colorTheme="rose" isDark={isDark}
              active={slotStatusFilter === 'occupied'}
              onClick={() => { setSlotStatusFilter(slotStatusFilter === 'occupied' ? '' : 'occupied'); scrollToTable(); }}
            />
            <MetricCard
              title="Reserved Slots" value={counts.reserved} icon={Clock3}
              colorTheme="amber" isDark={isDark}
              active={slotStatusFilter === 'reserved'}
              onClick={() => { setSlotStatusFilter(slotStatusFilter === 'reserved' ? '' : 'reserved'); scrollToTable(); }}
            />
          </div>

          {/* Filter bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className={`flex items-center border rounded-xl px-3 py-2.5 flex-grow max-w-md ${isDark ? 'bg-slate-900/50 border-slate-700 focus-within:border-blue-500' : 'bg-slate-50 border-slate-300 focus-within:border-blue-500'}`}>
              <Search className={`w-4 h-4 mr-2 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                placeholder="Search by slot number, zone or type..."
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                className="bg-transparent border-none outline-none text-sm w-full font-medium"
              />
              {slotSearch && <X className="w-4 h-4 cursor-pointer opacity-50" onClick={() => setSlotSearch('')} />}
            </div>

            <div className="relative">
              <select
                value={slotStatusFilter}
                onChange={(e) => setSlotStatusFilter(e.target.value)}
                className={`pl-4 pr-9 py-2.5 ${filterSelectClasses(isDark, !!slotStatusFilter)}`}
              >
                <option style={optionStyle(isDark)} value="">All Statuses</option>
                <option style={optionStyle(isDark)} value="available">Available</option>
                <option style={optionStyle(isDark)} value="occupied">Occupied</option>
                <option style={optionStyle(isDark)} value="reserved">Reserved</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className={`scroll-mt-6 rounded-3xl border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full min-w-[720px] text-sm text-left">
                <thead className={`sticky top-0 z-10 text-[10px] uppercase font-black tracking-widest border-b ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                  <tr>
                    <th className="px-6 py-4">Slot</th>
                    <th className="px-6 py-4">Zone</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Vehicle Category</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {filteredSlots.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState isDark={isDark} label={slots.length === 0 ? "No parking slots found." : "No slots match your filters."} />
                      </td>
                    </tr>
                  )}

                  {filteredSlots.map((slot) => {
                    const TypeIcon = slotTypeIcon(slot.slot_type);
                    const VehicleIcon = vehicleIcon(slot.vehicle_category);
                    return (
                      <tr key={slot.slot_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{slot.slot_number}</span>
                            <span className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>#{slot.slot_id}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            <MapPin className="w-3.5 h-3.5 opacity-50" /> Zone {slot.parking_zone_id}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 capitalize text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            <TypeIcon className="w-3.5 h-3.5 opacity-50" /> {slot.slot_type}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 capitalize text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            <VehicleIcon className="w-3.5 h-3.5 opacity-50" /> {slot.vehicle_category?.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={slot.status} isDark={isDark} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2 justify-end">
                            {!isEmployeeRole && (
                              <button
                                onClick={() => openQRModal(slot)}
                                title="Generate QR"
                                className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-indigo-100'}`}
                              >
                                <QrCode className="h-4 w-4 text-indigo-500" />
                              </button>
                            )}
                            <button
                              onClick={() => openModal(slot)}
                              className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-blue-100'}`}
                            >
                              <Edit2 className="h-4 w-4 text-blue-500" />
                            </button>
                            <button
                              onClick={() => deleteSlot(slot.slot_id)}
                              className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-red-100'}`}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* RESERVATIONS TAB                                               */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "reservations" && (
        <div className="space-y-6">
          {/* Filter bar */}
          <div className={`flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 border-t border-b py-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            <div className="flex items-center gap-3">
              <Users className={`w-6 h-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
              <div>
                <h2 className="text-lg font-black tracking-tight">Reservation Log</h2>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{filteredReservations.length} of {reservations.length} reservations</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              <div className="relative">
                <select
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                  className={`pl-9 pr-9 py-2.5 ${filterSelectClasses(isDark, !!employeeFilter)}`}
                >
                  <option style={optionStyle(isDark)} value="">All Employees</option>
                  {employees.map((emp) => (
                    <option style={optionStyle(isDark)} key={emp.employee_id} value={emp.employee_id}>{emp.first_name} {emp.last_name}</option>
                  ))}
                </select>
                <UserCircle2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`pl-4 pr-9 py-2.5 ${filterSelectClasses(isDark, !!statusFilter)}`}
                >
                  <option style={optionStyle(isDark)} value="">All Statuses</option>
                  <option style={optionStyle(isDark)} value="active">Active</option>
                  <option style={optionStyle(isDark)} value="completed">Completed</option>
                  <option style={optionStyle(isDark)} value="unauthorized">Unauthorized</option>
                </select>
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
              </div>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className={`px-4 py-2.5 ${filterSelectClasses(isDark, !!dateFilter)}`}
              />

              {(employeeFilter || statusFilter || dateFilter) && (
                <button
                  onClick={() => { setEmployeeFilter(''); setStatusFilter(''); setDateFilter(''); }}
                  className={`text-xs font-bold px-3 py-2.5 rounded-xl ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className={`rounded-3xl border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full min-w-[980px] text-sm text-left">
                <thead className={`sticky top-0 z-10 text-[10px] uppercase font-black tracking-widest border-b ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                  <tr>
                    <th className="px-6 py-4">Employee</th>
                    <th className="px-6 py-4">Reserved For</th>
                    <th className="px-6 py-4">Slot</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Time</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Authorization</th>
                    <th className="px-6 py-4">Vehicle No.</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {filteredReservations.length === 0 && (
                    <tr>
                      <td colSpan={9}>
                        <EmptyState isDark={isDark} label={reservations.length === 0 ? "No reservations found." : "No reservations match your filters."} />
                      </td>
                    </tr>
                  )}

                  {filteredReservations.map((r) => (
                    <tr key={r.reservation_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Avatar name={employeeName(r.employee_id)} />
                          <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{employeeName(r.employee_id)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${r.reservation_type === "visitor" ? (isDark ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30' : 'bg-purple-100 text-purple-700') : (isDark ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' : 'bg-blue-100 text-blue-700')}`}>
                          {r.reservation_type === "visitor" ? "Visitor" : "Employee"}
                        </span>
                      </td>
                      <td className={`px-6 py-4 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>#{r.slot_id}</td>
                      <td className={`px-6 py-4 font-medium whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {new Date(r.reservation_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{r.start_time} – {r.end_time}</td>
                      <td className="px-6 py-4"><StatusBadge status={r.status} isDark={isDark} /></td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-full text-[11px] font-bold uppercase tracking-wide ${r.is_authorized ? (isDark ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-emerald-600 bg-emerald-50 border-emerald-200') : (isDark ? 'text-rose-400 bg-rose-500/10 border-rose-500/30' : 'text-rose-600 bg-rose-50 border-rose-200')}`}>
                          {r.is_authorized ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                          {r.is_authorized ? "Authorized" : "Unauthorized"}
                        </span>
                      </td>
                      <td className={`px-6 py-4 font-mono text-xs ${!r.vehicle_number && (isDark ? 'text-slate-500 italic' : 'text-slate-400 italic')}`}>
                        {r.vehicle_number || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => openReservationModal(r)}
                            className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-blue-100'}`}
                          >
                            <Edit2 className="h-4 w-4 text-blue-500" />
                          </button>
                          <button
                            onClick={() => deleteReservation(r.reservation_id)}
                            className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-red-100'}`}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* ANALYTICS TAB                                                  */}
      {/* ------------------------------------------------------------- */}
      {activeTab === "analytics" && !isEmployeeRole && <ParkingUtilizationAnalytics isDark={isDark} />}

      {/* --------------------------------------------------------------- */}
      {/* Slot Modal                                                       */}
      {/* --------------------------------------------------------------- */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className={`w-full max-w-lg p-7 rounded-[1.75rem] shadow-2xl relative max-h-[90vh] overflow-y-auto ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className={`absolute top-5 right-5 p-2 rounded-full transition-colors ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className={`p-3 rounded-full mb-3 w-fit ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                <ParkingSquare className="w-5 h-5" />
              </div>
              <h2 className="text-2xl font-black mb-1">{editingSlot ? "Edit Parking Slot" : "Add Parking Slot"}</h2>
              <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {editingSlot ? "Update the details for this slot." : "Register a new slot in the parking directory."}
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel>Parking Zone ID *</FieldLabel>
                    <input
                      type="number" name="parking_zone_id" placeholder="e.g., 1"
                      value={formData.parking_zone_id} onChange={handleInputChange}
                      className={inputClasses(isDark)} required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel>Slot Number *</FieldLabel>
                    <input
                      type="text" name="slot_number" placeholder="e.g., A-01"
                      value={formData.slot_number} onChange={handleInputChange}
                      className={inputClasses(isDark)} required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel>Slot Type</FieldLabel>
                    <select name="slot_type" value={formData.slot_type} onChange={handleInputChange} className={selectClasses(isDark)}>
                      <option style={optionStyle(isDark)} value="standard">Standard</option>
                      <option style={optionStyle(isDark)} value="handicap">Handicap</option>
                      <option style={optionStyle(isDark)} value="reserved">Reserved</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel>Vehicle Category</FieldLabel>
                    <select name="vehicle_category" value={formData.vehicle_category} onChange={handleInputChange} className={selectClasses(isDark)}>
                      <option style={optionStyle(isDark)} value="2_wheeler">2 Wheeler</option>
                      <option style={optionStyle(isDark)} value="4_wheeler">4 Wheeler</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <FieldLabel>Status</FieldLabel>
                  <select name="status" value={formData.status} onChange={handleInputChange} className={selectClasses(isDark)}>
                    <option style={optionStyle(isDark)} value="available">Available</option>
                    <option style={optionStyle(isDark)} value="occupied">Occupied</option>
                    <option style={optionStyle(isDark)} value="reserved">Reserved</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button" onClick={() => setIsModalOpen(false)}
                    className={`px-4 py-2.5 rounded-xl font-bold text-sm border ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit" disabled={isSubmitting}
                    className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30'}`}
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingSlot ? "Update Slot" : "Create Slot"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------- */}
      {/* Reservation Modal                                                */}
      {/* --------------------------------------------------------------- */}
      <AnimatePresence>
        {isReservationModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className={`w-full max-w-xl p-7 rounded-[1.75rem] shadow-2xl relative max-h-[90vh] overflow-y-auto ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}
            >
              <button
                onClick={() => { setIsReservationModalOpen(false); setEditingReservation(null); }}
                className={`absolute top-5 right-5 p-2 rounded-full transition-colors ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}
              >
                <X className="w-4 h-4" />
              </button>

              <div className={`p-3 rounded-full mb-3 w-fit ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                <CalendarClock className="w-5 h-5" />
              </div>
              <h2 className="text-2xl font-black mb-1">{editingReservation ? "Edit Reservation" : "Add Reservation"}</h2>
              <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {editingReservation ? "Update this reservation's details." : "Book a parking slot for an employee or visitor."}
              </p>

              <form onSubmit={handleReservationSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel>Employee *</FieldLabel>
                    <select
                      value={reservationForm.employee_id}
                      onChange={(e) => setReservationForm({ ...reservationForm, employee_id: e.target.value })}
                      className={selectClasses(isDark)} required
                    >
                      <option style={optionStyle(isDark)} value="">Select Employee</option>
                      {employees.map((employee) => (
                        <option style={optionStyle(isDark)} key={employee.employee_id} value={employee.employee_id}>
                          {employee.first_name} {employee.last_name} (ID: {employee.employee_id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <FieldLabel>Parking Slot *</FieldLabel>
                    <select
                      value={reservationForm.slot_id}
                      onChange={(e) => setReservationForm({ ...reservationForm, slot_id: e.target.value })}
                      className={selectClasses(isDark)} required
                    >
                      <option style={optionStyle(isDark)} value="">Select Parking Slot</option>
                      {availableSlots.map((slot) => (
                        <option style={optionStyle(isDark)} key={slot.slot_id} value={slot.slot_id}>
                          {slot.slot_number} ({slot.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <FieldLabel>Reservation Date *</FieldLabel>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={reservationForm.reservation_date}
                    onChange={(e) => setReservationForm({ ...reservationForm, reservation_date: e.target.value })}
                    className={inputClasses(isDark)} required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel>Start Time</FieldLabel>
                    <input
                      type="time"
                      value={reservationForm.start_time}
                      onChange={(e) => setReservationForm({ ...reservationForm, start_time: e.target.value })}
                      className={inputClasses(isDark)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel>End Time</FieldLabel>
                    <input
                      type="time"
                      value={reservationForm.end_time}
                      onChange={(e) => setReservationForm({ ...reservationForm, end_time: e.target.value })}
                      className={inputClasses(isDark)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel>Reservation Type</FieldLabel>
                    <select
                      value={reservationForm.reservation_type}
                      onChange={(e) => setReservationForm({ ...reservationForm, reservation_type: e.target.value })}
                      className={selectClasses(isDark)}
                    >
                      <option style={optionStyle(isDark)} value="temporary">Temporary</option>
                      <option style={optionStyle(isDark)} value="permanent">Permanent</option>
                      <option style={optionStyle(isDark)} value="visitor">Visitor</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel>Vehicle Number *</FieldLabel>
                    <input
                      type="text" placeholder="e.g., DL01CD5678"
                      value={reservationForm.vehicle_number}
                      onChange={(e) => setReservationForm({ ...reservationForm, vehicle_number: e.target.value })}
                      className={inputClasses(isDark)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setIsReservationModalOpen(false); setEditingReservation(null); }}
                    className={`px-4 py-2.5 rounded-xl font-bold text-sm border ${isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit" disabled={isSubmitting}
                    className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30'}`}
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingReservation ? "Update Reservation" : "Create Reservation"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------- */}
      {/* Scan toast (success / error feedback after a QR scan)            */}
      {/* --------------------------------------------------------------- */}
      <AnimatePresence>
        {scanMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2 px-4 py-3 rounded-2xl shadow-2xl border max-w-[92vw] sm:max-w-md ${
              scanMessage.type === 'success'
                ? isDark ? 'bg-emerald-950 border-emerald-700 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : isDark ? 'bg-rose-950 border-rose-700 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {scanMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
            <span className="text-sm font-bold">{scanMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------- */}
      {/* Floating Action Button — Scan QR to Reserve                     */}
      {/* --------------------------------------------------------------- */}
      {activeTab !== "analytics" && (
        <button
          onClick={() => setShowScannerModal(true)}
          className={`fixed bottom-6 right-6 z-40 p-4 rounded-full shadow-[0_8px_30px_rgba(37,99,235,0.4)] hover:scale-105 transition-transform flex items-center justify-center group ${
            isDark ? 'bg-blue-500 text-white' : 'bg-blue-600 text-white'
          }`}
        >
          <ScanLine className="w-6 h-6" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-[170px] transition-all duration-300 ease-in-out font-bold pl-0 group-hover:pl-3 text-sm">
            Scan QR to Reserve
          </span>
        </button>
      )}

      {/* --------------------------------------------------------------- */}
      {/* QR Generator Modal                                               */}
      {/* --------------------------------------------------------------- */}
      <AnimatePresence>
        {showQRModal && qrSlot && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className={`w-full max-w-sm rounded-[2rem] p-6 shadow-2xl relative ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}
            >
              <button
                onClick={() => setShowQRModal(false)}
                className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className={`text-xl font-black mb-1 text-center ${isDark ? 'text-white' : 'text-slate-900'}`}>Parking Slot QR</h3>
              <p className={`text-xs text-center mb-6 px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                This QR code links directly to slot <span className="font-bold">{qrSlot.slot_number}</span> (Zone {qrSlot.parking_zone_id}).
              </p>

              <div className="bg-white p-4 rounded-2xl flex justify-center mb-6 mx-auto shadow-inner border border-slate-200" style={{ width: 'fit-content' }}>
                <img src={currentQrUrl} alt="Parking Slot QR" className="w-48 h-48 rounded-lg" />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleDownloadQR}
                  className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center text-sm transition-colors ${isDark ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                >
                  <Download className="w-4 h-4 mr-2" /> Download
                </button>
                <button
                  onClick={handlePrintQR}
                  className={`flex-1 py-3 border-2 rounded-xl font-bold flex items-center justify-center text-sm transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
                >
                  <Printer className="w-4 h-4 mr-2" /> Print
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------- */}
      {/* QR Scanner Modal — opens the device's real camera                */}
      {/* --------------------------------------------------------------- */}
      <AnimatePresence>
        {showScannerModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className={`w-full max-w-md rounded-[2rem] p-6 shadow-2xl relative flex flex-col items-center ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}
            >
              <button
                onClick={() => setShowScannerModal(false)}
                className={`absolute top-4 right-4 p-2 rounded-full z-10 transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
              >
                <X className="w-5 h-5" />
              </button>

              <div className={`p-3 rounded-full mb-3 ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                <QrCode className="w-6 h-6" />
              </div>

              <h3 className={`text-xl font-black mb-2 text-center ${isDark ? 'text-white' : 'text-slate-900'}`}>Scan Parking QR</h3>
              <p className={`text-xs text-center mb-6 px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Point your camera at a parking slot's QR code to instantly select it for reservation.
              </p>

              <div className="w-full max-w-[300px] overflow-hidden rounded-2xl bg-black mb-2 relative min-h-[300px] flex items-center justify-center border-4 border-blue-500/30">
                <div id="parking-qr-reader" className="w-full h-full flex items-center justify-center"></div>

                {/* Scanning reticle animation */}
                {!scannerError && (
                  <div className="absolute inset-0 pointer-events-none z-10">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 m-4 rounded-tl-lg" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 m-4 rounded-tr-lg" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 m-4 rounded-bl-lg" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 m-4 rounded-br-lg" />
                    <motion.div
                      animate={{ y: [0, 260, 0] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="w-full h-0.5 bg-blue-500/80 shadow-[0_0_15px_rgba(37,99,235,0.8)] absolute top-4"
                    />
                  </div>
                )}

                {/* Error overlay */}
                {scannerError && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-6 text-center">
                    <AlertCircle className="w-10 h-10 mb-3 text-red-500" />
                    <span className="text-red-500 text-xs font-bold leading-relaxed">{scannerError}</span>
                  </div>
                )}
              </div>

              <p className={`text-[11px] text-center mt-3 px-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Camera access requires HTTPS and browser permission. On mobile this opens your rear camera automatically.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
