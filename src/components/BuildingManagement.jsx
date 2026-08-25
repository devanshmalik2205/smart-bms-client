import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    MapPin, Building2, Layers, Users, Thermometer, 
    ShieldAlert, CheckCircle2, Activity, ChevronDown, 
    Search, Server, Network, Loader2, Briefcase, Code, 
    Calculator, Wrench, Headset, Home, DoorOpen,
    ArrowRight, AlertCircle, Calendar as CalendarIcon,
    Monitor, Wifi, Clock, Lock, QrCode, ScanLine, Printer, Download, X, ChevronLeft,
    Trash2, UserPlus, Info
} from 'lucide-react';

const getDepartmentIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('hr') || n.includes('human')) return Briefcase;
    if (n.includes('engineer') || n.includes('dev') || n.includes('it')) return Code;
    if (n.includes('financ') || n.includes('account')) return Calculator;
    if (n.includes('facilit') || n.includes('mainten')) return Wrench;
    if (n.includes('operat')) return Activity;
    if (n.includes('resident')) return Home;
    if (n.includes('support') || n.includes('service')) return Headset;
    return Users;
};

const SelectorNode = ({ icon: Icon, step, label, options, value, onChange, isDark, isLoading, disabled }) => {
    const isSelected = !!value;
    
    return (
        <motion.div 
            layout
            initial={{ opacity: 0, x: -20, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className={`relative flex flex-col w-full md:w-56 lg:w-64 shrink-0 group ${disabled ? 'opacity-80' : ''}`}
        >
            {!disabled && (
                <div className={`absolute -inset-0.5 rounded-2xl blur opacity-0 group-hover:opacity-30 transition duration-500 ${
                    isSelected ? (isDark ? 'bg-emerald-500' : 'bg-emerald-400') : (isDark ? 'bg-indigo-500' : 'bg-indigo-400')
                }`} />
            )}
            
            <div className={`relative flex flex-col p-2.5 sm:p-3 rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
                isSelected 
                    ? (isDark ? 'bg-slate-900/80 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.1)]' : 'bg-white/90 border-emerald-200 shadow-emerald-500/10')
                    : (isDark ? 'bg-slate-900/60 border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.15)]' : 'bg-white border-indigo-200 shadow-indigo-500/10')
            } ${disabled ? (isDark ? 'bg-slate-900/90 border-slate-700 shadow-none' : 'bg-slate-50 border-slate-200 shadow-none') : ''}`}>
                <div className="flex items-center gap-2 mb-1.5 sm:mb-2 px-1">
                    <div className={`flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full text-[9px] sm:text-[10px] font-bold ${
                        isSelected 
                            ? (disabled ? 'bg-slate-500 text-white' : 'bg-emerald-500 text-white') 
                            : 'bg-indigo-500 text-white animate-pulse'
                    }`}>
                        {isSelected ? '✓' : step}
                    </div>
                    <span className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider ${
                        isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                        {label}
                    </span>
                    {isLoading && <Loader2 className="w-3 h-3 ml-auto animate-spin text-indigo-500" />}
                </div>

                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Icon className={`h-4 w-4 ${
                            isSelected ? (disabled ? 'text-slate-500' : 'text-emerald-500') : 'text-indigo-500'
                        }`} />
                    </div>
                    <select
                        value={value || ''}
                        onChange={(e) => onChange(e.target.value)}
                        disabled={disabled}
                        className={`w-full pl-9 pr-10 py-2 sm:py-2.5 rounded-xl appearance-none text-xs sm:text-sm font-semibold focus:outline-none transition-all bg-transparent
                            ${isDark ? 'text-white' : 'text-slate-900'}
                            ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:bg-slate-500/5 focus:bg-slate-500/10'}`}
                    >
                        <option value="" disabled className={isDark ? 'bg-slate-900' : 'bg-white'}>
                            Select {label.split(' / ')[0]}...
                        </option>
                        {options.map((opt) => (
                            <option key={opt.id} value={opt.id} className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                        {disabled ? (
                            <Lock className={`h-3.5 w-3.5 opacity-50 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                        ) : (
                            <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${isSelected ? 'text-emerald-500' : 'text-indigo-500'}`} />
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

const Connector = ({ isDark }) => (
    <motion.div 
        layout
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0 }}
        className="hidden lg:flex items-center justify-center shrink-0 px-2"
    >
        <ArrowRight className={`w-5 h-5 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
    </motion.div>
);

const DynamicPrompt = ({ step, isDark, isStandardUser }) => {
    const adminPrompts = {
        1: { icon: MapPin, title: "Locate Region", desc: "Select a regional branch to begin mapping your facility operations." },
        2: { icon: Building2, title: "Select Facility", desc: "Region confirmed. Now, identify the specific building to monitor." },
        3: { icon: Layers, title: "Target Floor Level", desc: "Facility locked. Choose a specific floor level to view telemetry & spaces." }
    };
    const userPrompts = {
        1: { icon: MapPin, title: "Locating Branch", desc: "Connecting to your assigned regional branch..." },
        2: { icon: Building2, title: "Locating Facility", desc: "Connecting to your assigned building..." },
        3: { icon: Layers, title: "Select Floor", desc: "Choose a floor level to find available spaces and book your room." }
    };
    
    const prompts = isStandardUser ? userPrompts : adminPrompts;
    const current = prompts[step] || prompts[1];
    const Icon = current.icon;

    return (
        <motion.div 
            key={step}
            initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
            transition={{ duration: 0.5 }}
            className={`flex flex-col items-center justify-center py-20 sm:py-32 lg:py-40 rounded-[2rem] sm:rounded-[2.5rem] border backdrop-blur-sm transition-all duration-500 ${
                isDark ? 'border-indigo-500/10 bg-indigo-500/[0.02] shadow-[inset_0_0_100px_rgba(99,102,241,0.03)]' : 'border-indigo-100 bg-indigo-50/30'
            }`}
        >
            <div className="relative mb-6 sm:mb-8">
                <div className={`absolute -inset-6 rounded-full blur-2xl animate-pulse opacity-60 ${isDark ? 'bg-indigo-500/20' : 'bg-indigo-300/40'}`} />
                <motion.div 
                    animate={{ y: [0, -10, 0] }} 
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-[1.25rem] sm:rounded-[1.5rem] flex items-center justify-center shadow-2xl ${
                        isDark ? 'bg-slate-900 border border-indigo-500/30 text-indigo-400' : 'bg-white border border-indigo-200 text-indigo-600'
                    }`}
                >
                    <Icon className="w-8 h-8 sm:w-10 sm:h-10" />
                </motion.div>
                <div className="absolute -bottom-2 -right-2 sm:-bottom-3 sm:-right-3 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-xs sm:text-sm font-black border-4 border-white dark:border-[#070b14] shadow-lg">
                    {step}
                </div>
            </div>
            <h3 className={`text-xl sm:text-2xl lg:text-3xl font-black tracking-tight mb-2 sm:mb-3 text-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {current.title}
            </h3>
            <p className={`text-xs sm:text-sm text-center max-w-[280px] sm:max-w-sm px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {current.desc}
            </p>
        </motion.div>
    );
};

const DepartmentCard = ({ department, index, isDark }) => {
    const Icon = getDepartmentIcon(department.department_name);
    const idNum = parseInt(department.department_id) || index + 1;
    const isAlert = idNum % 7 === 0;
    
    const currentOccupancy = 12 + (idNum * 7 % 45); 
    const maxOccupancy = currentOccupancy + 5 + (idNum % 15);
    const occupancyPercent = Math.min(100, Math.max(0, (currentOccupancy / maxOccupancy) * 100));

    const temp = 21 + (idNum % 4) + (isAlert ? 3 : 0);
    const networkStatus = idNum % 5 === 0 ? 'Degraded' : 'Optimal';

    return (
        <motion.div 
            layout
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ delay: index * 0.05, duration: 0.4, ease: "easeOut" }}
            whileHover={{ y: -4, scale: 1.01 }}
            className={`relative overflow-hidden rounded-3xl border backdrop-blur-xl transition-all duration-300 group flex flex-col h-full
                ${isAlert 
                    ? (isDark 
                        ? 'bg-rose-950/20 border-rose-500/40 hover:border-rose-500/80 hover:shadow-[0_8px_40px_rgb(225,29,72,0.2)]' 
                        : 'bg-rose-50 border-rose-300 hover:border-rose-400 hover:shadow-[0_8px_40px_rgb(225,29,72,0.15)]')
                    : (isDark 
                        ? 'bg-white/5 border-white/10 hover:border-white/20 hover:shadow-[0_8px_40px_rgb(255,255,255,0.08)]'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)]')
                }`}
        >
            <div className={`absolute -inset-1 opacity-0 blur-2xl transition-all duration-700 group-hover:opacity-50 
                ${isAlert 
                    ? (isDark ? 'bg-gradient-to-br from-rose-500/40 to-transparent' : 'bg-gradient-to-br from-rose-400/30 to-transparent')
                    : (isDark ? 'bg-gradient-to-br from-indigo-500/30 to-transparent' : 'bg-gradient-to-br from-indigo-400/20 to-transparent')
                }`} 
            />

            <div className="relative p-5 sm:p-6 flex flex-col flex-grow">
                <div className="flex justify-between items-start mb-4 sm:mb-5">
                    <div className={`p-2.5 sm:p-3 rounded-2xl shadow-inner ${isAlert 
                        ? (isDark ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600') 
                        : (isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600')}`}>
                        <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    
                    <div className={`px-2.5 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase border flex items-center shadow-sm backdrop-blur-md
                        ${isAlert 
                            ? (isDark ? 'bg-rose-500/20 border-rose-500/50 text-rose-300' : 'bg-rose-100 border-rose-300 text-rose-700') 
                            : (isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')}`}>
                        {isAlert ? <ShieldAlert className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5" /> : <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 sm:mr-1.5" />}
                        {isAlert ? 'Action Req' : 'Nominal'}
                    </div>
                </div>

                <div className="mb-6 sm:mb-8 flex-grow">
                    <h3 className={`text-lg sm:text-xl font-black tracking-tight leading-tight mb-1.5 sm:mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {department.department_name}
                    </h3>
                    <p className={`text-xs sm:text-sm leading-relaxed line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {department.description}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-5 sm:mb-6 mt-auto">
                    <div className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border backdrop-blur-sm ${isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50/80 border-slate-200'}`}>
                        <div className={`flex items-center mb-1 sm:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Thermometer className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 text-amber-500" />
                            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">Temp</span>
                        </div>
                        <span className={`text-sm sm:text-base font-black ${temp > 24 ? 'text-amber-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            {temp}°C
                        </span>
                    </div>
                    <div className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border backdrop-blur-sm ${isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50/80 border-slate-200'}`}>
                        <div className={`flex items-center mb-1 sm:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Network className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 text-cyan-500" />
                            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">Net</span>
                        </div>
                        <span className={`text-sm sm:text-base font-black truncate ${networkStatus === 'Degraded' ? 'text-rose-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            {networkStatus}
                        </span>
                    </div>
                </div>

                <div className="mt-auto">
                    <div className="flex justify-between items-end mb-2 sm:mb-3">
                        <span className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5" /> Occupancy
                        </span>
                        <span className={`text-base sm:text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {currentOccupancy} <span className={`text-xs sm:text-sm font-semibold ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>/ {maxOccupancy}</span>
                        </span>
                    </div>
                    <div className={`h-2 sm:h-2.5 w-full rounded-full overflow-hidden shadow-inner ${isDark ? 'bg-slate-900/80' : 'bg-slate-200'}`}>
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${occupancyPercent}%` }}
                            transition={{ duration: 1.5, ease: "easeOut", delay: index * 0.1 }}
                            className={`h-full rounded-full relative ${
                                occupancyPercent > 85 ? 'bg-rose-500' : 
                                occupancyPercent > 60 ? 'bg-amber-500' : 'bg-indigo-500'
                            }`}
                        >
                            <div className="absolute inset-0 bg-white/30 w-full animate-[shimmer_2s_infinite]" />
                        </motion.div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default function BuildingManagement({ user, targetOrgId, isDark, onBack, initialSelection, onClearIntent }) {
    const [branches, setBranches] = useState([]);
    const [activeBranchId, setActiveBranchId] = useState(null);
    const roomDetailsRef = useRef(null);
    
    const [buildings, setBuildings] = useState([]);
    const [activeBuildingId, setActiveBuildingId] = useState(null);
    
    const [floors, setFloors] = useState([]);
    const [activeFloorId, setActiveFloorId] = useState(null);
    
    const [departments, setDepartments] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [employees, setEmployees] = useState([]);
    
    const [activeTab, setActiveTab] = useState('space'); 
    const [searchQuery, setSearchQuery] = useState('');
    const [fetchError, setFetchError] = useState(null);
    
    const [isLoading, setIsLoading] = useState({ branches: true, buildings: false, floors: false, data: false });
    const [loadedFloorId, setLoadedFloorId] = useState(null);
    
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [bookingPurpose, setBookingPurpose] = useState('Quick Sync');
    const [bookingStartTime, setBookingStartTime] = useState('10:00');
    const [bookingEndTime, setBookingEndTime] = useState('11:00');
    const [inviteeInput, setInviteeInput] = useState('');
    const [selectedInvitees, setSelectedInvitees] = useState([]);
    
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [isBookingLoading, setIsBookingLoading] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(null);
    const [bookingActionError, setBookingActionError] = useState(null);

    // QR Features State
    const [showQRModal, setShowQRModal] = useState(false);
    const [showScannerModal, setShowScannerModal] = useState(false);
    const [pendingScannedRoom, setPendingScannedRoom] = useState(null);
    const [scannerError, setScannerError] = useState(null);

    // Auto-selection flags to prevent override loops
    const [hasAutoSelectedBranch, setHasAutoSelectedBranch] = useState(false);
    const [hasAutoSelectedBuilding, setHasAutoSelectedBuilding] = useState(false);

    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    const activeOrgId = targetOrgId || user?.orgId || 1; 

    // Authorization evaluation for dedicated spaces & QR tools
    const adminRoles = ['SA', 'CEO', 'PA', 'BM', 'HR'];
    const canManageDedicated = adminRoles.includes(user?.roleCode); 
    const needsApproval = ['EMP', 'SS', 'MS'].includes(user?.roleCode); 
    
    // Standard User flag: if true, UI simplifies and auto-selects their location
    const isStandardUser = !adminRoles.includes(user?.roleCode);

    const authHeaders = useMemo(() => ({
        'x-user-role': user?.roleCode || 'EMP', 
        'x-org-id': String(activeOrgId), 
        'x-user-id': String(user?.id || 1),
        'Content-Type': 'application/json'
    }), [user, activeOrgId]);

    // Handle Browser Back Navigation Safely
    const onBackRef = useRef(onBack);
    useEffect(() => {
        onBackRef.current = onBack;
    }, [onBack]);

    useEffect(() => {
        window.history.pushState({ name: 'building_view' }, '');
        const handlePopState = () => {
            if (onBackRef.current) onBackRef.current();
        };
        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, []);

    const handleBackClick = () => {
        window.history.back();
    };

    useEffect(() => {
        if (initialSelection && initialSelection.qr_action === 'book') {
            setActiveBranchId(initialSelection.branchId);
            setActiveBuildingId(initialSelection.buildingId);
            setActiveFloorId(initialSelection.floorId);
            setPendingScannedRoom({ id: initialSelection.roomId, floor: initialSelection.floorId });
            setSelectedDate(new Date().toISOString().split('T')[0]);
            
            setBookingSuccess("Validating secure deep link... Please wait.");
            setTimeout(() => setBookingSuccess(null), 3000);
            
            if (onClearIntent) onClearIntent();
        }
    }, [initialSelection, onClearIntent]);

    useEffect(() => {
        const fetchBranches = async () => {
            setIsLoading(prev => ({ ...prev, branches: true }));
            setFetchError(null);
            try {
                const [branchRes, empRes] = await Promise.all([
                    fetch(`${apiUrl}/api/branches`, { headers: authHeaders }),
                    fetch(`${apiUrl}/api/employees`, { headers: authHeaders }).catch(() => ({ ok: false }))
                ]);
                
                if (branchRes.ok) {
                    const data = await branchRes.json();
                    setBranches(data);

                    // Auto-select Branch for standard users
                    if (isStandardUser && !initialSelection && !hasAutoSelectedBranch && data.length > 0) {
                        const userBranch = data.find(b => String(b.branch_id) === String(user?.branch_id));
                        setActiveBranchId(userBranch ? userBranch.branch_id : data[0].branch_id);
                        setHasAutoSelectedBranch(true);
                    }
                } else {
                    setBranches([]);
                }
                
                if (empRes && empRes.ok) setEmployees(await empRes.json());
            } catch (err) {
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, branches: false }));
            }
        };
        fetchBranches();
    }, [authHeaders, apiUrl, isStandardUser, user, initialSelection, hasAutoSelectedBranch]);

    useEffect(() => {
        const fetchBuildings = async () => {
            if (!activeBranchId) { setBuildings([]); return; }
            setIsLoading(prev => ({ ...prev, buildings: true }));
            try {
                const res = await fetch(`${apiUrl}/api/buildings?orgId=${activeOrgId}`, { headers: authHeaders });
                if (res.ok) {
                    const data = await res.json();
                    const branchBuildings = data.filter(b => String(b.branch_id) === String(activeBranchId));
                    setBuildings(branchBuildings);

                    // Auto-select Building for standard users
                    if (isStandardUser && !initialSelection && !hasAutoSelectedBuilding && branchBuildings.length > 0) {
                        const userBuilding = branchBuildings.find(b => String(b.building_id) === String(user?.building_id));
                        setActiveBuildingId(userBuilding ? userBuilding.building_id : branchBuildings[0].building_id);
                        setHasAutoSelectedBuilding(true);
                    }
                }
            } catch (err) {
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, buildings: false }));
            }
        };
        fetchBuildings();
    }, [activeBranchId, activeOrgId, authHeaders, apiUrl, isStandardUser, user, initialSelection, hasAutoSelectedBuilding]);

    useEffect(() => {
        const fetchFloors = async () => {
            if (!activeBuildingId) { setFloors([]); return; }
            setIsLoading(prev => ({ ...prev, floors: true }));
            try {
                const res = await fetch(`${apiUrl}/api/floors/building/${activeBuildingId}`, { headers: authHeaders });
                if (res.ok) setFloors(await res.json());
            } catch (err) {
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, floors: false }));
            }
        };
        fetchFloors();
    }, [activeBuildingId, authHeaders, apiUrl]);

    // Real-time polling for Floor Data
    useEffect(() => {
        if (!activeFloorId) { 
            setDepartments([]); setRooms([]); setBookings([]); setLoadedFloorId(null);
            if (!pendingScannedRoom) setSelectedRoom(null); 
            return; 
        }
        
        let isMounted = true;
        
        const fetchFloorData = async (isSilent = false) => {
            if (!isSilent) setIsLoading(prev => ({ ...prev, data: true }));
            try {
                const [dRes, rRes, bkRes] = await Promise.all([
                    fetch(`${apiUrl}/api/departments?floorId=${activeFloorId}`, { headers: authHeaders }),
                    fetch(`${apiUrl}/api/rooms?floorId=${activeFloorId}`, { headers: authHeaders }),
                    fetch(`${apiUrl}/api/bookings`, { headers: authHeaders })
                ]);
                
                if (!isMounted) return;

                if (dRes.ok) setDepartments(await dRes.json());
                if (rRes.ok) {
                    setRooms(await rRes.json());
                    setLoadedFloorId(activeFloorId);
                }
                if (bkRes.ok) setBookings(await bkRes.json());
                
            } catch (err) {
                if (!isSilent) setFetchError(`Network Error: ${err.message}`);
            } finally {
                if (isMounted && !isSilent) setIsLoading(prev => ({ ...prev, data: false }));
            }
        };

        fetchFloorData(false); 
        
        const intervalId = setInterval(() => {
            fetchFloorData(true);
        }, 5000);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [activeFloorId, authHeaders, apiUrl, pendingScannedRoom]);

    // Process pending scanned room once rooms are loaded
    useEffect(() => {
        if (pendingScannedRoom && String(loadedFloorId) === String(pendingScannedRoom.floor)) {
            const room = rooms.find(r => String(r.room_id) === String(pendingScannedRoom.id));
            if (room) {
                setSelectedRoom(room);
                setActiveTab('space');
                setPendingScannedRoom(null);
                setBookingSuccess(`Room ${room.room_name} verified! You may now book it.`);
                setTimeout(() => setBookingSuccess(null), 3500);
                
                setTimeout(() => {
                    roomDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 400);
            } else {
                setFetchError("The scanned room does not exist on this floor.");
                setPendingScannedRoom(null);
            }
        }
    }, [rooms, pendingScannedRoom, loadedFloorId]);

    // HTML5 QR Code Scanner Script Loader and Initialization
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
            
            html5QrCode = new window.Html5Qrcode("qr-reader");
            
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
                                    let data;
                                    if (decodedText.startsWith('{')) {
                                        data = JSON.parse(decodedText);
                                    } else if (decodedText.includes('qr_action=book')) {
                                        const url = new URL(decodedText);
                                        data = {
                                            type: 'room',
                                            id: url.searchParams.get('roomId'),
                                            floor: url.searchParams.get('floorId'),
                                            building: url.searchParams.get('buildingId'),
                                            branch: url.searchParams.get('branchId')
                                        };
                                    }

                                    if (data && data.type === 'room' && data.id) {
                                        if (data.branch) setActiveBranchId(data.branch);
                                        if (data.building) setActiveBuildingId(data.building);
                                        if (data.floor) setActiveFloorId(data.floor);
                                        
                                        setPendingScannedRoom({ id: data.id, floor: data.floor });
                                        setSelectedDate(new Date().toISOString().split('T')[0]);
                                        setBookingSuccess("QR Validated! Room selected for instant booking.");
                                        setTimeout(() => setBookingSuccess(null), 4000);
                                    } else {
                                        setFetchError("Invalid Facility QR Code format.");
                                    }
                                } catch(e) {
                                    setFetchError("Unrecognized QR Code. Please ensure it is a valid Building Management QR.");
                                }
                            }).catch(e => console.error("Error stopping scanner:", e));
                        }
                    },
                    (error) => {}
                );
            } catch (err) {
                if (isComponentMounted) {
                    setScannerError("Camera access denied or unavailable. Please ensure permissions are granted.");
                }
            }
        };
        
        loadScanner().catch(err => {
            if (isComponentMounted) setScannerError(err.message);
        });
        
        return () => {
            isComponentMounted = false;
            if (html5QrCode) {
                try {
                    html5QrCode.stop().then(() => html5QrCode.clear()).catch(() => html5QrCode.clear());
                } catch(e) {
                    try { html5QrCode.clear(); } catch(err) {}
                }
            }
        };
        
    }, [showScannerModal]);

    // Change handlers only allow modifying higher level selections if not a standard user
    // or if we explicitly decide to let them, but standard users are auto-locked to their location.
    const handleBranchChange = (val) => { if(!isStandardUser) { setActiveBranchId(val); setActiveBuildingId(null); setActiveFloorId(null); setSelectedRoom(null); setPendingScannedRoom(null); }};
    const handleBuildingChange = (val) => { if(!isStandardUser) { setActiveBuildingId(val); setActiveFloorId(null); setSelectedRoom(null); setPendingScannedRoom(null); }};
    const handleFloorChange = (val) => { setActiveFloorId(val); setSelectedRoom(null); setPendingScannedRoom(null); };

    const filteredDepartments = departments.filter(d => 
        d.department_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Dynamic Time Slot Generation (8 AM to 6 PM)
    const availableStartTimes = useMemo(() => {
        const slots = [];
        const now = new Date();
        const isToday = selectedDate === now.toISOString().split('T')[0];
        
        for (let h = 8; h <= 17; h++) {
            for (let m of [0, 30]) {
                if (isToday) {
                    if (h < now.getHours() || (h === now.getHours() && m <= now.getMinutes())) continue;
                }
                const timeString = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                const labelString = `${h > 12 ? h - 12 : h}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
                slots.push({ value: timeString, label: labelString });
            }
        }
        return slots;
    }, [selectedDate]);

    const availableEndTimes = useMemo(() => {
        const slots = [];
        const [startH, startM] = bookingStartTime.split(':').map(Number);
        const startTotal = startH * 60 + startM;

        for (let h = 8; h <= 18; h++) {
            for (let m of [0, 30]) {
                if (h === 18 && m === 30) continue; 
                const slotTotal = h * 60 + m;
                if (slotTotal > startTotal) {
                    const timeString = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
                    const labelString = `${h > 12 ? h - 12 : h}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
                    slots.push({ value: timeString, label: labelString });
                }
            }
        }
        return slots;
    }, [bookingStartTime]);

    useEffect(() => {
        if (availableStartTimes.length > 0 && !availableStartTimes.find(t => t.value === bookingStartTime)) {
            setBookingStartTime(availableStartTimes[0].value);
        }
    }, [availableStartTimes, bookingStartTime]);

    useEffect(() => {
        if (availableEndTimes.length > 0 && !availableEndTimes.find(t => t.value === bookingEndTime)) {
            setBookingEndTime(availableEndTimes[0].value);
        }
    }, [availableEndTimes, bookingEndTime]);

    const getRoomBookings = (roomId) => bookings.filter(b => b.room_id === roomId && new Date(b.start_time).toISOString().split('T')[0] === selectedDate);
    const getDepartmentsForRoom = (room) => (room.room_type === 'office' || room.room_type === 'workspace') ? departments.filter(d => String(d.floor_id) === String(room.floor_id)) : [];

    const isRoomCurrentlyOccupied = (roomId) => {
        const roomBookings = getRoomBookings(roomId);
        const checkHour = 10.5; // Mocking visual layout logic
        return roomBookings.some(b => {
            const start = new Date(b.start_time).getUTCHours();
            const end = new Date(b.end_time).getUTCHours();
            return checkHour >= start && checkHour <= end;
        });
    };

    const handleQuickBook = async () => {
        if (!selectedRoom || availableStartTimes.length === 0) return;
        setIsBookingLoading(true); setBookingSuccess(null); setBookingActionError(null); setFetchError(null);

        const startLocal = new Date(`${selectedDate}T${bookingStartTime}:00`);
        const endLocal = new Date(`${selectedDate}T${bookingEndTime}:00`);

        try {
            const res = await fetch(`${apiUrl}/api/bookings`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    room_id: selectedRoom.room_id, 
                    employee_id: user?.id || 1, 
                    start_time: startLocal.toISOString(), 
                    end_time: endLocal.toISOString(), 
                    purpose: bookingPurpose,
                    invitees: selectedInvitees.join(', ')
                })
            });

            if (res.ok) {
                const newBooking = await res.json();
                setBookings(prev => [...prev, newBooking]);
                setSelectedInvitees([]);
                setBookingPurpose('');
                setBookingSuccess(needsApproval ? "Space requested! Pending manager approval." : "Space successfully booked instantly!");
                setTimeout(() => setBookingSuccess(null), 4000);
            } else {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to book space");
            }
        } catch (err) {
            setBookingActionError(err.message);
        } finally {
            setIsBookingLoading(false);
        }
    };

    const handleUpdateBookingStatus = async (bookingId, newStatus) => {
        if (!canManageDedicated) return;
        try {
            const res = await fetch(`${apiUrl}/api/bookings/${bookingId}/status`, {
                method: 'PATCH',
                headers: authHeaders,
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                const updatedBooking = await res.json();
                if (newStatus === 'cancelled') {
                    setBookings(prev => prev.filter(b => b.booking_id !== bookingId));
                } else {
                    setBookings(prev => prev.map(b => b.booking_id === bookingId ? updatedBooking : b));
                }
                setSelectedBooking(null);
            } else {
                const data = await res.json().catch(() => ({}));
                alert(data.error || "Failed to update booking status.");
            }
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteBooking = async (bookingId) => {
        if (!canManageDedicated) return;
        try {
            const res = await fetch(`${apiUrl}/api/bookings/${bookingId}`, {
                method: 'DELETE',
                headers: authHeaders
            });
            if (res.ok) {
                setBookings(prev => prev.filter(b => b.booking_id !== bookingId));
                setSelectedBooking(null);
            } else {
                const data = await res.json().catch(() => ({}));
                alert(data.error || "Failed to delete booking.");
            }
        } catch (err) {
            alert(err.message);
        }
    };

    const handleAddInvitee = () => {
        if (!inviteeInput.trim()) return;
        if (!selectedInvitees.includes(inviteeInput.trim())) {
            setSelectedInvitees([...selectedInvitees, inviteeInput.trim()]);
        }
        setInviteeInput('');
    };

    const getBookingStyle = (start, end) => {
        const startDate = new Date(start); const endDate = new Date(end);
        const startHour = startDate.getHours() + (startDate.getMinutes() / 60);
        const endHour = endDate.getHours() + (endDate.getMinutes() / 60);
        
        const timelineStart = 8; const timelineEnd = 18; const duration = timelineEnd - timelineStart;
        const clampedStart = Math.max(timelineStart, Math.min(startHour, timelineEnd));
        const clampedEnd = Math.max(timelineStart, Math.min(endHour, timelineEnd));

        const leftPct = ((clampedStart - timelineStart) / duration) * 100;
        const widthPct = ((clampedEnd - clampedStart) / duration) * 100;

        return { left: `${leftPct}%`, width: `${widthPct}%`, display: widthPct > 0 ? 'block' : 'none' };
    };

    const currentQrUrl = useMemo(() => {
        if (!selectedRoom) return '';
        const baseUrl = window.location.origin + window.location.pathname; 
        const qs = `?qr_action=book&roomId=${selectedRoom.room_id}&floorId=${activeFloorId}&buildingId=${activeBuildingId}&branchId=${activeBranchId}`;
        const targetUrl = encodeURIComponent(`${baseUrl}${qs}`);
        return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${targetUrl}`;
    }, [selectedRoom, activeFloorId, activeBuildingId, activeBranchId]);

    const handleDownloadQR = async () => {
        if (!currentQrUrl) return;
        try {
            const response = await fetch(currentQrUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `${selectedRoom.room_name.replace(/\s+/g, '_')}_QR.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            setFetchError("Failed to download QR code. You can right-click and save the image directly.");
        }
    };

    const handlePrintQR = () => {
         if (!currentQrUrl) return;
        const printWin = window.open('', '_blank');
         printWin.document.write(`
             <html>
                 <head><title>Print QR - ${selectedRoom.room_name}</title></head>
                 <body style="display:flex; flex-direction:column; justify-content:center; align-items:center; height:100vh; margin:0; font-family:sans-serif;">
                     <h1 style="margin-bottom: 5px;">${selectedRoom.room_name}</h1>
                     <h3 style="margin-top: 0; color: #555;">Room Code: ${selectedRoom.room_code}</h3>
                     <img src="${currentQrUrl}" style="width:350px; height:350px; margin: 20px 0;" />
                     <p style="font-size: 1.2rem; max-width: 400px; text-align: center;">Scan this QR code natively using your smartphone camera to instantly open the booking page!</p>
                 </body>
             </html>
         `);
         printWin.document.close();
         printWin.focus();
         setTimeout(() => { printWin.print(); printWin.close(); }, 500);
    };

    const currentStep = !activeBranchId ? 1 : !activeBuildingId ? 2 : !activeFloorId ? 3 : 4;

    return (
        <div className={`min-h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8 transition-colors duration-500 font-sans selection:bg-indigo-500/30 overflow-x-hidden relative ${
            isDark ? 'bg-[#030712] text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}>
            {/* Cinematic Background Elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={`absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[100px] sm:blur-[150px] transition-colors duration-1000 ${isDark ? 'bg-indigo-900/20' : 'bg-indigo-300/30'}`} />
                <div className={`absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[100px] sm:blur-[150px] transition-colors duration-1000 ${isDark ? 'bg-blue-900/10' : 'bg-blue-200/40'}`} />
                <div className={`absolute top-[30%] left-[50%] w-[40%] h-[40%] rounded-full blur-[80px] sm:blur-[120px] transition-colors duration-1000 ${isDark ? 'bg-emerald-900/10' : 'bg-emerald-200/30'}`} />
                <div className={`absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMTUwLCAxNTAsIDE1MCwgMC4xKSIvPjwvc3ZnPg==')] opacity-[0.2] dark:opacity-[0.1]`} />
            </div>

            <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-10 relative z-10 flex flex-col h-full">
                
                {/* Header & Progressive Navigation */}
                <div className="mb-6 sm:mb-10">
                    <div className="mb-6 sm:mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div>
                            <button onClick={handleBackClick} className={`text-sm flex items-center mb-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                                <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                            </button>
                            <h1 className={`text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-2 sm:mb-3 flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                {isStandardUser ? (
                                    <>
                                        <CalendarIcon className="w-6 h-6 sm:w-10 sm:h-10 lg:w-12 lg:h-12 mr-3 sm:mr-4 text-indigo-500 shrink-0" /> 
                                        Room Booking
                                    </>
                                ) : (
                                    <>
                                        <Activity className="w-6 h-6 sm:w-10 sm:h-10 lg:w-12 lg:h-12 mr-3 sm:mr-4 text-indigo-500 shrink-0" /> 
                                        Operations Center
                                    </>
                                )}
                            </h1>
                            <p className={`text-xs sm:text-base max-w-2xl ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {isStandardUser 
                                    ? "Select a floor to view available spaces, check schedules, and instantly book a room for your meetings." 
                                    : "Navigate through your organizational hierarchy to monitor telemetry and manage spatial allocation in real-time."
                                }
                            </p>
                        </div>
                    </div>

                    {/* Alerts */}
                    <AnimatePresence>
                        {fetchError && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                                className="mb-4 sm:mb-6 p-3 sm:p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400"
                            >
                                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5" />
                                <div className="text-xs sm:text-sm font-medium">{fetchError}</div>
                            </motion.div>
                        )}
                        {bookingSuccess && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                className="mb-4 sm:mb-6 p-3 sm:p-4 rounded-2xl flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                            >
                                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5" />
                                <div className="text-xs sm:text-sm font-medium">{bookingSuccess}</div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Progressive Breadcrumb Selectors */}
                    <motion.div layout className="flex flex-col lg:flex-row gap-3 lg:gap-2 items-start lg:items-center bg-transparent">
                        <SelectorNode 
                            icon={MapPin} step={1} label="Region / Branch" 
                            options={branches.map(b => ({ id: b.branch_id, label: b.branch_name }))}
                            value={activeBranchId} onChange={handleBranchChange}
                            isDark={isDark} isLoading={isLoading.branches}
                            disabled={isStandardUser}
                        />
                        
                        <AnimatePresence>
                            {activeBranchId && (
                                <>
                                    <Connector isDark={isDark} key="c1" />
                                    <SelectorNode 
                                        key="step2" icon={Building2} step={2} label="Facility" 
                                        options={buildings.map(b => ({ id: b.building_id, label: b.building_name }))}
                                        value={activeBuildingId} onChange={handleBuildingChange}
                                        isDark={isDark} isLoading={isLoading.buildings}
                                        disabled={isStandardUser}
                                    />
                                </>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {activeBuildingId && (
                                <>
                                    <Connector isDark={isDark} key="c2" />
                                    <SelectorNode 
                                        key="step3" icon={Layers} step={3} label="Floor Level" 
                                        options={floors.map(f => ({ id: f.id, label: f.name || `Floor ${f.floor_number}` }))}
                                        value={activeFloorId} onChange={handleFloorChange}
                                        isDark={isDark} isLoading={isLoading.floors}
                                        disabled={false} 
                                    />
                                </>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>

                <div className="flex-grow mt-4 sm:mt-6">
                    <AnimatePresence mode="wait">
                        {currentStep < 4 ? (
                            <DynamicPrompt key={`prompt-${currentStep}`} step={currentStep} isDark={isDark} isStandardUser={isStandardUser} />
                        ) : isLoading.data && departments.length === 0 ? (
                            <motion.div 
                                key="loading"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-20 sm:py-32"
                            >
                                <div className="relative">
                                    <div className="absolute inset-0 blur-xl bg-indigo-500/30 rounded-full animate-pulse" />
                                    <Loader2 className="relative w-10 h-10 sm:w-12 sm:h-12 animate-spin text-indigo-500 mb-4 sm:mb-6" />
                                </div>
                                <p className={`text-xs sm:text-sm tracking-[0.2em] uppercase font-black ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                                    Connecting to Live Data Stream...
                                </p>
                            </motion.div>
                        ) : (
                            <motion.div key="data" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
                                
                                {/* Tabs */}
                                <div className={`flex flex-col sm:flex-row items-center p-1.5 rounded-2xl sm:rounded-[1.25rem] w-full sm:w-fit mb-6 sm:mb-8 shadow-sm gap-1 sm:gap-0 ${isDark ? 'bg-slate-900/60 border border-slate-800' : 'bg-slate-200/50 border border-slate-300'}`}>
                                    <button 
                                        onClick={() => setActiveTab('space')} 
                                        className={`w-full sm:w-auto flex-1 sm:flex-none flex items-center justify-center px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                                            activeTab === 'space' 
                                                ? (isDark ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-blue-700 shadow-md')
                                                : (isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-300/50')
                                        }`}
                                    >
                                        <CalendarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2" /> Space & Bookings
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('departments')} 
                                        className={`w-full sm:w-auto flex-1 sm:flex-none flex items-center justify-center px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                                            activeTab === 'departments' 
                                                ? (isDark ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-indigo-700 shadow-md')
                                                : (isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-300/50')
                                        }`}
                                    >
                                        <DoorOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2" /> Active Departments
                                    </button>
                                </div>

                                {activeTab === 'space' ? (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pb-20">
                                        
                                        {/* Filters */}
                                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-6 sm:mb-8">
                                            <div className="flex items-center gap-3">
                                                <div>
                                                    <h2 className={`text-xl sm:text-2xl font-black mb-1 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                        Space Management <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span></span>
                                                    </h2>
                                                    <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                        Manage real-time availability for <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                        {floors.find(f => String(f.id) === String(activeFloorId))?.name || `Floor ${activeFloorId}`}</span>.
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="w-full md:w-auto flex gap-3">
                                                <input 
                                                    type="date" 
                                                    value={selectedDate}
                                                    min={new Date().toISOString().split('T')[0]}
                                                    onChange={(e) => setSelectedDate(e.target.value)}
                                                    className={`w-full sm:w-auto px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 border shadow-sm ${
                                                        isDark ? 'bg-slate-900/80 border-slate-700 text-white [color-scheme:dark]' : 'bg-white border-slate-200 text-slate-900'
                                                    }`}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                                            {/* Timeline Overview */}
                                            <div className={`xl:col-span-3 rounded-[1.5rem] sm:rounded-[2rem] border overflow-hidden flex flex-col shadow-xl backdrop-blur-md ${isDark ? 'bg-slate-900/30 border-white/10' : 'bg-white border-slate-200'}`}>
                                                <div className={`p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                                                    <h3 className={`text-base sm:text-lg font-bold flex items-center ${isDark ? 'text-white' : 'text-slate-800'}`}>
                                                        <Layers className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-indigo-500" /> Live Schedule
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-[10px] sm:text-xs font-semibold">
                                                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded bg-emerald-500" /> Avail</div>
                                                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded bg-blue-500" /> Occupied</div>
                                                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded bg-red-500" /> Maint.</div>
                                                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded bg-indigo-500" /> Dedicated</div>
                                                        {!canManageDedicated && <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded bg-slate-500" /> Restricted</div>}
                                                    </div>
                                                </div>

                                                <div className="flex-1 overflow-x-auto">
                                                    <div className="min-w-[700px] sm:min-w-[800px]">
                                                        {/* Timeline Headers */}
                                                        <div className={`flex border-b pl-48 sm:pl-64 ${isDark ? 'border-white/5 bg-slate-900/50' : 'border-slate-100 bg-slate-50'}`}>
                                                            {[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(h => (
                                                                <div key={h} className={`flex-1 py-2 sm:py-3 text-[8px] sm:text-[9px] md:text-[10px] font-bold text-center border-l whitespace-nowrap ${isDark ? 'border-white/5 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                                                                    {h > 12 ? h - 12 : h} {h >= 12 ? 'PM' : 'AM'}
                                                                </div>
                                                            ))}
                                                        </div>

                                                        {/* Room Iteration */}
                                                        {rooms.length === 0 ? (
                                                            <div className="p-12 text-center text-slate-500 font-medium flex flex-col items-center">
                                                                <Layers className="w-8 h-8 sm:w-10 sm:h-10 mb-3 opacity-30" />
                                                                No spaces configured for this specific floor.
                                                            </div>
                                                        ) : (
                                                            rooms.map((room) => {
                                                                // Status Evaluation Logic
                                                                const isOffice = room.room_type === 'office' || room.room_type === 'workspace';
                                                                const isDedicatedRestricted = isOffice && !canManageDedicated;
                                                                const isUnderMaintenance = room.status === 'under_maintenance';
                                                                const roomBookings = getRoomBookings(room.room_id);
                                                                const isOccupied = isRoomCurrentlyOccupied(room.room_id);
                                                                const occupants = getDepartmentsForRoom(room);
                                                                const isSelected = selectedRoom?.room_id === room.room_id;

                                                                let statusColor = 'emerald-500';
                                                                
                                                                if (isUnderMaintenance) {
                                                                    statusColor = 'red-500';
                                                                } else if (isDedicatedRestricted) {
                                                                    statusColor = 'slate-500';
                                                                } else if (isOffice) {
                                                                    statusColor = 'indigo-500';
                                                                } else if (isOccupied) {
                                                                    statusColor = 'blue-500';
                                                                }

                                                                return (
                                                                    <div 
                                                                        key={room.room_id} 
                                                                        onClick={() => setSelectedRoom(room)}
                                                                        className={`flex border-b relative group cursor-pointer transition-colors ${
                                                                            isDark ? 'border-white/5 hover:bg-slate-800/50' : 'border-slate-100 hover:bg-slate-50'
                                                                        } ${isSelected ? (isDark ? 'bg-blue-500/10' : 'bg-blue-50') : ''}`}
                                                                    >
                                                                        {/* Room Meta Info */}
                                                                        <div className={`w-48 sm:w-64 p-3 sm:p-4 flex flex-col justify-center border-r z-10 shrink-0 ${isDark ? 'border-white/5 bg-slate-900/80' : 'border-slate-100 bg-white'}`}>
                                                                            <div className="flex items-start justify-between">
                                                                                <div className="flex items-center">
                                                                                    <div className={`w-2 h-2 rounded-full mr-2 shrink-0 bg-${statusColor} shadow-[0_0_8px_currentColor] opacity-80`} />
                                                                                    <h4 className={`text-xs sm:text-sm font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'} ${isDedicatedRestricted ? 'opacity-50' : ''}`}>
                                                                                        {room.room_name}
                                                                                    </h4>
                                                                                </div>
                                                                                {isDedicatedRestricted && <Lock className="w-3 h-3 text-slate-500 shrink-0 ml-1" />}
                                                                            </div>
                                                                            <p className={`text-[9px] sm:text-[11px] mt-1 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                                                Cap: {room.capacity} • {room.room_code}
                                                                            </p>
                                                                            
                                                                            {isOffice && occupants.length > 0 && (
                                                                                <div className={`mt-2 flex flex-wrap gap-1 ${isDedicatedRestricted ? 'opacity-50' : ''}`}>
                                                                                    {occupants.slice(0, 2).map(d => (
                                                                                        <span key={d.department_id} className={`text-[8px] sm:text-[9px] px-1.5 py-0.5 rounded font-bold uppercase truncate max-w-[80px] sm:max-w-[120px] ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                                                                            {d.department_code || d.department_name}
                                                                                        </span>
                                                                                    ))}
                                                                                    {occupants.length > 2 && <span className="text-[9px] sm:text-[10px] text-slate-400">+{occupants.length - 2}</span>}
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        {/* Timeline View */}
                                                                        <div className="flex-1 relative min-h-[64px] sm:min-h-[72px]">
                                                                            <div className="absolute inset-0 flex pointer-events-none">
                                                                                {[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(h => (
                                                                                    <div key={h} className={`flex-1 border-l ${isDark ? 'border-white/5' : 'border-slate-100'}`} />
                                                                                ))}
                                                                            </div>

                                                                            {isUnderMaintenance ? (
                                                                                 <div className="absolute inset-y-2 inset-x-2 rounded-lg flex items-center justify-center border border-red-500/30 overflow-hidden">
                                                                                     <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,#ef4444_10px,#ef4444_20px)]" />
                                                                                     <span className="relative text-[10px] sm:text-xs font-bold uppercase tracking-widest text-red-500">Under Maintenance</span>
                                                                                 </div>
                                                                            ) : isOffice ? (
                                                                                <div className={`absolute inset-y-2 inset-x-2 rounded-lg flex items-center justify-center border border-dashed ${isDedicatedRestricted ? 'border-slate-600 bg-slate-500/5 text-slate-500' : (isDark ? 'border-indigo-700 bg-indigo-500/10 text-indigo-400' : 'border-indigo-300 bg-indigo-50/50 text-indigo-600')}`}>
                                                                                    {isDedicatedRestricted && <Lock className="w-3.5 h-3.5 mr-1.5" />}
                                                                                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                                                                                        {isDedicatedRestricted ? 'Dedicated - Unavailable' : 'Dedicated Space - Admin Access'}
                                                                                    </span>
                                                                                </div>
                                                                            ) : (
                                                                                roomBookings.map(b => {
                                                                                    const cleanP = b.purpose ? b.purpose.split(' | Invitees: ')[0] : 'Booked';
                                                                                    return (
                                                                                        <div 
                                                                                            key={b.booking_id} 
                                                                                            onClick={(e) => { e.stopPropagation(); setSelectedBooking(b); }}
                                                                                            style={getBookingStyle(b.start_time, b.end_time)} 
                                                                                            className={`absolute top-2.5 bottom-2.5 sm:top-3 sm:bottom-3 rounded-md px-2 sm:px-3 py-1 sm:py-1.5 overflow-hidden flex flex-col justify-center shadow-sm cursor-pointer hover:opacity-90 transition-transform active:scale-95 z-20 ${
                                                                                                b.status === 'completed' 
                                                                                                    ? (isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-300 text-slate-700')
                                                                                                    : b.status === 'pending'
                                                                                                        ? 'bg-amber-500 text-white'
                                                                                                        : 'bg-blue-600 text-white' 
                                                                                            }`}
                                                                                        >
                                                                                            <span title={cleanP} className="text-[9px] sm:text-[11px] font-bold leading-tight break-words line-clamp-2 overflow-hidden">{cleanP}</span>
                                                                                        </div>
                                                                                    );
                                                                                })
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Sidebar / Details Panel */}
                                            <div className="flex flex-col gap-6" ref={roomDetailsRef}>
                                                <AnimatePresence mode="wait">
                                                    {selectedRoom ? (
                                                        <motion.div
                                                            key="selected-room"
                                                            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                                            className={`p-5 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] border shadow-xl backdrop-blur-md ${isDark ? 'bg-slate-900/50 border-white/10' : 'bg-white border-slate-200'}`}
                                                        >
                                                            {(() => {
                                                                const isOffice = selectedRoom.room_type === 'office' || selectedRoom.room_type === 'workspace';
                                                                const isRestricted = isOffice && !canManageDedicated;
                                                                const isMaint = selectedRoom.status === 'under_maintenance';
                                                                const isOccupied = isRoomCurrentlyOccupied(selectedRoom.room_id);
                                                                
                                                                let badgeConfig = { label: 'Available Now', color: 'emerald', dot: 'bg-emerald-500' };
                                                                if (isMaint) badgeConfig = { label: 'Maintenance', color: 'red', dot: 'bg-red-500' };
                                                                else if (isRestricted) badgeConfig = { label: 'Restricted', color: 'slate', dot: 'bg-slate-500' };
                                                                else if (isOffice) badgeConfig = { label: 'Dedicated', color: 'indigo', dot: 'bg-indigo-500' };
                                                                else if (isOccupied) badgeConfig = { label: 'Occupied', color: 'blue', dot: 'bg-blue-500' };

                                                                return (
                                                                    <>
                                                                        <div className="flex justify-between items-start mb-3 sm:mb-4">
                                                                            <span className={`px-2 sm:px-2.5 py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase flex items-center border ${
                                                                                isDark ? `bg-${badgeConfig.color}-500/10 border-${badgeConfig.color}-500/30 text-${badgeConfig.color}-400` 
                                                                                       : `bg-${badgeConfig.color}-50 border-${badgeConfig.color}-200 text-${badgeConfig.color}-700`
                                                                            }`}>
                                                                                <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badgeConfig.dot}`} />
                                                                                {badgeConfig.label}
                                                                            </span>
                                                                        </div>
                                                                        
                                                                        <h3 className={`text-lg sm:text-xl font-black mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedRoom.room_name}</h3>
                                                                        <p className={`text-xs sm:text-sm mb-5 sm:mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                                            Floor {selectedRoom.floor_number || activeFloorId} • {buildings.find(b => String(b.building_id) === String(activeBuildingId))?.building_name}
                                                                        </p>

                                                                        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-5 sm:mb-6">
                                                                            <div className={`p-2.5 sm:p-3 rounded-xl border ${isDark ? 'bg-slate-800/50 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                                                                                <div className={`text-[9px] sm:text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Capacity</div>
                                                                                <div className={`text-sm sm:text-base font-bold flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                                                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" /> {selectedRoom.capacity}
                                                                                </div>
                                                                            </div>
                                                                            <div className={`p-2.5 sm:p-3 rounded-xl border ${isDark ? 'bg-slate-800/50 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                                                                                <div className={`text-[9px] sm:text-[10px] font-bold uppercase mb-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Temp</div>
                                                                                <div className={`text-sm sm:text-base font-bold flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                                                    <Thermometer className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" /> 21°C
                                                                                </div>
                                                                            </div>
                                                                        </div>

                                                                        <div className="mb-5 sm:mb-6">
                                                                            <div className={`text-[10px] sm:text-xs font-bold mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Amenities</div>
                                                                            <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                                                                                <span className={`px-2 py-1 rounded text-[9px] sm:text-[11px] font-semibold flex items-center border ${isDark ? 'bg-slate-800 border-white/5 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                                                                    <Monitor className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-1" /> Display
                                                                                </span>
                                                                                <span className={`px-2 py-1 rounded text-[9px] sm:text-[11px] font-semibold flex items-center border ${isDark ? 'bg-slate-800 border-white/5 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                                                                    <Wifi className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-1" /> Wi-Fi
                                                                                </span>
                                                                            </div>
                                                                        </div>

                                                                        {/* QR Code Generator (Higher Authorities Only) */}
                                                                        {canManageDedicated && (
                                                                            <button 
                                                                                onClick={() => setShowQRModal(true)}
                                                                                className={`w-full mb-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm border-2 transition-all flex items-center justify-center ${
                                                                                    isDark ? 'border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/10' : 'border-indigo-200 text-indigo-600 hover:bg-indigo-50'
                                                                                }`}
                                                                            >
                                                                                <QrCode className="w-4 h-4 mr-2" /> Generate Room QR
                                                                            </button>
                                                                        )}

                                                                        <div className="grid grid-cols-2 gap-3 mb-4">
                                                                            <div>
                                                                                <label className={`text-[10px] sm:text-xs font-bold mb-1.5 block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Start Time</label>
                                                                                <select value={bookingStartTime} onChange={(e) => setBookingStartTime(e.target.value)} disabled={isRestricted || isMaint || availableStartTimes.length === 0} className={`w-full px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRestricted || isMaint ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed') : (isDark ? 'bg-slate-900/50 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900')}`}>
                                                                                    {availableStartTimes.length === 0 ? <option disabled>Past Hours</option> : availableStartTimes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                                                </select>
                                                                            </div>
                                                                            <div>
                                                                                <label className={`text-[10px] sm:text-xs font-bold mb-1.5 block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>End Time</label>
                                                                                <select value={bookingEndTime} onChange={(e) => setBookingEndTime(e.target.value)} disabled={isRestricted || isMaint || availableEndTimes.length === 0} className={`w-full px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRestricted || isMaint ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed') : (isDark ? 'bg-slate-900/50 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900')}`}>
                                                                                    {availableEndTimes.length === 0 ? <option disabled>Past Hours</option> : availableEndTimes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                                                                </select>
                                                                            </div>
                                                                        </div>

                                                                        <div className="mb-4">
                                                                            <label className={`text-[10px] sm:text-xs font-bold mb-1.5 block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Meeting Purpose</label>
                                                                            <input 
                                                                                type="text" 
                                                                                value={bookingPurpose}
                                                                                onChange={(e) => setBookingPurpose(e.target.value)}
                                                                                placeholder="e.g. Project Sync"
                                                                                disabled={isRestricted || isMaint}
                                                                                className={`w-full px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                                                                    isRestricted || isMaint 
                                                                                        ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed')
                                                                                        : (isDark ? 'bg-slate-900/50 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900')
                                                                                }`}
                                                                            />
                                                                        </div>

                                                                        <div className="mb-5 relative">
                                                                            <label className={`text-[10px] sm:text-xs font-bold mb-1.5 block flex justify-between ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                                                <span>Invitees / Visitors (Optional)</span>
                                                                                <span>{selectedInvitees.length} Added</span>
                                                                            </label>
                                                                            
                                                                            <div className={`flex flex-wrap gap-1.5 mb-2 ${selectedInvitees.length > 0 ? 'block' : 'hidden'}`}>
                                                                                {selectedInvitees.map(inv => (
                                                                                    <span key={inv} className={`px-2 py-1 rounded-md text-[10px] flex items-center font-medium ${isDark ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'}`}>
                                                                                        {inv} <button onClick={() => setSelectedInvitees(selectedInvitees.filter(i => i !== inv))} className="ml-1 hover:text-red-500"><X className="w-3 h-3"/></button>
                                                                                    </span>
                                                                                ))}
                                                                            </div>

                                                                            <div className="flex gap-2 relative">
                                                                                <input 
                                                                                    type="text" 
                                                                                    list="employee-suggestions"
                                                                                    value={inviteeInput}
                                                                                    onChange={(e) => setInviteeInput(e.target.value)}
                                                                                    onKeyDown={(e) => e.key === 'Enter' && handleAddInvitee()}
                                                                                    placeholder="Search company list or enter visitor name..."
                                                                                    disabled={isRestricted || isMaint}
                                                                                    className={`w-full px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                                                                        isRestricted || isMaint 
                                                                                            ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed')
                                                                                            : (isDark ? 'bg-slate-900/50 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900')
                                                                                    }`}
                                                                                />
                                                                                <button onClick={handleAddInvitee} disabled={!inviteeInput.trim() || isRestricted || isMaint} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-white disabled:opacity-50' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 disabled:opacity-50'}`}>Add</button>
                                                                                <datalist id="employee-suggestions">
                                                                                    {employees.map(e => <option key={e.employee_id || e.id} value={`${e.first_name || ''} ${e.last_name || ''}`.trim() || e.name} />)}
                                                                                </datalist>
                                                                            </div>
                                                                        </div>

                                                                        {bookingActionError && (
                                                                            <div className="mb-4 p-3 rounded-xl flex items-start gap-3 bg-red-500/10 border border-red-500/20 text-red-500">
                                                                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                                                                <div className="text-xs font-medium">{bookingActionError}</div>
                                                                            </div>
                                                                        )}
                                                                        {bookingSuccess && (
                                                                            <div className="mb-4 p-3 rounded-xl flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                                                                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                                                                <div className="text-xs font-medium">{bookingSuccess}</div>
                                                                            </div>
                                                                        )}

                                                                        <button 
                                                                            onClick={handleQuickBook}
                                                                            disabled={isBookingLoading || isRestricted || isMaint || availableStartTimes.length === 0}
                                                                            className={`w-full py-3 sm:py-3.5 rounded-xl font-bold text-xs sm:text-sm border-2 transition-all flex items-center justify-center ${
                                                                                (isRestricted || isMaint || availableStartTimes.length === 0)
                                                                                    ? 'border-slate-300 text-slate-400 cursor-not-allowed bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                                                                                    : (isDark 
                                                                                        ? (needsApproval ? 'border-indigo-500 text-indigo-400 hover:bg-indigo-500/10' : 'border-blue-500 text-blue-400 hover:bg-blue-500/10')
                                                                                        : (needsApproval ? 'border-indigo-600 text-indigo-700 hover:bg-indigo-50' : 'border-blue-600 text-blue-700 hover:bg-blue-50'))
                                                                            }`}
                                                                        >
                                                                            {isBookingLoading ? <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" /> : 
                                                                                isRestricted ? 'Restricted Access' :
                                                                                isMaint ? 'Under Maintenance' :
                                                                                availableStartTimes.length === 0 ? 'Past Operating Hours' :
                                                                                (needsApproval ? 'Request Space (Requires Approval)' : 'Instant Book (Auto-Confirm)')
                                                                            }
                                                                        </button>
                                                                    </>
                                                                );
                                                            })()}
                                                        </motion.div>
                                                    ) : (
                                                        <motion.div 
                                                            key="my-upcoming"
                                                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                                            className={`p-6 rounded-[1.5rem] sm:rounded-[2rem] border shadow-xl backdrop-blur-md flex flex-col justify-center items-center h-full min-h-[250px] sm:min-h-[300px] text-center ${isDark ? 'bg-slate-900/50 border-white/10' : 'bg-white border-slate-200'}`}
                                                        >
                                                            <CalendarIcon className={`w-10 h-10 sm:w-12 sm:h-12 mb-4 opacity-50 ${isDark ? 'text-blue-400' : 'text-blue-500'}`} />
                                                            <h3 className={`text-base sm:text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Select a Space</h3>
                                                            <p className={`text-xs sm:text-sm max-w-[200px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                                Click on any available room in the timeline to view details and book.
                                                            </p>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pb-20">
                                        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8 p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] border backdrop-blur-md shadow-xl ${
                                            isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white/60 border-slate-200'
                                        }`}>
                                            <div>
                                                <h2 className={`text-xl sm:text-2xl font-black mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                    Active Departments
                                                </h2>
                                                <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    Viewing live assignments for <span className={isDark ? 'text-white' : 'text-slate-900'}>
                                                        {floors.find(f => String(f.id) === String(activeFloorId))?.name || `Floor ${activeFloorId}`}
                                                    </span>
                                                </p>
                                            </div>
                                            
                                            <div className="relative w-full lg:w-80 group">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                    <Search className={`h-4 w-4 sm:h-5 sm:w-5 transition-colors ${isDark ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-400 group-focus-within:text-indigo-500'}`} />
                                                </div>
                                                <input
                                                    type="text"
                                                    placeholder="Search..."
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    className={`w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-sm
                                                        ${isDark 
                                                            ? 'bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:border-indigo-500 hover:border-white/20' 
                                                            : 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500 hover:border-slate-300'
                                                        }`}
                                                />
                                            </div>
                                        </div>

                                        {filteredDepartments.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 md:gap-6">
                                                <AnimatePresence mode="popLayout">
                                                    {filteredDepartments.map((dept, idx) => (
                                                        <DepartmentCard key={dept.department_id || idx} department={dept} index={idx} isDark={isDark} />
                                                    ))}
                                                </AnimatePresence>
                                            </div>
                                        ) : (
                                            <motion.div 
                                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                                className={`flex flex-col items-center justify-center py-20 sm:py-32 border-2 border-dashed rounded-[2rem] sm:rounded-[2.5rem] transition-colors ${
                                                    isDark ? 'border-white/10 bg-white/[0.01]' : 'border-slate-300 bg-slate-50/50'
                                                }`}
                                            >
                                                <Server className={`w-12 h-12 sm:w-16 sm:h-16 mb-4 sm:mb-5 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
                                                <h3 className={`text-lg sm:text-xl font-black mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                                    No Deployments Found
                                                </h3>
                                            </motion.div>
                                        )}
                                    </motion.div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
            
            {/* Floating Action Button for Scanning */}
            <button
                onClick={() => setShowScannerModal(true)}
                className={`fixed bottom-6 right-6 z-40 p-4 rounded-full shadow-[0_8px_30px_rgb(79,70,229,0.4)] hover:scale-105 transition-transform flex items-center justify-center group ${
                    isDark ? 'bg-indigo-500 text-white' : 'bg-indigo-600 text-white'
                }`}
            >
                <ScanLine className="w-6 h-6" />
                <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-[150px] transition-all duration-300 ease-in-out font-bold pl-0 group-hover:pl-3 text-sm">
                    Scan QR to Book
                </span>
            </button>

            {/* QR Generator Modal */}
            <AnimatePresence>
                {showQRModal && selectedRoom && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className={`w-full max-w-sm rounded-[2rem] p-6 shadow-2xl relative ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}
                        >
                            <button onClick={() => setShowQRModal(false)} className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                                <X className="w-5 h-5" />
                            </button>
                            <h3 className={`text-xl font-black mb-4 text-center ${isDark ? 'text-white' : 'text-slate-900'}`}>Room Access QR</h3>
                            <p className={`text-xs text-center mb-6 px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This QR code contains location data for <span className="font-bold">{selectedRoom.room_name}</span>.</p>
                            
                            <div className="bg-white p-4 rounded-2xl flex justify-center mb-6 mx-auto shadow-inner border border-slate-200" style={{ width: 'fit-content' }}>
                                 <img
                                     src={currentQrUrl}
                                     alt="Room QR"
                                     className="w-48 h-48 rounded-lg"
                                 />
                            </div>
                            
                            <div className="flex gap-3">
                                <button onClick={handleDownloadQR} className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center text-sm transition-colors ${isDark ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                                    <Download className="w-4 h-4 mr-2" /> Download
                                </button>
                                <button onClick={handlePrintQR} className={`flex-1 py-3 border-2 rounded-xl font-bold flex items-center justify-center text-sm transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}>
                                    <Printer className="w-4 h-4 mr-2" /> Print
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Event Info / Action Modal */}
            <AnimatePresence>
                {selectedBooking && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    >
                        {(() => {
                            const purposeText = selectedBooking.purpose || '';
                            const inviteesMatch = purposeText.includes(' | Invitees: ') ? purposeText.split(' | Invitees: ')[1] : null;
                            const cleanPurpose = purposeText.split(' | Invitees: ')[0];

                            return (
                                <motion.div 
                                    initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                                    className={`w-full max-w-sm rounded-[2rem] p-6 shadow-2xl relative ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}
                                >
                                    <button onClick={() => setSelectedBooking(null)} className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                                        <X className="w-5 h-5" />
                                    </button>
                                    <div className={`p-3 rounded-full mb-3 inline-block ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                                        <Info className="w-6 h-6" />
                                    </div>
                                    <h3 className={`text-xl font-black mb-1 break-words ${isDark ? 'text-white' : 'text-slate-900'}`}>{cleanPurpose}</h3>
                                    <p className={`text-xs mb-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                        {new Date(selectedBooking.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(selectedBooking.end_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </p>

                                    {selectedBooking.status === 'pending' && (
                                        <div className={`p-3 rounded-xl mb-4 border ${isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
                                            <div className="flex items-center gap-2 mb-1">
                                                <Clock className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                                                <span className={`text-sm font-bold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                                                    Access Request Pending
                                                </span>
                                            </div>
                                            <p className={`text-xs ${isDark ? 'text-amber-500/80' : 'text-amber-600/80'}`}>Awaiting manager approval to confirm this booking.</p>
                                        </div>
                                    )}

                                    <div className={`p-4 rounded-xl mb-6 ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                                        <div className="flex items-center gap-2 mb-3">
                                            <Users className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                            <span className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                                Organizer ID: {selectedBooking.employee_id}
                                            </span>
                                        </div>
                                        {inviteesMatch && (
                                            <div className="flex items-start gap-2">
                                                <UserPlus className={`w-4 h-4 mt-0.5 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                                <div className={`text-sm flex flex-col ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                                    <span className="font-semibold text-xs opacity-70 uppercase tracking-wider mb-1">Invitees & Visitors</span>
                                                    {inviteesMatch.split(',').map((inv, idx) => (
                                                        <span key={idx} className="block truncate max-w-[200px]">• {inv.trim()}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {canManageDedicated && (
                                        selectedBooking.status === 'pending' ? (
                                            <div className="flex gap-3">
                                                <button 
                                                    onClick={() => handleUpdateBookingStatus(selectedBooking.booking_id, 'confirmed')} 
                                                    className="flex-1 py-3 rounded-xl font-bold flex items-center justify-center text-sm transition-colors bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                                                >
                                                    <CheckCircle2 className="w-4 h-4 mr-2" /> Approve
                                                </button>
                                                <button 
                                                    onClick={() => handleUpdateBookingStatus(selectedBooking.booking_id, 'cancelled')} 
                                                    className="flex-1 py-3 rounded-xl font-bold flex items-center justify-center text-sm transition-colors bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30"
                                                >
                                                    <X className="w-4 h-4 mr-2" /> Decline
                                                </button>
                                            </div>
                                        ) : (
                                            <button 
                                                onClick={() => handleDeleteBooking(selectedBooking.booking_id)} 
                                                className="w-full py-3 rounded-xl font-bold flex items-center justify-center text-sm transition-colors bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30"
                                            >
                                                <Trash2 className="w-4 h-4 mr-2" /> Remove Booking
                                            </button>
                                        )
                                    )}
                                </motion.div>
                            );
                        })()}
                    </motion.div>
                )}
            </AnimatePresence>

            <style dangerouslySetInnerHTML={{__html: `
                @keyframes shimmer {
                    100% { transform: translateX(100%); }
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                /* html5-qrcode library UI overrides */
                #qr-reader {
                    border: none !important;
                }
                #qr-reader video {
                    object-fit: cover;
                    border-radius: 1rem;
                    width: 100% !important;
                    height: 100% !important;
                }
            `}} />
        </div>
    );
}