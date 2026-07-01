import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    MapPin, Building2, Layers, Users, Thermometer, 
    Wind, ShieldAlert, CheckCircle2, Activity,
    ChevronDown, Search, Server, Network, Loader2,
    Briefcase, Code, Calculator, Wrench, Headset, Home, DoorOpen,
    ArrowRight, AlertCircle
} from 'lucide-react';

// --- Icon Mapping based on Department Names ---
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

// --- Progressive Selector Component ---
const SelectorNode = ({ icon: Icon, step, label, options, value, onChange, isDark, isLoading }) => {
    const isSelected = !!value;
    
    return (
        <motion.div 
            layout
            initial={{ opacity: 0, x: -20, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className={`relative flex flex-col w-full md:w-64 shrink-0 group`}
        >
            <div className={`absolute -inset-0.5 rounded-2xl blur opacity-0 group-hover:opacity-30 transition duration-500 ${
                isSelected ? (isDark ? 'bg-emerald-500' : 'bg-emerald-400') : (isDark ? 'bg-indigo-500' : 'bg-indigo-400')
            }`} />
            
            <div className={`relative flex flex-col p-3 rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
                isSelected 
                    ? (isDark ? 'bg-slate-900/80 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.1)]' : 'bg-white/90 border-emerald-200 shadow-emerald-500/10')
                    : (isDark ? 'bg-slate-900/60 border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.15)]' : 'bg-white border-indigo-200 shadow-indigo-500/10')
            }`}>
                <div className="flex items-center gap-2 mb-2 px-1">
                    <div className={`flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold ${
                        isSelected 
                            ? 'bg-emerald-500 text-white' 
                            : 'bg-indigo-500 text-white animate-pulse'
                    }`}>
                        {isSelected ? '✓' : step}
                    </div>
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${
                        isDark ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                        {label}
                    </span>
                    {isLoading && <Loader2 className="w-3 h-3 ml-auto animate-spin text-indigo-500" />}
                </div>

                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Icon className={`h-4 w-4 ${
                            isSelected ? 'text-emerald-500' : 'text-indigo-500'
                        }`} />
                    </div>
                    <select
                        value={value || ''}
                        onChange={(e) => onChange(e.target.value)}
                        className={`w-full pl-9 pr-10 py-2.5 rounded-xl appearance-none text-sm font-semibold focus:outline-none transition-all cursor-pointer bg-transparent
                            ${isDark ? 'text-white' : 'text-slate-900'}
                            hover:bg-slate-500/5 focus:bg-slate-500/10`}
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
                        <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${isSelected ? 'text-emerald-500' : 'text-indigo-500'}`} />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

// --- Connector Arrow ---
const Connector = ({ isDark }) => (
    <motion.div 
        layout
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0 }}
        className="hidden md:flex items-center justify-center shrink-0 px-2"
    >
        <ArrowRight className={`w-5 h-5 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
    </motion.div>
);

// --- Dynamic Empty State Prompt ---
const DynamicPrompt = ({ step, isDark }) => {
    const prompts = {
        1: { icon: MapPin, title: "Locate Region", desc: "Select a regional branch to begin mapping your facility operations." },
        2: { icon: Building2, title: "Select Facility", desc: "Region confirmed. Now, identify the specific building to monitor." },
        3: { icon: Layers, title: "Target Floor Level", desc: "Facility locked. Choose a specific floor level to view departmental telemetry." }
    };
    const current = prompts[step] || prompts[1];
    const Icon = current.icon;

    return (
        <motion.div 
            key={step}
            initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -20, filter: "blur(10px)" }}
            transition={{ duration: 0.5 }}
            className={`flex flex-col items-center justify-center py-24 sm:py-40 rounded-[2.5rem] border backdrop-blur-sm transition-all duration-500 ${
                isDark ? 'border-indigo-500/10 bg-indigo-500/[0.02] shadow-[inset_0_0_100px_rgba(99,102,241,0.03)]' : 'border-indigo-100 bg-indigo-50/30'
            }`}
        >
            <div className="relative mb-8">
                <div className={`absolute -inset-6 rounded-full blur-2xl animate-pulse opacity-60 ${isDark ? 'bg-indigo-500/20' : 'bg-indigo-300/40'}`} />
                <motion.div 
                    animate={{ y: [0, -10, 0] }} 
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className={`relative w-20 h-20 rounded-[1.5rem] flex items-center justify-center shadow-2xl ${
                        isDark ? 'bg-slate-900 border border-indigo-500/30 text-indigo-400' : 'bg-white border border-indigo-200 text-indigo-600'
                    }`}
                >
                    <Icon className="w-10 h-10" />
                </motion.div>
                <div className="absolute -bottom-3 -right-3 w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-sm font-black border-4 border-white dark:border-[#070b14] shadow-lg">
                    {step}
                </div>
            </div>
            <h3 className={`text-2xl sm:text-3xl font-black tracking-tight mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {current.title}
            </h3>
            <p className={`text-sm text-center max-w-sm px-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {current.desc}
            </p>
        </motion.div>
    );
};

// --- Department Card Component ---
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
            whileHover={{ y: -6, scale: 1.02 }}
            className={`relative overflow-hidden rounded-[2rem] border backdrop-blur-xl transition-all duration-300 group flex flex-col h-full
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

            <div className="relative p-6 flex flex-col flex-grow">
                <div className="flex justify-between items-start mb-5">
                    <div className={`p-3 rounded-2xl shadow-inner ${isAlert 
                        ? (isDark ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600') 
                        : (isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600')}`}>
                        <Icon className="w-6 h-6" />
                    </div>
                    
                    <div className={`px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase border flex items-center shadow-sm backdrop-blur-md
                        ${isAlert 
                            ? (isDark ? 'bg-rose-500/20 border-rose-500/50 text-rose-300' : 'bg-rose-100 border-rose-300 text-rose-700') 
                            : (isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')}`}>
                        {isAlert ? <ShieldAlert className="w-3.5 h-3.5 mr-1.5" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />}
                        {isAlert ? 'Action Req' : 'Nominal'}
                    </div>
                </div>

                <div className="mb-8 flex-grow">
                    <h3 className={`text-xl font-black tracking-tight leading-tight mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {department.department_name}
                    </h3>
                    <p className={`text-sm leading-relaxed line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {department.description}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6 mt-auto">
                    <div className={`rounded-2xl p-3 border backdrop-blur-sm ${isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50/80 border-slate-200'}`}>
                        <div className={`flex items-center mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Thermometer className="w-4 h-4 mr-1.5 text-amber-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Temp</span>
                        </div>
                        <span className={`text-base font-black ${temp > 24 ? 'text-amber-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            {temp}°C
                        </span>
                    </div>
                    <div className={`rounded-2xl p-3 border backdrop-blur-sm ${isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50/80 border-slate-200'}`}>
                        <div className={`flex items-center mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Network className="w-4 h-4 mr-1.5 text-cyan-500" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Net</span>
                        </div>
                        <span className={`text-base font-black ${networkStatus === 'Degraded' ? 'text-rose-500' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            {networkStatus}
                        </span>
                    </div>
                </div>

                <div className="mt-auto">
                    <div className="flex justify-between items-end mb-3">
                        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Users className="w-4 h-4 mr-1.5" /> Occupancy
                        </span>
                        <span className={`text-lg font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {currentOccupancy} <span className={`text-sm font-semibold ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>/ {maxOccupancy}</span>
                        </span>
                    </div>
                    <div className={`h-2.5 w-full rounded-full overflow-hidden shadow-inner ${isDark ? 'bg-slate-900/80' : 'bg-slate-200'}`}>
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


// --- MAIN COMPONENT ---
export default function BuildingManagement({ user, targetOrgId, isDark }) {
    const [branches, setBranches] = useState([]);
    const [activeBranchId, setActiveBranchId] = useState(null);
    
    const [buildings, setBuildings] = useState([]);
    const [activeBuildingId, setActiveBuildingId] = useState(null);
    
    const [floors, setFloors] = useState([]);
    const [activeFloorId, setActiveFloorId] = useState(null);
    
    const [departments, setDepartments] = useState([]);
    
    const [isLoading, setIsLoading] = useState({ branches: true, buildings: false, floors: false, depts: false });
    const [searchQuery, setSearchQuery] = useState('');
    const [fetchError, setFetchError] = useState(null);

    // Uses the exact same syntax as OrganizationManagement.jsx
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    const activeOrgId = targetOrgId || user?.orgId || 1; 

    const authHeaders = useMemo(() => ({
        'x-user-role': user?.roleCode || 'SA', 
        'x-org-id': String(activeOrgId), 
        'Content-Type': 'application/json'
    }), [user, activeOrgId]);

    // 1. Fetch Branches
    useEffect(() => {
        const fetchBranches = async () => {
            setIsLoading(prev => ({ ...prev, branches: true }));
            setFetchError(null);
            try {
                const res = await fetch(`${apiUrl}/api/branches`, { headers: authHeaders });
                if (res.ok) {
                    const isJson = res.headers.get("content-type")?.includes("application/json");
                    if (!isJson) throw new Error("API returned HTML instead of JSON. Ensure your Vite proxy or backend URL is correct.");
                    const data = await res.json();
                    setBranches(data);
                } else {
                    setBranches([]);
                }
            } catch (err) {
                console.error("Failed to fetch branches:", err);
                setFetchError(`Network Error: ${err.message}`);
                setBranches([]);
            } finally {
                setIsLoading(prev => ({ ...prev, branches: false }));
            }
        };
        fetchBranches();
    }, [authHeaders, apiUrl]);

    // 2. Fetch Buildings
    useEffect(() => {
        const fetchBuildings = async () => {
            if (!activeBranchId) { setBuildings([]); return; }
            setIsLoading(prev => ({ ...prev, buildings: true }));
            try {
                const res = await fetch(`${apiUrl}/api/buildings?orgId=${activeOrgId}`, { headers: authHeaders });
                if (res.ok) {
                    const isJson = res.headers.get("content-type")?.includes("application/json");
                    if (!isJson) throw new Error("API returned HTML instead of JSON.");
                    const data = await res.json();
                    const branchBuildings = data.filter(b => b.branch_id && String(b.branch_id) === String(activeBranchId));
                    setBuildings(branchBuildings);
                }
            } catch (err) {
                console.error("Failed to fetch buildings:", err);
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, buildings: false }));
            }
        };
        fetchBuildings();
    }, [activeBranchId, activeOrgId, authHeaders, apiUrl]);

    // 3. Fetch Floors
    useEffect(() => {
        const fetchFloors = async () => {
            if (!activeBuildingId) { setFloors([]); return; }
            setIsLoading(prev => ({ ...prev, floors: true }));
            try {
                const res = await fetch(`${apiUrl}/api/floors/building/${activeBuildingId}`, { headers: authHeaders });
                if (res.ok) {
                    const isJson = res.headers.get("content-type")?.includes("application/json");
                    if (!isJson) throw new Error("API returned HTML instead of JSON.");
                    const data = await res.json();
                    setFloors(data);
                }
            } catch (err) {
                console.error("Failed to fetch floors:", err);
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, floors: false }));
            }
        };
        fetchFloors();
    }, [activeBuildingId, authHeaders, apiUrl]);

    // 4. Fetch Departments
    useEffect(() => {
        const fetchDepartments = async () => {
            if (!activeFloorId) { setDepartments([]); return; }
            setIsLoading(prev => ({ ...prev, depts: true }));
            try {
                const res = await fetch(`${apiUrl}/api/departments?floorId=${activeFloorId}`, { headers: authHeaders });
                if (res.ok) {
                    const isJson = res.headers.get("content-type")?.includes("application/json");
                    if (!isJson) throw new Error("API returned HTML instead of JSON.");
                    const data = await res.json();
                    setDepartments(Array.isArray(data) ? data : []);
                } else {
                    setDepartments([]);
                }
            } catch (err) {
                console.error("Failed to fetch departments", err);
                setFetchError(`Network Error: ${err.message}`);
            } finally {
                setIsLoading(prev => ({ ...prev, depts: false }));
            }
        };
        fetchDepartments();
    }, [activeFloorId, authHeaders, apiUrl]);

    // Cascading Handlers
    const handleBranchChange = (val) => {
        setActiveBranchId(val);
        setActiveBuildingId(null);
        setActiveFloorId(null);
    };

    const handleBuildingChange = (val) => {
        setActiveBuildingId(val);
        setActiveFloorId(null);
    };

    const handleFloorChange = (val) => {
        setActiveFloorId(val);
    };

    const filteredDepartments = departments.filter(d => 
        d.department_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Determine current progression step for prompt
    const currentStep = !activeBranchId ? 1 : !activeBuildingId ? 2 : !activeFloorId ? 3 : 4;

    return (
        <div className={`min-h-[calc(100vh-4rem)] -m-8 transition-colors duration-500 font-sans selection:bg-indigo-500/30 overflow-x-hidden relative ${
            isDark ? 'bg-[#030712] text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}>
            
            {/* Cinematic Background Elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={`absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full blur-[150px] transition-colors duration-1000 ${isDark ? 'bg-indigo-900/20' : 'bg-indigo-300/30'}`} />
                <div className={`absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[150px] transition-colors duration-1000 ${isDark ? 'bg-blue-900/10' : 'bg-blue-200/40'}`} />
                <div className={`absolute top-[30%] left-[50%] w-[40%] h-[40%] rounded-full blur-[120px] transition-colors duration-1000 ${isDark ? 'bg-emerald-900/10' : 'bg-emerald-200/30'}`} />
                {/* Grid Overlay */}
                <div className={`absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMTUwLCAxNTAsIDE1MCwgMC4xKSIvPjwvc3ZnPg==')] opacity-[0.3] dark:opacity-[0.1]`} />
            </div>

            <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-10 relative z-10 flex flex-col h-full">
                
                {/* Header & Progressive Navigation */}
                <div className="mb-10 lg:mb-16">
                    <div className="mb-8">
                        <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-3 flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            <Activity className="w-8 h-8 sm:w-12 sm:h-12 mr-4 text-indigo-500 shrink-0" /> 
                            Operations Center
                        </h1>
                        <p className={`text-base max-w-2xl ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Navigate through your organizational hierarchy to monitor live departmental telemetry and spatial allocation.
                        </p>
                    </div>

                    {/* Network Error Alert */}
                    <AnimatePresence>
                        {fetchError && (
                            <motion.div 
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="mb-6 p-4 rounded-2xl flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400"
                            >
                                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                <div className="text-sm font-medium">{fetchError}</div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Progressive Breadcrumb Selectors */}
                    <motion.div layout className="flex flex-col md:flex-row gap-4 md:gap-2 items-start md:items-center bg-transparent">
                        <SelectorNode 
                            icon={MapPin} step={1} label="Region / Branch" 
                            options={branches.map(b => ({ id: b.branch_id, label: b.branch_name }))}
                            value={activeBranchId} onChange={handleBranchChange}
                            isDark={isDark} isLoading={isLoading.branches}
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
                                        options={floors.map(f => ({ 
                                            id: f.id, 
                                            label: f.name || `Floor ${f.floor_number}` 
                                        }))}
                                        value={activeFloorId} onChange={handleFloorChange}
                                        isDark={isDark} isLoading={isLoading.floors}
                                    />
                                </>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </div>

                {/* Main Content Area */}
                <div className="flex-grow">
                    <AnimatePresence mode="wait">
                        {currentStep < 4 ? (
                            <DynamicPrompt key={`prompt-${currentStep}`} step={currentStep} isDark={isDark} />
                        ) : isLoading.depts ? (
                            <motion.div 
                                key="loading"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-32"
                            >
                                <div className="relative">
                                    <div className="absolute inset-0 blur-xl bg-indigo-500/30 rounded-full animate-pulse" />
                                    <Loader2 className="relative w-12 h-12 animate-spin text-indigo-500 mb-6" />
                                </div>
                                <p className={`text-sm tracking-[0.2em] uppercase font-black ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                                    Connecting to Data Stream...
                                </p>
                            </motion.div>
                        ) : (
                            <motion.div key="data" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
                                
                                {/* Dashboard Toolbar */}
                                <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8 p-4 sm:p-6 rounded-[2rem] border backdrop-blur-md shadow-xl ${
                                    isDark ? 'bg-white/[0.02] border-white/5' : 'bg-white/60 border-slate-200'
                                }`}>
                                    <div>
                                        <h2 className={`text-2xl font-black flex items-center mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            <DoorOpen className="w-6 h-6 mr-3 text-emerald-500" />
                                            Active Departments
                                        </h2>
                                        <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                            Displaying data for <span className={isDark ? 'text-white' : 'text-slate-900'}>
                                                {floors.find(f => String(f.id) === String(activeFloorId))?.name || `Floor ${activeFloorId}`}
                                            </span>
                                        </p>
                                    </div>
                                    
                                    <div className="relative w-full lg:w-80 group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <Search className={`h-5 w-5 transition-colors ${isDark ? 'text-slate-400 group-focus-within:text-indigo-400' : 'text-slate-400 group-focus-within:text-indigo-500'}`} />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search by name or description..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className={`w-full pl-12 pr-4 py-3.5 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-sm
                                                ${isDark 
                                                    ? 'bg-slate-900/50 border border-white/10 text-white placeholder-slate-500 focus:border-indigo-500 hover:border-white/20' 
                                                    : 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500 hover:border-slate-300'
                                                }`}
                                        />
                                    </div>
                                </div>

                                {/* Departments Grid */}
                                {filteredDepartments.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6 pb-20">
                                        <AnimatePresence mode="popLayout">
                                            {filteredDepartments.map((dept, idx) => (
                                                <DepartmentCard key={dept.department_id || idx} department={dept} index={idx} isDark={isDark} />
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                ) : (
                                    <motion.div 
                                        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                        className={`flex flex-col items-center justify-center py-24 sm:py-32 border-2 border-dashed rounded-[2.5rem] transition-colors ${
                                            isDark ? 'border-white/10 bg-white/[0.01]' : 'border-slate-300 bg-slate-50/50'
                                        }`}
                                    >
                                        <Server className={`w-16 h-16 mb-5 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
                                        <h3 className={`text-xl font-black mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                            No Deployments Found
                                        </h3>
                                        <p className={`text-sm text-center max-w-sm px-4 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                                            There are currently no active departments allocated to this zone, or none match your search criteria.
                                        </p>
                                    </motion.div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{__html: `
                @keyframes shimmer {
                    100% { transform: translateX(100%); }
                }
            `}} />
        </div>
    );
}