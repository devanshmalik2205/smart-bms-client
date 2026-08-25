import React, { useState, useEffect, useRef, memo } from 'react';
import { createPortal } from 'react-dom';
import { 
    Box, Activity, Wrench, PackageX, Users, 
    Layers, ArrowRight, Plus, Loader2, Cpu, 
    Laptop, ShieldCheck, Database, ScanLine, 
    X, Search, UserCircle, QrCode, AlertCircle, 
    ChevronLeft, Edit, Clock, Ticket, History, Info,
    Trash2, AlertTriangle, ChevronRight, Building2, Network, List
} from 'lucide-react';

const VisualBarcode = memo(({ value }) => {
    const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(value)}&scale=2&height=12&includetext=false`;
    
    return (
        <div className="flex flex-col items-center bg-white p-2 sm:p-3 rounded-xl shadow-sm border border-slate-200 max-w-full overflow-hidden w-fit mx-auto">
            <img 
                src={barcodeUrl} 
                alt={`Barcode ${value}`} 
                className="h-8 sm:h-10 md:h-12 w-full max-w-[200px] sm:max-w-[250px] object-contain" 
                crossOrigin="anonymous" 
            />
            <span className="text-[8px] sm:text-[10px] font-mono mt-1.5 sm:mt-2 tracking-[0.2em] font-bold text-slate-800 break-all text-center w-full">
                {value}
            </span>
        </div>
    );
});
VisualBarcode.displayName = 'VisualBarcode';

const DonutChart = ({ data, isDark }) => {
    let cumulativePercent = 0;
    return (
        <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="w-40 h-40 sm:w-48 sm:h-48 drop-shadow-xl transform -rotate-90">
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
                <span className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {data.reduce((acc, curr) => acc + curr.value, 0)}
                </span>
                <span className={`text-[8px] sm:text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    Total
                </span>
            </div>
        </div>
    );
};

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
        <div onClick={onClick} className={`p-4 sm:p-5 rounded-2xl sm:rounded-[1.5rem] flex flex-col justify-between transition-all hover:scale-[1.02] cursor-pointer shadow-sm ${styles}`}>
            <div className="flex justify-between items-start mb-2">
                <span className="text-xs sm:text-sm font-bold tracking-tight leading-tight pr-2">{title}</span>
                <Icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${isDark ? 'opacity-80' : theme.icon}`} />
            </div>
            <div className="flex items-end justify-between mt-3 sm:mt-4">
                <span className="text-3xl sm:text-4xl font-black tracking-tighter">{value}</span>
                <div className="flex items-center text-[10px] sm:text-xs font-bold opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap">
                    View <ArrowRight className="w-3 h-3 ml-1" />
                </div>
            </div>
        </div>
    );
};

const getAssetIconPath = (type) => {
    switch (type) {
        case 'Laptop': return '/assets_icons/laptop.svg';
        case 'Mobile Phone': return '/assets_icons/phone.svg';
        case 'Desktop': return '/assets_icons/monitor.svg';
        case 'Server': return '/assets_icons/server.svg';
        case 'Monitor': return '/assets_icons/monitor.svg';
        case 'Keyboard': return '/assets_icons/keyboard.svg';
        case 'Mouse': return '/assets_icons/mouse.svg';
        case 'Printer': return '/assets_icons/printer.svg';
        case 'Projector': return '/assets_icons/projector.svg';
        case 'Car': return '/assets_icons/car.svg';
        case 'ID Card': return '/assets_icons/id_card.svg';
        case 'Bus': return '/assets_icons/bus.svg';
        case 'Keys': return '/assets_icons/key.svg';
        case 'House': return '/assets_icons/house.svg';
        case 'Watch': return '/assets_icons/watch.svg';
        default: return null;
    }
};

export default function AssetManagement({ user, onBack, isDark }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Authorization variables
    const userRole = typeof user === 'string' ? user : (user?.roleCode || user?.role || user?.type || '');
    const userEmail = typeof user === 'object' ? user?.email : '';
    const userId = user?.id || user?.employee_id;
    const userName = user?.name || user?.full_name || user?.first_name || '';
    
    const isPlatformAdmin = userEmail && typeof userEmail === 'string' && userEmail.toLowerCase() === 'admin@smartbms.com';
    const safeUserRole = (userRole || '').toString().toUpperCase();
    const hasAdminRole = ['SA', 'ADMIN', 'CEO', 'SUPERADMIN', 'PA', 'PLATFORM ADMIN', 'BM', 'IT', 'MM'].some(role => safeUserRole.includes(role) || safeUserRole === role);
    const canEdit = !user || (!userRole && !userEmail && !userId) || isPlatformAdmin || hasAdminRole;
    
    const [filters, setFilters] = useState({ status: 'All', category: 'All', personnel: 'All', search: '' });
    
    // UI Modal States
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [assetToDelete, setAssetToDelete] = useState(null); // New state for deletion
    
    // Department Drill-down States
    const [viewMode, setViewMode] = useState('table'); 
    const [richEmployees, setRichEmployees] = useState([]);
    const [selectedDept, setSelectedDept] = useState(null);
    const [selectedDeptEmployee, setSelectedDeptEmployee] = useState(null);

    const [selectedAsset, setSelectedAsset] = useState(null);
    const [assetTickets, setAssetTickets] = useState([]);
    const [isTicketsLoading, setIsTicketsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('info'); 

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
        const handlePopState = () => { if (onBackRef.current) onBackRef.current(); };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleBackClick = () => window.history.back();

    // Fix interface cutting: Lock body scroll when any modal is open
    useEffect(() => {
        const hasOpenModal = showAddModal || showEditModal || showScanner || selectedAsset || assetToDelete;
        if (hasOpenModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [showAddModal, showEditModal, showScanner, selectedAsset, assetToDelete]);

    const fetchDashboardData = async () => {
        try {
            const currentRoleHeader = userRole || (isPlatformAdmin ? 'PA' : 'SA');
            const response = await fetch(`${API}/api/assets/dashboard`, {
                headers: { 'x-user-role': currentRoleHeader }
            });
            if (!response.ok) throw new Error("Failed to fetch asset data");
            const result = await response.json();
            setData(result);

            // Fetch rich employee data for department drill-down
            if (canEdit) {
                try {
                    const empRes = await fetch(`${API}/api/employees`, { 
                        headers: { 
                            'x-user-role': currentRoleHeader, 
                            'x-org-id': String(user?.orgId || 1) 
                        } 
                    });
                    if (empRes.ok) {
                        const emps = await empRes.json();
                        setRichEmployees(emps);
                    }
                } catch (e) {
                    console.warn("Could not fetch rich employee data", e);
                }
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, [API, user]);

    // Fetch tickets when employee views their asset details
    useEffect(() => {
        if (selectedAsset && !canEdit) {
            const fetchAssetTickets = async () => {
                setIsTicketsLoading(true);
                try {
                    const response = await fetch(`${API}/api/tickets`, {
                        headers: { 
                            'x-user-role': user?.roleCode || 'EMP',
                            'x-user-id': String(userId) 
                        }
                    });
                    if (response.ok) {
                        const tickets = await response.json();
                        const related = tickets.filter(t => t.asset_id === selectedAsset.asset_id);
                        setAssetTickets(related);
                    }
                } catch(e) {
                    console.error("Failed to fetch tickets for asset");
                } finally {
                    setIsTicketsLoading(false);
                }
            };
            fetchAssetTickets();
            setActiveTab('info'); 
        }
    }, [selectedAsset, canEdit, API, userId, user]);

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
                        qrbox: (viewfinderWidth, viewfinderHeight) => {
                            const boxWidth = Math.min(viewfinderWidth * 0.8, 300); 
                            const boxHeight = 120; 
                            return { width: boxWidth, height: boxHeight };
                        }
                    },
                    async (decodedText) => {
                        if (html5QrCode && isScanning) {
                            isScanning = false;
                            try {
                                await html5QrCode.stop();
                                html5QrCode.clear();
                            } catch (e) {}
                        }
                        if (!isComponentMounted) return;
                        setFilters({ status: 'All', category: 'All', personnel: 'All', search: decodedText });
                        setShowScanner(false);
                        setTimeout(() => directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
                    },
                    (errorMessage) => { }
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
                            description: `Asset status manually updated to 'Under Maintenance'. Auto-generated ticket for tracking.`,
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

    const handleDeleteAsset = async () => {
        if (!assetToDelete) return;
        setIsSubmitting(true);
        try {
            const response = await fetch(`${API}/api/assets/${assetToDelete.asset_id}`, {
                method: 'DELETE',
                headers: { 'x-user-role': user?.roleCode || 'SA' }
            });
            if (!response.ok) throw new Error("Failed to delete asset");
            
            await fetchDashboardData();
            setAssetToDelete(null);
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

    if (loading) return (
        <div className={`w-full h-full min-h-[500px] flex flex-col items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
            <p className="text-sm font-bold tracking-widest uppercase opacity-50">Aggregating Telemetry...</p>
        </div>
    );

    if (error || !data) return (
        <div className="p-4 sm:p-8 text-red-500 font-bold bg-red-100 rounded-2xl m-4 sm:m-6">Error loading dashboard: {error}</div>
    );

    const visibleAssets = canEdit ? (data.assets || []) : (data.assets || []).filter(a => {
        if (userId && String(a.assigned_employee_id) === String(userId)) return true;
        if (userName && a.assigned_to && a.assigned_to.toLowerCase() === userName.toLowerCase()) return true;
        return false;
    });

    const visibleActivity = canEdit ? (data.activity || []) : (data.activity || []).filter(act => {
        return visibleAssets.some(va => va.asset_name === act.item);
    });

    const viewStats = {
        total: visibleAssets.length,
        active: visibleAssets.filter(a => a.status === 'active').length,
        maintenance: visibleAssets.filter(a => a.status === 'under_maintenance').length,
        inactive: visibleAssets.filter(a => ['inactive', 'disposed'].includes(a.status)).length,
        categories: [...new Set(visibleAssets.map(a => a.asset_type))].length,
        assigned: visibleAssets.filter(a => a.assigned_to).length
    };

    const viewDistribution = [
        { name: 'Active', value: viewStats.active, percent: viewStats.total ? Math.round((viewStats.active / viewStats.total) * 100) : 0, color: '#68d391' },
        { name: 'Maintenance', value: viewStats.maintenance, percent: viewStats.total ? Math.round((viewStats.maintenance / viewStats.total) * 100) : 0, color: '#f6ad55' },
        { name: 'Inactive', value: viewStats.inactive, percent: viewStats.total ? Math.round((viewStats.inactive / viewStats.total) * 100) : 0, color: '#fc8181' }
    ];

    const viewCategories = [...new Set(visibleAssets.map(a => a.asset_type))].map(name => ({ name }));

    const getFilteredAssets = () => {
        let result = visibleAssets;

        if (filters.status !== 'All') {
            if (filters.status === 'inactive') result = result.filter(a => ['inactive', 'disposed'].includes(a.status));
            else result = result.filter(a => a.status === filters.status);
        }
        
        if (filters.category !== 'All') result = result.filter(a => a.asset_type === filters.category);

        if (canEdit && filters.personnel !== 'All') {
            if (filters.personnel === 'Assigned') result = result.filter(a => a.assigned_to);
            else if (filters.personnel === 'Me') result = result.filter(a => a.assigned_to && a.assigned_to.includes(user?.name?.split(' ')[0] || ''));
            else if (filters.personnel === 'Unassigned') result = result.filter(a => !a.assigned_to);
            else result = result.filter(a => String(a.assigned_employee_id) === filters.personnel);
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
        <div className={`p-4 md:p-6 lg:p-8 font-sans ${isDark ? 'bg-[#0f1623] text-white' : 'bg-slate-50 text-slate-900'} rounded-2xl md:rounded-3xl min-h-screen overflow-x-hidden relative`}>
            
            {/* Header & Primary Actions */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 sm:mb-8 gap-4">
                <div className="w-full md:w-auto">
                    <button onClick={handleBackClick} className={`text-sm flex items-center mb-2 sm:mb-3 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                        <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                    </button>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2 sm:gap-3 flex-wrap">
                        {canEdit ? 'Asset Intelligence' : 'My Allocated Workspace'}
                        <span className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-widest whitespace-nowrap ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                            Live Feed
                        </span>
                    </h1>
                    <p className={`text-xs sm:text-sm mt-1.5 sm:mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {canEdit ? 'Comprehensive overview of organizational equipment and lifecycle.' : 'View the status and details of equipment assigned directly to you.'}
                    </p>
                </div>
                
                <div className="flex flex-wrap gap-2 sm:gap-3 w-full md:w-auto">
                    {canEdit && (
                        <>
                            <button 
                                onClick={() => setShowScanner(true)}
                                className={`flex-1 md:flex-none justify-center flex items-center px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 text-white' : 'border-slate-300 hover:bg-slate-50 text-slate-800'}`}
                            >
                                <ScanLine className="w-4 h-4 mr-2" /> Scan Tag
                            </button>
                            <button 
                                onClick={() => { generateBarcode(); setShowAddModal(true); }}
                                className="flex-1 md:flex-none justify-center flex items-center px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 transition-all"
                            >
                                <Plus className="w-4 h-4 mr-2" /> Add Asset
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Dashboard Grid - Conditional Render for Admin */}
            {canEdit && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mb-8 sm:mb-10">
                    <div className="lg:col-span-8 space-y-6 sm:space-y-8">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                            <MetricCard title="Total Assets" value={viewStats.total} icon={Box} colorTheme="lime" isDark={isDark} onClick={() => handleCardClick({ status: 'All', personnel: 'All', category: 'All', search: '' })} />
                            <MetricCard title="Active Systems" value={viewStats.active} icon={Activity} colorTheme="sky" isDark={isDark} onClick={() => handleCardClick({ status: 'active' })} />
                            <MetricCard title="Under Maintenance" value={viewStats.maintenance} icon={Wrench} colorTheme="purple" isDark={isDark} onClick={() => handleCardClick({ status: 'under_maintenance' })} />
                            <MetricCard title="Inactive / Disposed" value={viewStats.inactive} icon={PackageX} colorTheme="rose" isDark={isDark} onClick={() => handleCardClick({ status: 'inactive' })} />
                            <MetricCard title="Categories" value={viewStats.categories} icon={Layers} colorTheme="indigo" isDark={isDark} onClick={() => handleCardClick({ category: 'All' })} />
                            <MetricCard title="Assigned Personnel" value={viewStats.assigned} icon={Users} colorTheme="emerald" isDark={isDark} onClick={() => handleCardClick({ personnel: 'Assigned' })} />
                        </div>

                        <div>
                            <div className="flex justify-between items-center mb-3 sm:mb-4">
                                <h2 className="text-base sm:text-lg font-bold tracking-tight">Recent Activity</h2>
                            </div>
                            <div className={`rounded-2xl sm:rounded-3xl border overflow-hidden ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                                <div className="overflow-x-auto w-full scrollbar-thin">
                                    <table className="w-full text-xs sm:text-sm text-left min-w-[500px]">
                                        <thead className={`text-[9px] sm:text-[10px] uppercase font-black tracking-widest border-b whitespace-nowrap ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                                            <tr>
                                                <th className="px-4 sm:px-6 py-3 sm:py-4">Date</th>
                                                <th className="px-4 sm:px-6 py-3 sm:py-4">Action</th>
                                                <th className="px-4 sm:px-6 py-3 sm:py-4">Item</th>
                                                <th className="px-4 sm:px-6 py-3 sm:py-4">Remarks</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                            {visibleActivity.map((act) => (
                                                <tr key={act.lifecycle_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                                                    <td className={`px-4 sm:px-6 py-3 sm:py-4 font-medium whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{new Date(act.date).toLocaleDateString('en-GB')}</td>
                                                    <td className="px-4 sm:px-6 py-3 sm:py-4"><span className={`px-2 py-1 sm:px-2.5 sm:py-1.5 border rounded-md text-[8px] sm:text-[10px] font-bold uppercase tracking-wider ${formatStageColor(act.action)}`}>{act.action}</span></td>
                                                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-bold flex items-center gap-2 mt-1 truncate">
                                                        {(() => {
                                                            const iconPath = getAssetIconPath(act.asset_type);
                                                            if (iconPath) return <img src={iconPath} alt={act.asset_type} className="w-4 h-4 sm:w-5 sm:h-5 object-contain opacity-80 shrink-0" />;
                                                            return act.asset_type?.toLowerCase().includes('laptop') ? <Laptop className="w-3 h-3 sm:w-4 sm:h-4 opacity-50 shrink-0" /> : <Cpu className="w-3 h-3 sm:w-4 sm:h-4 opacity-50 shrink-0" />;
                                                        })()}
                                                        <span className="truncate">{act.item}</span>
                                                    </td>
                                                    <td className={`px-4 sm:px-6 py-3 sm:py-4 truncate max-w-[120px] sm:max-w-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{act.remarks}</td>
                                                </tr>
                                            ))}
                                            {visibleActivity.length === 0 && (
                                                <tr>
                                                    <td colSpan={4} className={`px-4 sm:px-6 py-6 sm:py-8 text-center font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                        No recent activity found.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4 space-y-6 sm:space-y-8">
                        <div className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl border flex flex-col items-center shadow-sm ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                            <h2 className="text-base sm:text-lg font-bold tracking-tight w-full mb-4 sm:mb-6 text-left">Assets by Status</h2>
                            <DonutChart data={viewDistribution} isDark={isDark} />
                            <div className="w-full mt-6 sm:mt-8 space-y-4 sm:space-y-5">
                                {viewDistribution.map(stat => (
                                    <div key={stat.name} className="cursor-pointer group" onClick={() => handleCardClick({ status: stat.name === 'Active' ? 'active' : stat.name === 'Maintenance' ? 'under_maintenance' : 'inactive' })}>
                                        <div className="flex justify-between text-[10px] sm:text-xs font-bold mb-1.5 sm:mb-2">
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
            )}

            {/* Directory / Grid Filter Section */}
            <div ref={directoryRef} className={`scroll-mt-6 sm:scroll-mt-8 mb-4 sm:mb-6 bg-transparent ${canEdit ? 'border-t' : ''} border-b py-4 sm:py-6 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 sm:gap-6">
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                            <Database className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                            <div>
                                <h2 className="text-lg sm:text-xl font-black tracking-tight">{canEdit ? 'Master Directory' : 'My Hardware Inventory'}</h2>
                                <p className={`text-[10px] sm:text-xs mt-0.5 sm:mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{canEdit ? 'Refined filtering logic applied.' : 'Showing assets officially allocated to your profile.'}</p>
                            </div>
                        </div>
                        {canEdit && (
                            <div className={`inline-flex rounded-lg border p-1 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                <button onClick={() => setViewMode('table')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                                    <List className="w-3.5 h-3.5" /> Table List
                                </button>
                                <button onClick={() => setViewMode('department')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'department' ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                                    <Network className="w-3.5 h-3.5" /> Dept. Explorer
                                </button>
                            </div>
                        )}
                    </div>
                    
                    {(!canEdit || viewMode === 'table') && (
                        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
                            <div className={`flex items-center border rounded-xl px-3 py-2 w-full sm:flex-1 sm:min-w-[200px] lg:max-w-sm ${isDark ? 'bg-slate-900/50 border-slate-700 focus-within:border-blue-500' : 'bg-white border-slate-300 focus-within:border-blue-500'}`}>
                                <Search className={`w-4 h-4 mr-2 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                <input 
                                    type="text" placeholder="Search name or ID..." 
                                    value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})}
                                    className="bg-transparent border-none outline-none text-xs sm:text-sm w-full font-medium text-inherit"
                                />
                                {filters.search && <X className="w-4 h-4 shrink-0 cursor-pointer opacity-50" onClick={() => setFilters({...filters, search: ''})} />}
                            </div>
                            
                            <div className="flex flex-row w-full sm:w-auto gap-2 sm:gap-3">
                                <select 
                                    value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}
                                    className={`flex-1 sm:flex-none px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold border outline-none appearance-none cursor-pointer truncate ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                                >
                                    <option value="All">All Statuses</option>
                                    <option value="active">Active</option>
                                    <option value="under_maintenance">Maintenance</option>
                                    <option value="inactive">Inactive</option>
                                </select>

                                {canEdit && (
                                    <select 
                                        value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}
                                        className={`flex-1 sm:flex-none px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold border outline-none appearance-none cursor-pointer truncate ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                        <option value="All">All Categories</option>
                                        {viewCategories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                    </select>
                                )}
                            </div>

                            {canEdit && (
                                <div className="relative w-full sm:w-auto">
                                    <select 
                                        value={filters.personnel} onChange={e => setFilters({...filters, personnel: e.target.value})}
                                        className={`w-full pl-8 sm:pl-10 pr-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold border outline-none appearance-none cursor-pointer truncate ${filters.personnel !== 'All' ? 'border-blue-500 text-blue-500 bg-blue-50 dark:bg-blue-500/10 dark:border-blue-500/50' : isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                        <option value="All">Everyone's Assets</option>
                                        <option value="Assigned">All Assigned</option>
                                        <option value="Unassigned">Storage</option>
                                        <optgroup label="Specific Employee">
                                            {data.employees?.map(emp => (
                                                <option key={emp.employee_id} value={emp.employee_id.toString()}>
                                                    {emp.full_name}
                                                </option>
                                            ))}
                                        </optgroup>
                                    </select>
                                    <UserCircle className={`w-3.5 h-3.5 sm:w-4 sm:h-4 absolute left-3 top-1/2 -translate-y-1/2 shrink-0 ${filters.personnel !== 'All' ? 'text-blue-500' : 'opacity-50'}`} />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {canEdit ? (
                viewMode === 'table' ? (
                    // --- ADMIN VIEW (TABLE) ---
                    <div className={`rounded-2xl sm:rounded-3xl border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                        <div className="overflow-x-auto w-full scrollbar-thin">
                            <table className="w-full text-xs sm:text-sm text-left min-w-[900px]">
                                <thead className={`text-[9px] sm:text-[10px] uppercase font-black tracking-widest border-b whitespace-nowrap ${isDark ? 'text-slate-500 border-slate-800 bg-slate-900' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
                                    <tr>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4">ID / Tag</th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4">Item Details</th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4">Assigned Owner</th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4">Location</th>
                                        <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                    {getFilteredAssets().map((asset) => (
                                        <tr key={asset.asset_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                                            <td className="px-4 sm:px-6 py-3 sm:py-4">
                                                <div className="flex flex-col w-28 sm:w-32">
                                                    {asset.serial_number ? (
                                                        <VisualBarcode value={asset.serial_number} />
                                                    ) : (
                                                        <span className={`font-mono text-[10px] sm:text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>#{asset.asset_id}</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 sm:px-6 py-3 sm:py-4">
                                                <div className="flex items-center gap-2 sm:gap-3">
                                                    <div className={`flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg sm:rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                                        {(() => {
                                                            const iconPath = getAssetIconPath(asset.asset_type);
                                                            if (iconPath) return <img src={iconPath} alt={asset.asset_type} className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />;
                                                            return asset.asset_type?.toLowerCase().includes('laptop') ? <Laptop className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" /> : <Cpu className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />;
                                                        })()}
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className={`font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{asset.asset_name}</span>
                                                        <span className={`text-[8px] sm:text-[10px] font-bold uppercase tracking-wider mt-0.5 sm:mt-1 truncate ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{asset.asset_type}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 sm:px-6 py-3 sm:py-4">
                                                <span className={`px-2 py-1 sm:px-2.5 sm:py-1.5 border rounded-md text-[8px] sm:text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${formatStatusColor(asset.status)}`}>
                                                    {asset.status.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td className="px-4 sm:px-6 py-3 sm:py-4">
                                                <div className="flex items-center gap-1.5 sm:gap-2">
                                                    <div className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 rounded-full flex items-center justify-center font-bold text-[9px] sm:text-[10px] ${asset.assigned_to ? 'bg-blue-500 text-white' : (isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-400')}`}>
                                                        {asset.assigned_to ? asset.assigned_to.charAt(0) : '?'}
                                                    </div>
                                                    <span className={`font-medium truncate max-w-[100px] sm:max-w-[150px] ${!asset.assigned_to && (isDark ? 'text-slate-500 italic' : 'text-slate-400 italic')}`}>
                                                        {asset.assigned_to || 'Unassigned'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className={`px-4 sm:px-6 py-3 sm:py-4 font-medium truncate max-w-[100px] sm:max-w-[150px] ${!asset.room_name && (isDark ? 'text-slate-500 italic' : 'text-slate-400 italic')}`}>
                                                {asset.room_name || 'Storage'}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button 
                                                        onClick={() => openEditModal(asset)} 
                                                        className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl border transition-colors inline-flex ${isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 hover:text-blue-400' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:text-blue-600'}`}
                                                        title="Edit Asset"
                                                    >
                                                        <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => setAssetToDelete(asset)} 
                                                        className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl border transition-colors inline-flex ${isDark ? 'border-red-900/50 bg-red-900/20 text-red-400 hover:bg-red-900/40 hover:text-red-300' : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700'}`}
                                                        title="Delete Asset"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {getFilteredAssets().length === 0 && (
                                        <tr>
                                            <td colSpan={6} className={`px-4 sm:px-6 py-12 sm:py-16 text-center font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                <div className="flex flex-col items-center justify-center">
                                                    <Search className="w-6 h-6 sm:w-8 sm:h-8 mb-2 sm:mb-3 opacity-20" />
                                                    No assets matched your specific filter criteria.
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    // --- ADMIN VIEW (DEPARTMENT DRILL-DOWN) ---
                    <div className={`rounded-2xl sm:rounded-3xl border p-4 sm:p-6 md:p-8 min-h-[400px] ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
                        {(() => {
                            // Aggregate departments logic
                            const deptMap = {};
                            richEmployees.forEach(emp => {
                                const dept = emp.department_name || 'Unassigned / Storage';
                                if (!deptMap[dept]) deptMap[dept] = { name: dept, employees: [], assetCount: 0 };
                                deptMap[dept].employees.push(emp);
                                const empAssets = data.assets.filter(a => String(a.assigned_employee_id) === String(emp.employee_id));
                                deptMap[dept].assetCount += empAssets.length;
                            });
                            const departmentsList = Object.values(deptMap).sort((a,b) => a.name.localeCompare(b.name));

                            return (
                                <div className="space-y-6">
                                    <div className={`flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                        <button onClick={() => { setSelectedDept(null); setSelectedDeptEmployee(null); }} className={`transition-colors flex items-center gap-1 hover:text-blue-500 ${!selectedDept ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                                            <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Departments
                                        </button>
                                        {selectedDept && (
                                            <>
                                                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-40 shrink-0" />
                                                <button onClick={() => setSelectedDeptEmployee(null)} className={`transition-colors flex items-center gap-1 hover:text-blue-500 ${!selectedDeptEmployee ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                                                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {selectedDept}
                                                </button>
                                            </>
                                        )}
                                        {selectedDeptEmployee && (
                                            <>
                                                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-40 shrink-0" />
                                                <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                                    <UserCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {selectedDeptEmployee.first_name} {selectedDeptEmployee.last_name}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    {!selectedDept && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in">
                                            {departmentsList.map(dept => (
                                                <div key={dept.name} onClick={() => setSelectedDept(dept.name)} className={`p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg group ${isDark ? 'bg-slate-900 border-slate-700 hover:border-blue-500/50 shadow-black' : 'bg-slate-50 border-slate-200 hover:border-blue-400 shadow-slate-200/50'}`}>
                                                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl mb-3 sm:mb-4 flex items-center justify-center transition-colors ${isDark ? 'bg-slate-800 text-blue-400 group-hover:bg-blue-500/20' : 'bg-white text-blue-600 shadow-sm group-hover:bg-blue-50'}`}>
                                                        <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
                                                    </div>
                                                    <h3 className={`font-black text-sm sm:text-base truncate mb-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{dept.name}</h3>
                                                    <div className="flex items-center gap-3 text-[10px] sm:text-xs font-bold opacity-70">
                                                        <span className="flex items-center gap-1 bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md"><Users className="w-3 h-3" /> {dept.employees.length} Staff</span>
                                                        <span className="flex items-center gap-1 bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md"><Laptop className="w-3 h-3" /> {dept.assetCount} Assets</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {selectedDept && !selectedDeptEmployee && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-in fade-in slide-in-from-right-4">
                                            {deptMap[selectedDept]?.employees.map(emp => {
                                                const empAssets = data.assets.filter(a => String(a.assigned_employee_id) === String(emp.employee_id));
                                                return (
                                                    <div key={emp.employee_id} onClick={() => setSelectedDeptEmployee(emp)} className={`flex items-center p-3 sm:p-4 rounded-2xl border cursor-pointer transition-all hover:scale-[1.02] hover:shadow-md ${isDark ? 'bg-slate-800 border-slate-700 hover:border-blue-500/50 shadow-black/30' : 'bg-white border-slate-200 hover:border-blue-400 shadow-sm'}`}>
                                                        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-black text-sm sm:text-lg mr-3 sm:mr-4 shrink-0 ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                                            {emp.first_name.charAt(0)}{emp.last_name ? emp.last_name.charAt(0) : ''}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h4 className={`font-bold truncate text-xs sm:text-sm mb-0.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{emp.first_name} {emp.last_name}</h4>
                                                            <p className={`text-[9px] sm:text-[10px] uppercase tracking-wider font-bold truncate ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{emp.designation || 'Employee'}</p>
                                                        </div>
                                                        <div className={`flex flex-col items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-xl shrink-0 ml-2 ${empAssets.length > 0 ? (isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-50 text-blue-600') : (isDark ? 'bg-slate-900 text-slate-600' : 'bg-slate-50 text-slate-400')}`}>
                                                            <span className="text-xs sm:text-sm font-black">{empAssets.length}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {selectedDeptEmployee && (
                                        <div className="animate-in fade-in slide-in-from-right-4">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                                {(() => {
                                                    const empAssets = data.assets.filter(a => String(a.assigned_employee_id) === String(selectedDeptEmployee.employee_id));
                                                    if (empAssets.length === 0) return (
                                                        <div className={`col-span-full py-12 text-center rounded-2xl border border-dashed ${isDark ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
                                                            <PackageX className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-3 opacity-50" />
                                                            <p className="font-bold text-xs sm:text-sm">No hardware currently allocated to {selectedDeptEmployee.first_name}.</p>
                                                        </div>
                                                    );
                                                    return empAssets.map(asset => (
                                                        <div key={asset.asset_id} onClick={() => openEditModal(asset)} className={`p-4 sm:p-5 rounded-2xl border relative group cursor-pointer transition-all hover:-translate-y-1 shadow-sm ${isDark ? 'bg-slate-900 border-slate-700 hover:border-blue-500/50' : 'bg-slate-50 border-slate-200 hover:border-blue-400'}`}>
                                                            <div className="flex justify-between items-start mb-3 sm:mb-4">
                                                                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border shadow-sm ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                                                                    {(() => {
                                                                        const iconPath = getAssetIconPath(asset.asset_type);
                                                                        if (iconPath) return <img src={iconPath} alt={asset.asset_type} className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />;
                                                                        return <Box className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />;
                                                                    })()}
                                                                </div>
                                                                <span className={`px-2 py-1 border rounded-md text-[8px] sm:text-[9px] font-bold uppercase tracking-wider ${formatStatusColor(asset.status)}`}>
                                                                    {asset.status.replace('_', ' ')}
                                                                </span>
                                                            </div>
                                                            <h4 className={`font-black truncate text-sm sm:text-base mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{asset.asset_name}</h4>
                                                            <p className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2.5 sm:mb-3 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{asset.asset_type}</p>
                                                            {asset.serial_number ? (
                                                                <div className="scale-90 origin-left"><VisualBarcode value={asset.serial_number} /></div>
                                                            ) : (
                                                                <span className="font-mono text-[10px] sm:text-xs opacity-50">#{asset.asset_id}</span>
                                                            )}
                                                            <button className={`absolute top-3 right-3 sm:top-4 sm:right-4 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity ${isDark ? 'bg-slate-800 text-blue-400' : 'bg-white text-blue-600 shadow-sm'}`}>
                                                                <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                                            </button>
                                                        </div>
                                                    ));
                                                })()}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </div>
                )
            ) : (
                // --- EMPLOYEE VIEW (CARD GRID) ---
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {getFilteredAssets().map((asset) => {
                        const iconPath = getAssetIconPath(asset.asset_type);
                        return (
                            <div 
                                key={asset.asset_id} 
                                onClick={() => setSelectedAsset(asset)}
                                className={`group relative rounded-2xl sm:rounded-3xl p-5 sm:p-6 cursor-pointer border overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isDark ? 'bg-slate-900 border-slate-800 shadow-black/40' : 'bg-white border-slate-200 shadow-slate-200/50'}`}
                            >
                                <div className={`absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-10 group-hover:opacity-20 transition-opacity blur-2xl ${asset.status === 'active' ? 'bg-emerald-500' : asset.status === 'under_maintenance' ? 'bg-amber-500' : 'bg-rose-500'}`}></div>

                                <div className="flex flex-col items-center justify-center mb-4 sm:mb-6 pt-2 sm:pt-4">
                                    <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 flex items-center justify-center relative drop-shadow-xl group-hover:scale-110 transition-transform duration-500">
                                        {iconPath ? (
                                            <img src={iconPath} alt={asset.asset_type} className="w-full h-full object-contain filter" />
                                        ) : (
                                            <Box className={`w-12 h-12 sm:w-16 sm:h-16 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                                        )}
                                    </div>
                                    <span className={`mt-4 sm:mt-5 text-[9px] sm:text-[11px] font-black tracking-[0.2em] uppercase truncate w-full text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                        {asset.asset_type}
                                    </span>
                                </div>

                                <div className="text-center w-full">
                                    <h3 className={`text-base sm:text-lg font-bold truncate px-1 sm:px-2 transition-colors ${isDark ? 'text-white group-hover:text-blue-400' : 'text-slate-900 group-hover:text-blue-600'}`}>
                                        {asset.asset_name}
                                    </h3>
                                    <div className="flex justify-center mt-2 sm:mt-3">
                                        <span className={`px-2 py-1 sm:px-3 sm:py-1 border rounded-md text-[8px] sm:text-[10px] font-bold uppercase tracking-wider ${formatStatusColor(asset.status)}`}>
                                            {asset.status.replace('_', ' ')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                    {getFilteredAssets().length === 0 && (
                        <div className={`col-span-full py-16 sm:py-20 rounded-2xl sm:rounded-3xl border flex flex-col items-center justify-center text-center px-4 ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-500' : 'bg-white border-slate-200 text-slate-400'}`}>
                            <Laptop className="w-10 h-10 sm:w-12 sm:h-12 mb-3 sm:mb-4 opacity-20" />
                            <p className="font-bold text-base sm:text-lg">No Assets Allocated</p>
                            <p className="text-xs sm:text-sm mt-1 max-w-sm sm:max-w-md">There is currently no hardware officially assigned to your profile. If you recently requested equipment, please wait for IT to dispatch it.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Employee Detailed Asset View Modal - Responsive Fix */}
            {selectedAsset && !canEdit && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md p-2 sm:p-4 overflow-hidden animate-in fade-in duration-300" onClick={() => setSelectedAsset(null)}>
                    <div className={`w-full max-w-5xl max-h-[95dvh] md:max-h-[85dvh] flex flex-col rounded-2xl sm:rounded-[2rem] shadow-2xl relative border overflow-hidden animate-in zoom-in-95 ${isDark ? 'bg-[#0f1623] border-slate-800' : 'bg-white border-slate-200'}`} onClick={e => e.stopPropagation()}>
                        
                        <div className={`flex items-center justify-between p-4 sm:p-6 md:px-8 border-b shrink-0 ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'}`}>
                            <div className="min-w-0 flex-1 pr-4">
                                <h2 className={`text-lg sm:text-xl md:text-2xl font-black truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedAsset.asset_name}</h2>
                                <p className={`text-[9px] sm:text-[10px] md:text-xs font-bold uppercase tracking-wider mt-0.5 sm:mt-1 truncate ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{selectedAsset.asset_type}</p>
                            </div>
                            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                                <span className={`hidden sm:inline-flex px-2 py-1 sm:px-3 sm:py-1 border rounded-md text-[8px] sm:text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${formatStatusColor(selectedAsset.status)}`}>
                                    {selectedAsset.status.replace('_', ' ')}
                                </span>
                                <button onClick={() => setSelectedAsset(null)} className={`p-2 sm:p-2.5 rounded-full transition-all active:scale-95 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-200 text-slate-600 hover:text-black hover:bg-slate-300'}`}>
                                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Responsive content area */}
                        <div className="flex flex-col md:flex-row flex-1 overflow-y-auto md:overflow-hidden min-h-0">
                            
                            {/* Left Panel */}
                            <div className={`w-full md:w-1/3 lg:w-1/4 p-4 sm:p-6 flex flex-row md:flex-col items-center border-b md:border-b-0 md:border-r shrink-0 md:overflow-y-auto scrollbar-thin ${isDark ? 'border-slate-800 bg-slate-900/20' : 'border-slate-100 bg-white'}`}>
                                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 lg:w-40 lg:h-40 flex items-center justify-center drop-shadow-2xl mb-0 md:mb-6 shrink-0 mr-4 md:mr-0">
                                    {getAssetIconPath(selectedAsset.asset_type) ? (
                                        <img src={getAssetIconPath(selectedAsset.asset_type)} alt={selectedAsset.asset_type} className="w-full h-full object-contain filter drop-shadow-xl" />
                                    ) : (
                                        <Box className={`w-12 h-12 md:w-20 md:h-20 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
                                    )}
                                </div>

                                <div className="w-full space-y-2 md:space-y-4 flex-1 min-w-0">
                                    <div className={`p-2 sm:p-3 md:p-4 rounded-xl border flex flex-col items-center justify-center min-w-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                        <p className={`hidden md:block text-[9px] md:text-[10px] font-bold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Hardware Identity</p>
                                        {selectedAsset.serial_number ? (
                                            <div className="w-full flex justify-center"><VisualBarcode value={selectedAsset.serial_number} /></div>
                                        ) : (
                                            <span className={`font-mono text-[9px] sm:text-[10px] md:text-xs text-center truncate w-full ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No physical tag assigned. ID: #{selectedAsset.asset_id}</span>
                                        )}
                                        <span className={`md:hidden mt-1.5 px-2 py-0.5 border rounded-md text-[8px] font-bold uppercase tracking-wider w-fit ${formatStatusColor(selectedAsset.status)}`}>
                                            {selectedAsset.status.replace('_', ' ')}
                                        </span>
                                    </div>

                                    <div className={`text-[10px] sm:text-xs md:text-sm space-y-2 hidden md:block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                        <div className={`flex flex-col border-b pb-1.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                            <span className="font-semibold opacity-70 text-[9px]">Category</span>
                                            <span className="font-bold truncate">{selectedAsset.asset_type}</span>
                                        </div>
                                        <div className={`flex flex-col border-b pb-1.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                            <span className="font-semibold opacity-70 text-[9px]">Purchase Date</span>
                                            <span className="font-bold">{selectedAsset.purchase_date ? new Date(selectedAsset.purchase_date).toLocaleDateString('en-GB') : 'N/A'}</span>
                                        </div>
                                        <div className="flex flex-col pb-1">
                                            <span className="font-semibold opacity-70 text-[9px]">Location</span>
                                            <span className="font-bold truncate">{selectedAsset.room_name || 'With Assignee'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Panel (Tabs) */}
                            <div className="flex-1 flex flex-col bg-transparent md:overflow-hidden min-w-0">
                                <div className={`flex px-4 sm:px-6 md:px-8 pt-4 md:pt-6 gap-4 md:gap-6 border-b shrink-0 overflow-x-auto scrollbar-hide whitespace-nowrap w-full ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                    <button onClick={() => setActiveTab('info')} className={`pb-3 md:pb-4 font-bold text-xs sm:text-sm tracking-wide transition-colors relative shrink-0 ${activeTab === 'info' ? (isDark ? 'text-blue-400' : 'text-blue-600') : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-slate-800')}`}>
                                        <span className="flex items-center gap-1.5 sm:gap-2"><Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Overview</span>
                                        {activeTab === 'info' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-t-full"></div>}
                                    </button>
                                    <button onClick={() => setActiveTab('history')} className={`pb-3 md:pb-4 font-bold text-xs sm:text-sm tracking-wide transition-colors relative shrink-0 ${activeTab === 'history' ? (isDark ? 'text-blue-400' : 'text-blue-600') : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-slate-800')}`}>
                                        <span className="flex items-center gap-1.5 sm:gap-2"><History className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Lifecycle</span>
                                        {activeTab === 'history' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-t-full"></div>}
                                    </button>
                                    <button onClick={() => setActiveTab('tickets')} className={`pb-3 md:pb-4 font-bold text-xs sm:text-sm tracking-wide transition-colors relative shrink-0 ${activeTab === 'tickets' ? (isDark ? 'text-blue-400' : 'text-blue-600') : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-slate-800')}`}>
                                        <span className="flex items-center gap-1.5 sm:gap-2"><Ticket className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Tickets</span>
                                        {activeTab === 'tickets' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-t-full"></div>}
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 scrollbar-thin">
                                    {activeTab === 'info' && (
                                        <div className="space-y-4 sm:space-y-6 animate-in fade-in">
                                            {/* Mobile Extra Details */}
                                            <div className={`md:hidden p-3 rounded-xl border mb-2 space-y-1.5 text-[10px] sm:text-xs ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                                                <div className={`flex justify-between border-b pb-1.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                                    <span className="font-semibold opacity-70">Category</span><span className="font-bold">{selectedAsset.asset_type}</span>
                                                </div>
                                                <div className={`flex justify-between border-b pb-1.5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                                    <span className="font-semibold opacity-70">Purchase Date</span><span className="font-bold">{selectedAsset.purchase_date ? new Date(selectedAsset.purchase_date).toLocaleDateString('en-GB') : 'N/A'}</span>
                                                </div>
                                                <div className="flex justify-between pb-0.5">
                                                    <span className="font-semibold opacity-70">Location</span><span className="font-bold">{selectedAsset.room_name || 'With Assignee'}</span>
                                                </div>
                                            </div>

                                            <h3 className={`text-base sm:text-lg font-bold mb-2 sm:mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Equipment Summary</h3>
                                            <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                This {selectedAsset.asset_type.toLowerCase()} is officially allocated to you. Please ensure proper care and notify the IT or Facilities department via the Support module if you encounter any technical defects.
                                            </p>
                                            
                                            <div className="mt-6 sm:mt-8 p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                                                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-500 shrink-0" />
                                                <div className="text-[10px] sm:text-xs md:text-sm">
                                                    <span className="font-bold text-indigo-500 dark:text-indigo-400 block mb-0.5">Having an issue with this device?</span>
                                                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>Use the Operations & Support module to raise a new maintenance ticket directly against this asset.</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {activeTab === 'history' && (
                                        <div className={`relative pl-5 sm:pl-6 md:pl-8 border-l-2 ${isDark ? 'border-slate-800' : 'border-slate-200'} space-y-6 sm:space-y-8 animate-in fade-in`}>
                                            {data.activity.filter(a => a.item === selectedAsset.asset_name).length > 0 ? (
                                                data.activity.filter(a => a.item === selectedAsset.asset_name).map((act, i) => (
                                                    <div key={act.lifecycle_id} className="relative">
                                                        <div className={`absolute -left-[27px] sm:-left-[31px] md:-left-[41px] p-1 md:p-1.5 rounded-full ring-4 ${isDark ? 'bg-slate-900 ring-slate-900' : 'bg-white ring-white'}`}>
                                                            <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${act.action.toLowerCase().includes('maintenance') ? 'bg-amber-500' : 'bg-blue-500'}`}></div>
                                                        </div>
                                                        <span className={`text-[10px] sm:text-xs font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'} flex items-center mb-1`}><Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-1" /> {new Date(act.date).toLocaleDateString('en-GB')}</span>
                                                        <h4 className={`text-xs sm:text-sm font-black uppercase tracking-wider mb-1.5 sm:mb-2 ${formatStageColor(act.action).split(' ')[0]}`}>{act.action}</h4>
                                                        <p className={`text-[10px] sm:text-xs md:text-sm p-3 sm:p-4 rounded-xl border shadow-sm leading-relaxed ${isDark ? 'text-slate-300 bg-slate-800/50 border-slate-700' : 'text-slate-700 bg-slate-50 border-slate-200'}`}>{act.remarks}</p>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className={`italic text-[10px] sm:text-xs md:text-sm py-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No lifecycle history available for this asset.</p>
                                            )}
                                        </div>
                                    )}

                                    {activeTab === 'tickets' && (
                                        <div className="space-y-3 sm:space-y-4 animate-in fade-in">
                                            {isTicketsLoading ? (
                                                <div className="flex flex-col items-center justify-center py-8 sm:py-10">
                                                    <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-blue-500 mb-2 sm:mb-3" />
                                                    <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest">Searching Records...</span>
                                                </div>
                                            ) : assetTickets.length > 0 ? (
                                                assetTickets.map(ticket => (
                                                    <div key={ticket.ticket_id} className={`p-4 sm:p-5 rounded-xl sm:rounded-2xl border flex flex-col gap-2 sm:gap-3 ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-white border-slate-200 shadow-sm'}`}>
                                                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4">
                                                            <h4 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{ticket.title}</h4>
                                                            <span className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[8px] sm:text-[10px] font-bold uppercase tracking-wider border shrink-0 ${ticket.status === 'resolved' || ticket.status === 'closed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
                                                                {ticket.status}
                                                            </span>
                                                        </div>
                                                        <p className={`text-[10px] sm:text-xs line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{ticket.description}</p>
                                                        <div className={`flex justify-between items-center text-[8px] sm:text-[10px] font-bold pt-1.5 sm:pt-2 border-t ${isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                                                            <span>Priority: <span className={ticket.priority === 'high' || ticket.priority === 'critical' ? 'text-rose-500' : 'text-current uppercase'}>{ticket.priority.toUpperCase()}</span></span>
                                                            <span>Logged: {new Date(ticket.created_at).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center py-8 sm:py-12">
                                                    <ShieldCheck className="w-10 h-10 sm:w-12 sm:h-12 mx-auto text-emerald-500 mb-3 sm:mb-4 opacity-50" />
                                                    <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Zero Incidents Logged</h3>
                                                    <p className={`text-[10px] sm:text-xs md:text-sm mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>This device has a perfectly clean operational record.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Scanner Modal overlay */}
            {showScanner && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-hidden">
                    <div className={`w-full max-w-lg p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-2xl relative flex flex-col items-center my-4 ${isDark ? 'bg-[#0f1623] border border-slate-800' : 'bg-white'}`}>
                        <button onClick={() => setShowScanner(false)} className={`absolute top-3 right-3 sm:top-4 sm:right-4 p-1.5 sm:p-2 rounded-full z-20 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                            <X className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        
                        <div className={`p-2 sm:p-3 rounded-full mb-2 sm:mb-3 ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                            <ScanLine className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        
                        <h2 className="text-lg sm:text-xl font-black mb-1 sm:mb-2 text-center w-full" style={{ color: isDark ? 'white' : 'black' }}>
                            Scan Asset Tag
                        </h2>
                        <p className={`text-[10px] sm:text-xs md:text-sm mb-4 sm:mb-6 text-center px-2 sm:px-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Align the physical barcode horizontally within the frame below to instantly retrieve the asset profile.
                        </p>
                        
                        <div className="w-full relative rounded-xl sm:rounded-2xl overflow-hidden bg-black flex flex-col items-center justify-center min-h-[200px] sm:min-h-[250px] max-h-[50vh] border-2 sm:border-4 border-slate-800 shadow-inner">
                            <div id="qr-reader" className="w-full h-full flex flex-col items-center justify-center"></div>

                            {isCameraLoading && !scannerError && (
                                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm text-white">
                                    <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 mb-2 sm:mb-3 animate-spin text-indigo-500" />
                                    <span className="text-[10px] sm:text-sm font-bold tracking-widest uppercase">Initializing Optics...</span>
                                </div>
                            )}

                            {scannerError && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-4 sm:p-6 text-center">
                                    <AlertCircle className="w-8 h-8 sm:w-10 sm:h-10 mb-2 sm:mb-3 text-red-500" />
                                    <span className="text-red-500 text-xs sm:text-sm font-bold leading-relaxed">{scannerError}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Delete Confirmation Modal (Admin Only) */}
            {canEdit && assetToDelete && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-hidden animate-in fade-in">
                    <div className={`w-full max-w-md p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-2xl relative ${isDark ? 'bg-[#0f1623] border border-slate-800' : 'bg-white'}`}>
                        <div className="flex flex-col items-center text-center">
                            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                                <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-500" />
                            </div>
                            <h2 className={`text-lg sm:text-xl font-black mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Delete Asset?</h2>
                            <p className={`text-xs sm:text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Are you sure you want to permanently delete <strong>{assetToDelete.asset_name}</strong>? This action will remove it from the directory and cannot be undone.
                            </p>
                            <div className="flex w-full gap-3">
                                <button 
                                    onClick={() => setAssetToDelete(null)}
                                    disabled={isSubmitting}
                                    className={`flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleDeleteAsset}
                                    disabled={isSubmitting}
                                    className="flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-red-600 hover:bg-red-700 transition-colors flex justify-center items-center"
                                >
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Yes, Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Add Asset Modal (Admin Only) */}
            {canEdit && showAddModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden">
                    <div className={`w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-[2rem] shadow-2xl relative ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                        <div className={`flex items-center justify-between p-4 sm:p-6 md:p-8 pb-3 sm:pb-4 md:pb-5 shrink-0 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            <div className="min-w-0 pr-4">
                                <h2 className="text-lg sm:text-xl md:text-2xl font-black mb-0.5 sm:mb-1 truncate">Register New Asset</h2>
                                <p className={`text-[9px] sm:text-xs md:text-sm truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Enter equipment details and generate a physical tag identity.</p>
                            </div>
                            <button onClick={() => setShowAddModal(false)} className={`p-1.5 sm:p-2 rounded-full transition-colors shrink-0 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 scrollbar-thin">
                            <form onSubmit={handleAddAsset} className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Asset Name / Model *</label>
                                        <input required type="text" value={formData.asset_name} onChange={e => setFormData({...formData, asset_name: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none transition-colors ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="e.g., MacBook Pro M3" />
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Category *</label>
                                        <select required value={formData.asset_type} onChange={e => setFormData({...formData, asset_type: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="Laptop">Laptop</option>
                                            <option value="Mobile Phone">Mobile Phone</option>
                                            <option value="Desktop">Desktop</option>
                                            <option value="Server">Server</option>
                                            <option value="Monitor">Monitor</option>
                                            <option value="Keyboard">Keyboard</option>
                                            <option value="Mouse">Mouse</option>
                                            <option value="Printer">Printer</option>
                                            <option value="CCTV Camera">CCTV Camera</option>
                                            <option value="Projector">Projector</option>
                                            <option value="Car">Car</option>
                                            <option value="ID Card">ID Card</option>
                                            <option value="Bus">Bus</option>
                                            <option value="Keys">Keys</option>
                                            <option value="House">House</option>
                                            <option value="Watch">Watch</option>
                                            <option value="Other">Other Equipment</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Initial Status</label>
                                        <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="active">Active (Ready to Deploy)</option>
                                            <option value="under_maintenance">Needs Setup/Maintenance</option>
                                            <option value="inactive">Storage / Inactive</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Assign To Personnel</label>
                                        <select value={formData.assigned_employee_id} onChange={e => setFormData({...formData, assigned_employee_id: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="">-- Leave Unassigned --</option>
                                            {data.employees?.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Assign Room</label>
                                        <select value={formData.room_id} onChange={e => setFormData({...formData, room_id: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="">-- No Room / Storage --</option>
                                            {data.rooms?.map(rm => <option key={rm.room_id} value={rm.room_id}>{rm.room_name}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div className={`mt-6 p-4 sm:p-6 rounded-xl sm:rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                    <div className="flex justify-between items-start sm:items-center mb-3 sm:mb-4 gap-2">
                                        <div className="min-w-0">
                                            <h3 className="text-xs sm:text-sm font-bold flex items-center truncate"><QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2 shrink-0" /> Asset Tag Identity</h3>
                                            <p className={`text-[9px] sm:text-[10px] md:text-xs mt-0.5 sm:mt-1 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This unique ID acts as the physical barcode payload.</p>
                                        </div>
                                        <button type="button" onClick={generateBarcode} className="text-[10px] sm:text-xs font-bold text-blue-500 hover:underline shrink-0">Regenerate</button>
                                    </div>
                                    <div className={`flex flex-col items-center justify-center p-4 sm:p-6 rounded-xl border border-dashed overflow-hidden min-h-[120px] ${isDark ? 'bg-[#0f172a] border-slate-700' : 'bg-white border-slate-300'}`}>
                                        {formData.serial_number ? (
                                            <VisualBarcode value={formData.serial_number} />
                                        ) : (
                                            <span className="text-xs sm:text-sm font-bold text-slate-400">Click Regenerate to create ID</span>
                                        )}
                                    </div>
                                </div>

                                <button type="submit" disabled={isSubmitting} className={`w-full py-3 sm:py-4 mt-4 sm:mt-6 rounded-xl font-black uppercase tracking-widest text-[10px] sm:text-xs md:text-sm flex items-center justify-center transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-500/20'}`}>
                                    {isSubmitting ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : 'Register Asset & Generate Tag'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Edit Asset Modal (Admin Only) */}
            {canEdit && showEditModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden">
                    <div className={`w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-[2rem] shadow-2xl relative ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                        <div className={`flex items-center justify-between p-4 sm:p-6 md:p-8 pb-3 sm:pb-4 md:pb-5 shrink-0 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            <div className="min-w-0 pr-4">
                                <h2 className="text-lg sm:text-xl md:text-2xl font-black mb-0.5 sm:mb-1 truncate">Edit Asset Details</h2>
                                <p className={`text-[9px] sm:text-xs md:text-sm truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Update deployment status and ownership assignments.</p>
                            </div>
                            <button onClick={() => setShowEditModal(false)} className={`p-1.5 sm:p-2 rounded-full transition-colors shrink-0 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-black'}`}>
                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 scrollbar-thin">
                            <form onSubmit={handleEditAsset} className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Asset Name / Model *</label>
                                        <input required type="text" value={editFormData.asset_name} onChange={e => setEditFormData({...editFormData, asset_name: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none transition-colors ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} />
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Category *</label>
                                        <select required value={editFormData.asset_type} onChange={e => setEditFormData({...editFormData, asset_type: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="Laptop">Laptop</option>
                                            <option value="Mobile Phone">Mobile Phone</option>
                                            <option value="Desktop">Desktop</option>
                                            <option value="Server">Server</option>
                                            <option value="Monitor">Monitor</option>
                                            <option value="Keyboard">Keyboard</option>
                                            <option value="Mouse">Mouse</option>
                                            <option value="Printer">Printer</option>
                                            <option value="CCTV Camera">CCTV Camera</option>
                                            <option value="Projector">Projector</option>
                                            <option value="Car">Car</option>
                                            <option value="ID Card">ID Card</option>
                                            <option value="Bus">Bus</option>
                                            <option value="Keys">Keys</option>
                                            <option value="House">House</option>
                                            <option value="Watch">Watch</option>
                                            <option value="Other">Other Equipment</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Status</label>
                                        <select value={editFormData.status} onChange={e => setEditFormData({...editFormData, status: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="active">Active</option>
                                            <option value="under_maintenance">Maintenance</option>
                                            <option value="inactive">Inactive / Disposed</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Assign To Personnel</label>
                                        <select value={editFormData.assigned_employee_id || ''} onChange={e => setEditFormData({...editFormData, assigned_employee_id: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="">-- Leave Unassigned --</option>
                                            {data.employees?.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-1.5 sm:space-y-2 md:col-span-2">
                                        <label className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70">Assign Room</label>
                                        <select value={editFormData.room_id || ''} onChange={e => setEditFormData({...editFormData, room_id: e.target.value})} className={`w-full p-2.5 sm:p-3 rounded-xl border text-xs sm:text-sm font-medium outline-none cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                            <option value="">-- No Room / Storage --</option>
                                            {data.rooms?.map(rm => <option key={rm.room_id} value={rm.room_id}>{rm.room_name}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <button type="submit" disabled={isSubmitting} className={`w-full py-3 sm:py-4 mt-6 sm:mt-8 rounded-xl font-black uppercase tracking-widest text-[10px] sm:text-xs md:text-sm flex items-center justify-center transition-all ${isSubmitting ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-500/20'}`}>
                                    {isSubmitting ? <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" /> : 'Save Modifications'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <style dangerouslySetInnerHTML={{__html: `
                #qr-reader { border: none !important; width: 100% !important; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; }
                #qr-reader__scan_region { background: transparent !important; width: 100% !important; text-align: center; }
                #qr-reader__scan_region video { object-fit: contain !important; max-height: 50vh !important; width: 100% !important; border-radius: 0.5rem; }
                #qr-reader__dashboard { display: none !important; }
                .scrollbar-hide::-webkit-scrollbar { display: none; }
                .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
            `}} />
        </div>
    );
}