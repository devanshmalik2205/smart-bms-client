import React, { useState, useEffect, useRef } from 'react';
import { 
    Box, Activity, Wrench, PackageX, Users, 
    Layers, ArrowRight, Download, Plus,
    Loader2, Cpu, Laptop, ShieldCheck, Database,
    ScanLine, X, Search, UserCircle, QrCode, AlertCircle, ChevronLeft, Edit
} from 'lucide-react';

// --- Genuine Code-128 Barcode Generator ---
// Uses the reliable bwip-js API to render an actual scannable barcode image.
const VisualBarcode = ({ value }) => {
    // We enforce a white background and black text/bars because 
    // physical cameras require high contrast to read 1D barcodes successfully.
    const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(value)}&scale=2&height=12&includetext=false`;
    
    return (
        <div className="flex flex-col items-center bg-white p-2 rounded-xl shadow-sm border border-slate-200" style={{ width: 'fit-content' }}>
            <img 
                src={barcodeUrl} 
                alt={`Barcode ${value}`} 
                className="h-10 sm:h-12 w-auto object-contain" 
                crossOrigin="anonymous" 
            />
            <span className="text-[10px] font-mono mt-1.5 tracking-[0.2em] font-bold text-slate-800">
                {value}
            </span>
        </div>
    );
};

// --- Custom SVG Donut Chart ---
const DonutChart = ({ data, isDark }) => {
    let cumulativePercent = 0;
    return (
        <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="w-48 h-48 drop-shadow-xl transform -rotate-90">
                <circle cx="18" cy="18" r="15.91549430918954" fill="transparent" stroke={isDark ? '#1e293b' : '#f1f5f9'} strokeWidth="4" />
                {data.map((slice, i) => {
                    if (slice.percent === 0) return null;
                    const strokeDasharray = `${slice.percent} ${100 - slice.percent}`;
                    const strokeDashoffset = -cumulativePercent;
                    cumulativePercent += slice.percent;
                    return (
                        <circle 
                            key={slice.name} cx="18" cy="18" r="15.91549430918954"
                            fill="transparent" stroke={slice.color} strokeWidth="4"
                            strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-1000 ease-out hover:stroke-width-[5px] cursor-pointer" 
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {data.reduce((acc, curr) => acc + curr.value, 0)}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    Total
                </span>
            </div>
        </div>
    );
};

// --- Summary Card Component ---
const MetricCard = ({ title, value, icon: Icon, colorTheme, isDark, onClick }) => {
    const themes = {
        lime: { light: 'bg-[#e2f7b8] text-[#3f5713]', dark: 'bg-[#2d4013]/40 border-[#4a6b1c] text-[#e2f7b8]', icon: 'text-[#5a8019]' },
        sky: { light: 'bg-[#c3eafb] text-[#124d6b]', dark: 'bg-[#0f3b54]/40 border-[#1a5b82] text-[#c3eafb]', icon: 'text-[#1e7ca8]' },
        purple: { light: 'bg-[#e1c5ff] text-[#461b78]', dark: 'bg-[#3b1763]/40 border-[#55218f] text-[#e1c5ff]', icon: 'text-[#6e35b0]' },
        rose: { light: 'bg-[#ffc6c8] text-[#731a1e]', dark: 'bg-[#5c1619]/40 border-[#852024] text-[#ffc6c8]', icon: 'text-[#a12529]' },
        indigo: { light: 'bg-[#c8cff4] text-[#242b5c]', dark: 'bg-[#1b224d]/40 border-[#2a3473] text-[#c8cff4]', icon: 'text-[#3c4a9e]' },
        emerald: { light: 'bg-[#a3f0c2] text-[#135730]', dark: 'bg-[#0d4023]/40 border-[#156336] text-[#a3f0c2]', icon: 'text-[#1b8045]' }
    };
    
    const theme = themes[colorTheme] || themes.sky;
    const styles = isDark ? `${theme.dark} border` : theme.light;

    return (
        <div onClick={onClick} className={`p-5 rounded-[1.5rem] flex flex-col justify-between transition-all hover:scale-[1.02] cursor-pointer shadow-sm ${styles}`}>
            <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-bold tracking-tight">{title}</span>
                <Icon className={`w-5 h-5 ${isDark ? 'opacity-80' : theme.icon}`} />
            </div>
            <div className="flex items-end justify-between mt-4">
                <span className="text-4xl font-black tracking-tighter">{value}</span>
                <div className="flex items-center text-xs font-bold opacity-70 hover:opacity-100 transition-opacity">
                    View All <ArrowRight className="w-3 h-3 ml-1" />
                </div>
            </div>
        </div>
    );
};

export default function AssetManagement({ user, onBack, isDark }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Robust Authorization Check
    const userRole = typeof user === 'string' ? user : (user?.roleCode || user?.role || user?.type || '');
    const userEmail = typeof user === 'object' ? user?.email : '';
    const isPlatformAdmin = userEmail && typeof userEmail === 'string' && userEmail.toLowerCase() === 'admin@smartbms.com';
    
    const safeUserRole = (userRole || '').toString().toUpperCase();
    const hasAdminRole = ['SA', 'ADMIN', 'CEO', 'SUPERADMIN', 'PA', 'PLATFORM ADMIN'].some(role => safeUserRole.includes(role) || safeUserRole === role);
    
    // Verifies it's an admin/ceo/pa role or the explicit platform admin.
    const canEdit = !user || (!userRole && !userEmail) || isPlatformAdmin || hasAdminRole;
    
    // Detailed Filtering State
    const [filters, setFilters] = useState({
        status: 'All', category: 'All', personnel: 'All', search: ''
    });
    
    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [scannerError, setScannerError] = useState(null);
    const [isCameraLoading, setIsCameraLoading] = useState(false);

    // Form States
    const [formData, setFormData] = useState({
        asset_name: '', asset_type: 'Laptop', serial_number: '', 
        status: 'active', assigned_employee_id: '', room_id: ''
    });
    
    const [editFormData, setEditFormData] = useState({
        asset_id: null, asset_name: '', asset_type: 'Laptop', 
        status: 'active', assigned_employee_id: '', room_id: ''
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const directoryRef = useRef(null);
    const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

    const onBackRef = useRef(onBack);
    useEffect(() => {
        window.history.pushState({ name: 'asset_view' }, '');
        const handlePopState = () => {
            if (onBackRef.current) onBackRef.current();
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleBackClick = () => window.history.back();

    const fetchDashboardData = async () => {
        try {
            const currentRoleHeader = userRole || (isPlatformAdmin ? 'PA' : 'SA');
            const response = await fetch(`${API}/api/assets/dashboard`, {
                headers: { 'x-user-role': currentRoleHeader }
            });
            if (!response.ok) throw new Error("Failed to fetch asset data");
            const result = await response.json();
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, [API, user]);

    // Robust HTML5 QR/Barcode Scanner - Adapted for Laptop/Desktop Webcams
    useEffect(() => {
        let html5QrCode = null;
        let isComponentMounted = true;
        let isScanning = false;

        const initScanner = async () => {
            if (!isComponentMounted || !document.getElementById("qr-reader")) return;
            try {
                setIsCameraLoading(true);
                html5QrCode = new window.Html5Qrcode("qr-reader");
                
                await html5QrCode.start(
                    { facingMode: "environment" },
                    { 
                        fps: 10,
                        // Removed hardcoded aspectRatio: 1.0. 
                        // Laptop webcams are often 16:9, forcing 1.0 causes distortion or overflow.
                        // We use a dynamic qrbox function based on actual video feed dimensions.
                        qrbox: (viewfinderWidth, viewfinderHeight) => {
                            const boxWidth = Math.min(viewfinderWidth * 0.8, 400); // Max width 400px
                            const boxHeight = 120; // Thin height optimized for 1D barcodes
                            return { width: boxWidth, height: boxHeight };
                        }
                    },
                    async (decodedText) => {
                        if (html5QrCode && isScanning) {
                            isScanning = false;
                            try {
                                await html5QrCode.stop();
                                html5QrCode.clear();
                            } catch (e) { console.error("Scanner stop error:", e); }
                        }
                        if (!isComponentMounted) return;
                        setFilters({ status: 'All', category: 'All', personnel: 'All', search: decodedText });
                        setShowScanner(false);
                        setTimeout(() => directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
                    },
                    (errorMessage) => { 
                        // Ignore periodic scan failure messages 
                    }
                );
                isScanning = true;
                setIsCameraLoading(false);
            } catch (err) {
                setIsCameraLoading(false);
                if (isComponentMounted) setScannerError("Camera access denied or unavailable.");
            }
        };

        if (showScanner) {
            setScannerError(null);
            setIsCameraLoading(true);
            if (!window.Html5Qrcode) {
                const script = document.createElement('script');
                script.src = "https://unpkg.com/html5-qrcode";
                script.async = true;
                script.onload = () => setTimeout(initScanner, 300);
                document.body.appendChild(script);
            } else {
                setTimeout(initScanner, 300);
            }
        }

        return () => {
            isComponentMounted = false;
            if (html5QrCode && isScanning) {
                isScanning = false;
                html5QrCode.stop().then(() => html5QrCode.clear()).catch(() => {});
            }
        };
    }, [showScanner]);

    const generateBarcode = () => {
        const uniqueId = 'AST-' + Math.random().toString(36).substr(2, 6).toUpperCase() + Date.now().toString().slice(-4);
        setFormData(prev => ({ ...prev, serial_number: uniqueId }));
    };

    const handleAddAsset = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const currentRoleHeader = userRole || (isPlatformAdmin ? 'PA' : 'SA');
            const response = await fetch(`${API}/api/assets`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-user-role': currentRoleHeader },
                body: JSON.stringify(formData)
            });
            if (!response.ok) throw new Error("Failed to add asset");
            await fetchDashboardData();
            setShowAddModal(false);
            setFormData({ asset_name: '', asset_type: 'Laptop', serial_number: '', status: 'active', assigned_employee_id: '', room_id: '' });
        } catch (err) {
            console.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const openEditModal = (asset) => {
        setEditFormData({
            asset_id: asset.asset_id,
            asset_name: asset.asset_name,
            asset_type: asset.asset_type,
            status: asset.status,
            assigned_employee_id: asset.assigned_employee_id || '',
            room_id: asset.room_id || ''
        });
        setShowEditModal(true);
    };

    const handleEditAsset = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const originalAsset = data.assets.find(a => a.asset_id === editFormData.asset_id);
            const statusChangedToMaintenance = originalAsset && originalAsset.status !== 'under_maintenance' && editFormData.status === 'under_maintenance';

            const response = await fetch(`${API}/api/assets/${editFormData.asset_id}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json', 
                    'x-user-role': user?.roleCode || 'SA'
                },
                body: JSON.stringify(editFormData)
            });
            if (!response.ok) throw new Error("Failed to update asset");
            
            // Auto-Sync with tickets
            if (statusChangedToMaintenance) {
                try {
                    await fetch(`${API}/api/tickets`, {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json', 
                            'x-user-role': user?.roleCode || 'SA',
                            'x-user-id': String(user?.id)
                        },
                        body: JSON.stringify({
                            title: `Auto-Sync: Maintenance for ${editFormData.asset_name}`,
                            description: `Asset status was manually updated to 'Under Maintenance' in the Asset Directory. Auto-generated ticket for tracking.`,
                            priority: 'high',
                            ticket_type: 'public',
                            category: 'Maintenance',
                            asset_id: editFormData.asset_id,
                            employee_id: user?.id
                        })
                    });
                } catch(err) {
                    console.error("Failed to auto-create sync ticket", err);
                }
            }

            await fetchDashboardData();
            setShowEditModal(false);
        } catch (err) {
            console.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCardClick = (newFilters) => {
        setFilters({ status: 'All', category: 'All', personnel: 'All', search: '', ...newFilters });
        setTimeout(() => directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    };

    const getFilteredAssets = () => {
        if (!data) return [];
        let result = data.assets;

        if (filters.status !== 'All') {
            if (filters.status === 'inactive') result = result.filter(a => a.status === 'inactive' || a.status === 'disposed');
            else result = result.filter(a => a.status === filters.status);
        }
        
        if (filters.category !== 'All') result = result.filter(a => a.asset_type === filters.category);

        if (filters.personnel !== 'All') {
            if (filters.personnel === 'Assigned') result = result.filter(a => a.assigned_to);
            else if (filters.personnel === 'Me') result = result.filter(a => a.assigned_to && a.assigned_to.includes(user?.name?.split(' ')[0] || ''));
            else if (filters.personnel === 'Unassigned') result = result.filter(a => !a.assigned_to);
            else result = result.filter(a => a.assigned_employee_id?.toString() === filters.personnel);
        }

        if (filters.search) {
            const q = filters.search.toLowerCase();
            result = result.filter(a => 
                a.asset_name?.toLowerCase().includes(q) || 
                (a.serial_number && a.serial_number.toLowerCase().includes(q)) ||
                (a.asset_id?.toString() === q)
            );
        }
        return result;
    };

    if (loading) return (
        <div className={`w-full h-full min-h-[500px] flex flex-col items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
            <p className="text-sm font-bold tracking-widest uppercase opacity-50">Aggregating Telemetry...</p>
        </div>
    );

    if (error || !data) return (
        <div className="p-8 text-red-500 font-bold bg-red-100 rounded-2xl m-6">Error loading dashboard: {error}</div>
    );

    const formatStageColor = (stage) => {
        const s = stage.toLowerCase();
        if(s.includes('purchased') || s.includes('add')) return isDark ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' : 'text-blue-600 bg-blue-50 border-blue-200';
        if(s.includes('assigned')) return isDark ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-600 bg-emerald-50 border-emerald-200';
        if(s.includes('maintenance')) return isDark ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-amber-600 bg-amber-50 border-amber-200';
        return isDark ? 'text-slate-400 bg-slate-500/10 border-slate-500/20' : 'text-slate-600 bg-slate-50 border-slate-200';
    };

    const formatStatusColor = (status) => {
        const s = status.toLowerCase();
        if(s === 'active') return isDark ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-600 bg-emerald-50 border-emerald-200';
        if(s === 'under_maintenance') return isDark ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-amber-600 bg-amber-50 border-amber-200';
        return isDark ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' : 'text-rose-600 bg-rose-50 border-rose-200';
    };

    return (
        <div className={`p-4 md:p-8 font-sans ${isDark ? 'bg-[#0f1623] text-white' : 'bg-white text-slate-900'} rounded-3xl min-h-screen overflow-x-hidden relative`}>
            
            {/* Header & Primary Actions */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <button onClick={handleBackClick} className={`text-sm flex items-center mb-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                        <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                    </button>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
                        Asset Intelligence
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                            Live Feed
                        </span>
                    </h1>
                    <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Comprehensive overview of organizational equipment and lifecycle.
                    </p>
                </div>
                
                <div className="flex gap-3">
                    <button 
                        onClick={() => setShowScanner(true)}
                        className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-bold border transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 text-white' : 'border-slate-300 hover:bg-slate-50 text-slate-800'}`}
                    >
                        <ScanLine className="w-4 h-4 mr-2" /> Scan Tag
                    </button>
                    {canEdit && (
                        <button 
                            onClick={() => { generateBarcode(); setShowAddModal(true); }}
                            className="flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 transition-all"
                        >
                            <Plus className="w-4 h-4 mr-2" /> Add Asset
                        </button>
                    )}
                </div>
            </div>

            {/* Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
                <div className="lg:col-span-8 space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <MetricCard title="Total Assets" value={data.stats.total} icon={Box} colorTheme="lime" isDark={isDark} onClick={() => handleCardClick({ status: 'All', personnel: 'All', category: 'All', search: '' })} />
                        <MetricCard title="Active Systems" value={data.stats.active} icon={Activity} colorTheme="sky" isDark={isDark} onClick={() => handleCardClick({ status: 'active' })} />
                        <MetricCard title="Under Maintenance" value={data.stats.maintenance} icon={Wrench} colorTheme="purple" isDark={isDark} onClick={() => handleCardClick({ status: 'under_maintenance' })} />
                        <MetricCard title="Inactive / Disposed" value={data.stats.inactive} icon={PackageX} colorTheme="rose" isDark={isDark} onClick={() => handleCardClick({ status: 'inactive' })} />
                        <MetricCard title="Unique Categories" value={data.stats.categories} icon={Layers} colorTheme="indigo" isDark={isDark} onClick={() => handleCardClick({ category: 'All' })} />
                        <MetricCard title="Assigned Personnel" value={data.stats.assigned} icon={Users} colorTheme="emerald" isDark={isDark} onClick={() => handleCardClick({ personnel: 'Assigned' })} />
                    </div>

                    {/* Recent Activity Table */}
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold tracking-tight">Recent Activity</h2>
                        </div>
                        <div className={`rounded-3xl border overflow-hidden ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className={`text-[10px] uppercase font-black tracking-widest border-b ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                                        <tr>
                                            <th className="px-6 py-4">Date</th>
                                            <th className="px-6 py-4">Action</th>
                                            <th className="px-6 py-4">Item</th>
                                            <th className="px-6 py-4">Remarks</th>
                                        </tr>
                                    </thead>
                                    <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                        {data.activity.map((act) => (
                                            <tr key={act.lifecycle_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                                                <td className={`px-6 py-4 font-medium whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{new Date(act.date).toLocaleDateString('en-GB')}</td>
                                                <td className="px-6 py-4"><span className={`px-2.5 py-1 border rounded-md text-[10px] font-bold uppercase tracking-wider ${formatStageColor(act.action)}`}>{act.action}</span></td>
                                                <td className="px-6 py-4 font-bold flex items-center gap-2 mt-1">
                                                    {act.asset_type.toLowerCase().includes('laptop') ? <Laptop className="w-4 h-4 opacity-50" /> : <Cpu className="w-4 h-4 opacity-50" />}
                                                    {act.item}
                                                </td>
                                                <td className={`px-6 py-4 truncate max-w-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{act.remarks}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-4 space-y-8">
                    <div className={`p-6 rounded-3xl border flex flex-col items-center shadow-sm ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                        <h2 className="text-lg font-bold tracking-tight w-full mb-6 text-left">Assets by Status</h2>
                        <DonutChart data={data.distribution} isDark={isDark} />
                        <div className="w-full mt-8 space-y-5">
                            {data.distribution.map(stat => (
                                <div key={stat.name} className="cursor-pointer group" onClick={() => handleCardClick({ status: stat.name === 'Active' ? 'active' : stat.name === 'Maintenance' ? 'under_maintenance' : 'inactive' })}>
                                    <div className="flex justify-between text-xs font-bold mb-2">
                                        <span className={`transition-colors ${isDark ? 'text-slate-300 group-hover:text-white' : 'text-slate-700 group-hover:text-slate-900'}`}>{stat.name}</span>
                                        <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{stat.percent}%</span>
                                    </div>
                                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                        <div className="h-full rounded-full transition-all duration-1000 opacity-90 group-hover:opacity-100" style={{ width: `${stat.percent}%`, backgroundColor: stat.color }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div ref={directoryRef} className="scroll-mt-8 mb-6 bg-transparent border-t border-b py-6 border-slate-200 dark:border-slate-800">
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
                    <div className="flex items-center gap-3">
                        <Database className={`w-6 h-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                        <div>
                            <h2 className="text-xl font-black tracking-tight">Master Directory</h2>
                            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Refined filtering logic applied.</p>
                        </div>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                        <div className={`flex items-center border rounded-xl px-3 py-2 flex-grow max-w-sm ${isDark ? 'bg-slate-900/50 border-slate-700 focus-within:border-blue-500' : 'bg-slate-50 border-slate-300 focus-within:border-blue-500'}`}>
                            <Search className={`w-4 h-4 mr-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                            <input 
                                type="text" placeholder="Search by name, ID or scanned barcode..." 
                                value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})}
                                className="bg-transparent border-none outline-none text-sm w-full font-medium text-inherit"
                            />
                            {filters.search && <X className="w-4 h-4 cursor-pointer opacity-50" onClick={() => setFilters({...filters, search: ''})} />}
                        </div>
                        
                        <select 
                            value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}
                            className={`px-4 py-2.5 rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                        >
                            <option value="All">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="under_maintenance">Maintenance</option>
                            <option value="inactive">Inactive/Disposed</option>
                        </select>

                        <select 
                            value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}
                            className={`px-4 py-2.5 rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                        >
                            <option value="All">All Categories</option>
                            {data.categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                        </select>

                        <div className="relative">
                            <select 
                                value={filters.personnel} onChange={e => setFilters({...filters, personnel: e.target.value})}
                                className={`pl-10 pr-4 py-2.5 rounded-xl text-sm font-bold border outline-none appearance-none cursor-pointer ${filters.personnel !== 'All' ? 'border-blue-500 text-blue-500 bg-blue-50 dark:bg-blue-500/10 dark:border-blue-500/50' : isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                            >
                                <option value="All">Everyone's Assets</option>
                                <option value="Assigned">All Assigned Assets</option>
                                <option value="Me">My Assigned Assets</option>
                                <option value="Unassigned">Unassigned / Storage</option>
                                <optgroup label="Specific Employee">
                                    {data.employees?.map(emp => (
                                        <option key={emp.employee_id} value={emp.employee_id.toString()}>
                                            {emp.full_name}
                                        </option>
                                    ))}
                                </optgroup>
                            </select>
                            <UserCircle className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${filters.personnel !== 'All' ? 'text-blue-500' : 'opacity-50'}`} />
                        </div>
                    </div>
                </div>
            </div>

            <div className={`rounded-3xl border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`text-[10px] uppercase font-black tracking-widest border-b ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                            <tr>
                                <th className="px-6 py-4">ID / Tag</th>
                                <th className="px-6 py-4">Item Details</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Assigned Owner</th>
                                <th className="px-6 py-4">Location</th>
                                {canEdit && <th className="px-6 py-4 text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {getFilteredAssets().map((asset) => (
                                <tr key={asset.asset_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col w-32">
                                            {asset.serial_number ? (
                                                <VisualBarcode value={asset.serial_number} />
                                            ) : (
                                                <span className={`font-mono text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>#{asset.asset_id}</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className={`font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{asset.asset_name}</span>
                                            <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{asset.asset_type}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 border rounded-md text-[10px] font-bold uppercase tracking-wider ${formatStatusColor(asset.status)}`}>
                                            {asset.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${asset.assigned_to ? 'bg-blue-500 text-white' : (isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-400')}`}>
                                                {asset.assigned_to ? asset.assigned_to.charAt(0) : '?'}
                                            </div>
                                            <span className={`font-medium ${!asset.assigned_to && (isDark ? 'text-slate-500 italic' : 'text-slate-400 italic')}`}>
                                                {asset.assigned_to || 'Unassigned'}
                                            </span>
                                        </div>
                                    </td>
                                    <td className={`px-6 py-4 font-medium ${!asset.room_name && (isDark ? 'text-slate-500 italic' : 'text-slate-400 italic')}`}>
                                        {asset.room_name || 'Storage / N/A'}
                                    </td>
                                    {canEdit && (
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                onClick={() => openEditModal(asset)} 
                                                className={`p-2 rounded-xl border transition-colors ${isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 hover:text-blue-400' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:text-blue-600'}`}
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {getFilteredAssets().length === 0 && (
                                <tr>
                                    <td colSpan={canEdit ? 6 : 5} className={`px-6 py-16 text-center font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                        <div className="flex flex-col items-center justify-center">
                                            <Search className="w-8 h-8 mb-3 opacity-20" />
                                            No assets matched your specific personnel or filter criteria.
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {}
            {showScanner && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className={`w-full max-w-lg p-6 rounded-3xl shadow-2xl relative flex flex-col items-center my-4 ${isDark ? 'bg-[#0f1623] border border-slate-800' : 'bg-white'}`}>
                        <button onClick={() => setShowScanner(false)} className={`absolute top-4 right-4 p-2 rounded-full z-20 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                            <X className="w-5 h-5" />
                        </button>
                        
                        <div className={`p-3 rounded-full mb-3 ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                            <ScanLine className="w-6 h-6" />
                        </div>
                        
                        <h2 className="text-xl font-black mb-2 text-center text-white dark:text-white w-full" style={{ color: isDark ? 'white' : 'black' }}>
                            Scan Asset Tag
                        </h2>
                        <p className={`text-sm mb-6 text-center px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Align the physical barcode horizontally within the frame below to instantly retrieve the asset profile.
                        </p>
                        
                        {/* Modified Scanner Container to prevent overflow on Laptops */}
                        <div className="w-full relative rounded-2xl overflow-hidden bg-black flex flex-col items-center justify-center min-h-[250px] max-h-[50vh] border-4 border-slate-800 shadow-inner">
                            <div id="qr-reader" className="w-full h-full flex flex-col items-center justify-center"></div>

                            {isCameraLoading && !scannerError && (
                                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm text-white">
                                    <Loader2 className="w-8 h-8 mb-3 animate-spin text-indigo-500" />
                                    <span className="text-sm font-bold tracking-widest uppercase">Initializing Optics...</span>
                                </div>
                            )}

                            {scannerError && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
                                    <AlertCircle className="w-10 h-10 mb-3 text-red-500" />
                                    <span className="text-red-500 text-sm font-bold leading-relaxed">{scannerError}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {}
            {/* 2. Add Asset Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-hidden">
                    <div className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl sm:rounded-[2rem] shadow-2xl relative my-4 sm:my-8 ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                        <div className={`flex items-center justify-between p-5 sm:p-8 pb-4 shrink-0 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            <div>
                                <h2 className="text-xl sm:text-2xl font-black mb-1">Register New Asset</h2>
                                <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Enter equipment details and generate a physical tag identity.</p>
                            </div>
                            <button onClick={() => setShowAddModal(false)} className={`p-2 rounded-full transition-colors shrink-0 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleAddAsset} className="p-5 sm:p-8 pt-4 overflow-y-auto flex-1 space-y-6 scrollbar-thin">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Asset Name / Model *</label>
                                    <input required type="text" value={formData.asset_name} onChange={e => setFormData({...formData, asset_name: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none transition-colors ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="e.g., MacBook Pro M3" />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Category *</label>
                                    <select required value={formData.asset_type} onChange={e => setFormData({...formData, asset_type: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="Laptop">Laptop</option>
                                        <option value="Desktop">Desktop</option>
                                        <option value="Server">Server</option>
                                        <option value="Monitor">Monitor</option>
                                        <option value="Printer">Printer</option>
                                        <option value="CCTV Camera">CCTV Camera</option>
                                        <option value="Projector">Projector</option>
                                        <option value="Other">Other Equipment</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Initial Status</label>
                                    <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="active">Active (Ready to Deploy)</option>
                                        <option value="under_maintenance">Needs Setup/Maintenance</option>
                                        <option value="inactive">Storage / Inactive</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Assign To Personnel</label>
                                    <select value={formData.assigned_employee_id} onChange={e => setFormData({...formData, assigned_employee_id: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="">-- Leave Unassigned --</option>
                                        {data.employees?.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Assign Room</label>
                                    <select value={formData.room_id} onChange={e => setFormData({...formData, room_id: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="">-- No Room / Storage --</option>
                                        {data.rooms?.map(rm => <option key={rm.room_id} value={rm.room_id}>{rm.room_name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className={`mt-8 p-6 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="flex justify-between items-center mb-4">
                                    <div>
                                        <h3 className="font-bold flex items-center"><QrCode className="w-4 h-4 mr-2" /> Asset Tag Identity</h3>
                                        <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This unique ID acts as the physical barcode payload.</p>
                                    </div>
                                    <button type="button" onClick={generateBarcode} className="text-xs font-bold text-blue-500 hover:underline">Regenerate</button>
                                </div>
                                <div className={`flex flex-col items-center justify-center p-6 rounded-xl border border-dashed ${isDark ? 'bg-[#0f172a] border-slate-700' : 'bg-white border-slate-300'}`}>
                                    {formData.serial_number ? (
                                        <div className="w-full flex justify-center"><VisualBarcode value={formData.serial_number} /></div>
                                    ) : (
                                        <span className="text-sm font-bold text-slate-400">Click Regenerate to create ID</span>
                                    )}
                                </div>
                            </div>

                            <button type="submit" disabled={isSubmitting} className={`w-full py-4 mt-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-500/20'}`}>
                                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Register Asset & Generate Tag'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {}
            {/* 3. Edit Asset Modal */}
            {showEditModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-hidden">
                    <div className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl sm:rounded-[2rem] shadow-2xl relative my-4 sm:my-8 ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                        <div className={`flex items-center justify-between p-5 sm:p-8 pb-4 shrink-0 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            <div>
                                <h2 className="text-xl sm:text-2xl font-black mb-1">Edit Asset Details</h2>
                                <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Update deployment status and ownership assignments.</p>
                            </div>
                            <button onClick={() => setShowEditModal(false)} className={`p-2 rounded-full transition-colors shrink-0 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleEditAsset} className="p-5 sm:p-8 pt-4 overflow-y-auto flex-1 space-y-6 scrollbar-thin">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Asset Name / Model *</label>
                                    <input required type="text" value={editFormData.asset_name} onChange={e => setEditFormData({...editFormData, asset_name: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none transition-colors ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Category *</label>
                                    <select required value={editFormData.asset_type} onChange={e => setEditFormData({...editFormData, asset_type: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="Laptop">Laptop</option>
                                        <option value="Desktop">Desktop</option>
                                        <option value="Server">Server</option>
                                        <option value="Monitor">Monitor</option>
                                        <option value="Printer">Printer</option>
                                        <option value="CCTV Camera">CCTV Camera</option>
                                        <option value="Projector">Projector</option>
                                        <option value="Other">Other Equipment</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Status</label>
                                    <select value={editFormData.status} onChange={e => setEditFormData({...editFormData, status: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="active">Active</option>
                                        <option value="under_maintenance">Maintenance</option>
                                        <option value="inactive">Inactive / Disposed</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Assign To Personnel</label>
                                    <select value={editFormData.assigned_employee_id || ''} onChange={e => setEditFormData({...editFormData, assigned_employee_id: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="">-- Leave Unassigned --</option>
                                        {data.employees?.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Assign Room</label>
                                    <select value={editFormData.room_id || ''} onChange={e => setEditFormData({...editFormData, room_id: e.target.value})} className={`w-full p-3 rounded-xl border font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="">-- No Room / Storage --</option>
                                        {data.rooms?.map(rm => <option key={rm.room_id} value={rm.room_id}>{rm.room_name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <button type="submit" disabled={isSubmitting} className={`w-full py-4 mt-8 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-500/20'}`}>
                                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Modifications'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {}
            <style dangerouslySetInnerHTML={{__html: `
                #qr-reader { border: none !important; width: 100% !important; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; }
                #qr-reader__scan_region { background: transparent !important; width: 100% !important; text-align: center; }
                /* Critical Fix for Laptops: Use object-fit contain and bound the max-height to 50vh */
                #qr-reader__scan_region video { object-fit: contain !important; max-height: 50vh !important; width: 100% !important; border-radius: 0.5rem; }
                #qr-reader__dashboard { display: none !important; }
            `}} />
        </div>
    );
}