import React, { useState, useEffect } from 'react';
import { Activity, Zap, AlertTriangle, ArrowLeft, Loader2, Info, Building } from 'lucide-react';

export default function BuildingManagement({ user, onBack, isDark, targetOrgId }) {
    const [buildings, setBuildings] = useState([]);
    const [activeBuilding, setActiveBuilding] = useState(null);
    const [floors, setFloors] = useState([]);
    
    const [isLoadingBuildings, setIsLoadingBuildings] = useState(true);
    const [isLoadingFloors, setIsLoadingFloors] = useState(false);

    // 1. Fetch Buildings first
    useEffect(() => {
        const fetchBuildings = async () => {
            try {
                const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
                const queryParam = targetOrgId ? `?orgId=${targetOrgId}` : '';
                
                const response = await fetch(`${apiUrl}/api/buildings${queryParam}`, {
                    headers: {
                        'x-user-role': user.roleCode,
                        'x-org-id': user.orgId
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setBuildings(data);
                    if (data.length > 0) {
                        setActiveBuilding(data[0]);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch buildings:", error);
            } finally {
                setIsLoadingBuildings(false);
            }
        };

        fetchBuildings();
    }, [user, targetOrgId]);

    // 2. Fetch Floors whenever the active building changes
    useEffect(() => {
        const fetchFloors = async () => {
            if (!activeBuilding) return;
            setIsLoadingFloors(true);
            
            try {
                const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
                const response = await fetch(`${apiUrl}/api/floors/building/${activeBuilding.building_id}`, {
                    headers: {
                        'x-user-role': user.roleCode,
                        'x-org-id': user.orgId
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setFloors(data);
                }
            } catch (error) {
                console.error("Failed to fetch floors:", error);
            } finally {
                setIsLoadingFloors(false);
            }
        };

        fetchFloors();
    }, [activeBuilding, user]);

    if (isLoadingBuildings) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[600px]">
                <Loader2 className={`animate-spin h-10 w-10 mb-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>Aggregating facility intelligence...</p>
            </div>
        );
    }

    if (buildings.length === 0) {
        return (
            <div className="p-8 text-center animate-in fade-in zoom-in-95 duration-500">
                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No Structural Data</h3>
                <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No building records are registered for this organization.</p>
                <button onClick={onBack} className="mt-6 text-blue-500 hover:underline font-medium">Return to Modules</button>
            </div>
        );
    }

    // Health score calculation based on pure floors data (no random mocks)
    const optimalFloors = floors.filter(f => f.status === 'Optimal').length;
    const healthScore = floors.length > 0 ? Math.round((optimalFloors / floors.length) * 100) : 100;
    
    // SVG Donut calculation
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (healthScore / 100) * circumference;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1400px] mx-auto">
            
            <div className="flex items-center justify-between mb-4">
                <div>
                    <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors font-medium ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                        <ArrowLeft className="h-4 w-4 mr-1.5" /> {targetOrgId ? 'Back to Organizations' : 'Back to Modules'}
                    </button>
                    <h2 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Building Management
                    </h2>
                </div>
            </div>

            {/* Building Selector for multi-building organizations */}
            {buildings.length > 1 && (
                <div className="flex space-x-3 mb-6 overflow-x-auto pb-2 hide-scrollbar">
                    {buildings.map((b) => (
                        <button
                            key={b.building_id}
                            onClick={() => setActiveBuilding(b)}
                            className={`px-5 py-2.5 flex items-center gap-2 rounded-xl font-bold text-sm transition-all ${
                                activeBuilding?.building_id === b.building_id 
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                                    : (isDark ? 'bg-[#0f172a] text-slate-400 hover:bg-slate-800 border border-slate-800' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200')
                            }`}
                        >
                            <Building className="h-4 w-4" />
                            {b.building_name}
                        </button>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[750px]">
                
                {/* LEFT PANEL: KPIs & AI Insights */}
                <div className="lg:col-span-3 flex flex-col space-y-6">
                    {/* Building Health Widget */}
                    <div className={`p-6 rounded-2xl border shadow-sm flex flex-col items-center justify-center relative overflow-hidden transition-colors ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                        <div className={`absolute top-0 left-0 w-full h-1 ${isDark ? 'bg-emerald-500/50' : 'bg-emerald-400'}`}></div>
                        <p className={`text-xs font-bold tracking-[0.2em] uppercase mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Building Health</p>
                        
                        <div className="relative w-36 h-36 flex items-center justify-center">
                            <svg className="w-full h-full transform -rotate-90">
                                <circle cx="72" cy="72" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" className={`${isDark ? 'text-slate-800' : 'text-emerald-50'}`} />
                                <circle 
                                    cx="72" cy="72" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" 
                                    strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} 
                                    className="text-emerald-400 transition-all duration-1000 ease-out" strokeLinecap="round" 
                                />
                            </svg>
                            <div className="absolute flex flex-col items-center justify-center">
                                <span className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>{healthScore}<span className="text-lg text-emerald-500">%</span></span>
                            </div>
                        </div>
                        <p className={`mt-4 text-sm font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                            {healthScore >= 90 ? 'Optimal efficiency' : 'Attention recommended'}
                        </p>
                    </div>

                    {/* Total Energy Widget */}
                    <div className={`p-6 rounded-2xl border shadow-sm transition-colors ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                            <p className={`text-xs font-bold tracking-[0.2em] uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Energy</p>
                            <Zap className={`h-4 w-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                        </div>
                        <h3 className={`text-3xl font-black flex items-baseline gap-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            N/A <span className={`text-sm font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>kWh</span>
                        </h3>
                        {/* Mini Bar Chart Placeholder */}
                        <div className="flex items-end justify-between space-x-1.5 h-12 mt-6">
                            {[30, 45, 40, 60, 85, 55].map((val, i) => (
                                <div key={i} className={`flex-1 rounded-t-sm transition-all hover:opacity-100 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} style={{ height: `${val}%`, opacity: 0.3 + (i * 0.1) }}></div>
                            ))}
                        </div>
                    </div>

                    {/* AI Insights Widget */}
                    <div className={`p-6 rounded-2xl border shadow-sm flex-1 transition-colors overflow-hidden ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                        <div className="flex items-center space-x-2 mb-5">
                            <Activity className={`h-5 w-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                            <h3 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>System Log</h3>
                        </div>
                        
                        <div className="space-y-4">
                            {healthScore < 100 ? (
                                <div className={`p-4 border-l-2 rounded-r-xl transition-colors ${isDark ? 'border-rose-500 bg-rose-900/10' : 'border-red-500 bg-red-50/50'}`}>
                                    <div className="flex items-center space-x-2 mb-1">
                                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                                        <p className={`text-sm font-bold ${isDark ? 'text-rose-400' : 'text-red-700'}`}>Facility Alert Detected</p>
                                    </div>
                                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Active issues located on one or more floors. Please review the telemetry table.</p>
                                </div>
                            ) : (
                                <div className={`p-4 border-l-2 rounded-r-xl transition-colors ${isDark ? 'border-emerald-500 bg-emerald-900/10' : 'border-emerald-500 bg-emerald-50/50'}`}>
                                    <div className="flex items-center space-x-2 mb-1">
                                        <Activity className="h-3.5 w-3.5 text-emerald-500" />
                                        <p className={`text-sm font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>All Systems Optimal</p>
                                    </div>
                                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>No active facility issues detected. Building operations are currently nominal.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* CENTER PANEL: Interactive CSS Stack View */}
                <div className={`lg:col-span-5 p-6 rounded-2xl border shadow-sm flex flex-col transition-colors relative overflow-hidden ${isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex justify-between items-start z-20 relative">
                        <div>
                            <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeBuilding?.building_name}</h3>
                            <p className={`text-xs font-medium uppercase tracking-wider mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Interactive Stack View</p>
                        </div>
                    </div>

                    {isLoadingFloors ? (
                        <div className="flex-1 w-full flex items-center justify-center min-h-[500px]">
                            <Loader2 className={`animate-spin h-8 w-8 ${isDark ? 'text-blue-500' : 'text-blue-600'}`} />
                        </div>
                    ) : floors.length === 0 ? (
                        <div className="flex-1 w-full flex flex-col items-center justify-center min-h-[500px]">
                            <AlertTriangle className={`h-10 w-10 mb-3 opacity-40 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                            <p className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No Floor Plans Found</p>
                            <p className={`text-sm mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>There are no mapped floors for this building.</p>
                        </div>
                    ) : (
                        <div className="flex-1 w-full flex items-center justify-center relative min-h-[500px] mt-10">
                            <div className="relative w-full max-w-[340px] aspect-square flex items-center justify-center">
                                {floors.map((floor) => {
                                    const isAlert = floor.status === 'Alert';
                                    const isIdle = floor.status === 'Idle';
                                    
                                    // Calculate physical stacking: Higher floors rise further on the Y-axis and sit on top Z-index
                                    const zIndex = floor.floor_number * 10;
                                    const verticalOffset = - (floor.floor_number * 95); 

                                    const planeBg = isAlert 
                                        ? (isDark ? 'rgba(244, 63, 94, 0.15)' : 'rgba(244, 63, 94, 0.15)') 
                                        : (isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.15)');
                                        
                                    const planeBorder = isAlert 
                                        ? (isDark ? 'rgba(251, 113, 133, 0.8)' : 'rgba(244, 63, 94, 0.6)') 
                                        : (isDark ? 'rgba(52, 211, 153, 0.8)' : 'rgba(16, 185, 129, 0.6)');

                                    return (
                                        <div 
                                            key={floor.id}
                                            className="absolute w-[280px] h-[280px] flex items-center justify-center transition-all duration-700 ease-out group"
                                            style={{ 
                                                zIndex, 
                                                transform: `translateY(${verticalOffset}px)`
                                            }}
                                        >
                                            {/* 1. The 3D Geometric Plane */}
                                            <div 
                                                className="absolute w-full h-full border-[1.5px] transition-all duration-300 group-hover:bg-opacity-30"
                                                style={{ 
                                                    transform: 'rotateX(60deg) rotateZ(-45deg)',
                                                    backgroundColor: planeBg, 
                                                    borderColor: planeBorder,
                                                    boxShadow: isAlert 
                                                        ? '0 10px 30px rgba(244,63,94,0.15)' 
                                                        : '0 10px 30px rgba(16,185,129,0.05)'
                                                }}
                                            />

                                            {/* 2. Flat Label Overlay - Rested below the diamond */}
                                            <div 
                                                className="relative z-10 px-4 py-2 mt-20 rounded shadow-xl border flex items-center gap-2.5 cursor-pointer hover:scale-105 transition-transform"
                                                style={{ 
                                                    backgroundColor: isDark ? '#0f172a' : '#1e293b', 
                                                    borderColor: isDark ? '#334155' : '#475569' 
                                                }}
                                            >
                                                <span className="text-xs font-bold text-slate-100 whitespace-nowrap">{floor.name}</span>
                                                {isAlert ? (
                                                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                                ) : (
                                                    <div className={`w-2.5 h-2.5 rounded-full ${isIdle ? 'bg-blue-400' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'}`} />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT PANEL: Floor Telemetry Table */}
                <div className={`lg:col-span-4 p-6 rounded-2xl border shadow-sm flex flex-col transition-colors ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                    <div className="flex justify-between items-center mb-6">
                        <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>Floor Telemetry</h3>
                    </div>

                    <div className="overflow-x-auto flex-1">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead>
                                <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-100 text-slate-400'}`}>
                                    <th className="pb-3 font-medium">Floor</th>
                                    <th className="pb-3 font-medium text-center">Status</th>
                                    <th className="pb-3 font-medium text-center">Occ %</th>
                                    <th className="pb-3 font-medium text-right">HVAC</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-50'}`}>
                                {isLoadingFloors ? (
                                    <tr><td colSpan={4} className="py-8 text-center text-slate-500">Loading...</td></tr>
                                ) : floors.length === 0 ? (
                                    <tr><td colSpan={4} className="py-8 text-center text-slate-500">No telemetry available</td></tr>
                                ) : floors.map((floor) => {
                                    const isAlert = floor.status === 'Alert';
                                    const isIdle = floor.status === 'Idle';
                                    
                                    return (
                                        <tr key={floor.id} className="group">
                                            <td className={`py-4 font-bold whitespace-nowrap ${isAlert ? (isDark ? 'text-rose-400' : 'text-rose-600') : (isDark ? 'text-slate-300' : 'text-slate-700')}`}>
                                                {floor.short_name}
                                            </td>
                                            <td className="py-4 text-center">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                                                    isAlert 
                                                        ? (isDark ? 'bg-rose-900/30 text-rose-400 border border-rose-800/50' : 'bg-rose-50 text-rose-600 border border-rose-100')
                                                        : isIdle 
                                                            ? (isDark ? 'bg-blue-900/30 text-blue-400 border border-blue-800/50' : 'bg-blue-50 text-blue-600 border border-blue-100')
                                                            : (isDark ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/50' : 'bg-emerald-50 text-emerald-600 border border-emerald-100')
                                                }`}>
                                                    {isAlert && <AlertTriangle className="w-3 h-3 mr-1" />}
                                                    {floor.status}
                                                </span>
                                            </td>
                                            <td className={`py-4 text-center font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                {floor.occupancy}
                                            </td>
                                            <td className={`py-4 text-right font-medium ${
                                                isAlert ? (isDark ? 'text-rose-400' : 'text-rose-600') : (isDark ? 'text-slate-400' : 'text-slate-600')
                                            }`}>
                                                {floor.hvac}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    
                    <div className={`mt-4 pt-4 border-t flex items-start gap-2 ${isDark ? 'border-slate-800 text-slate-500' : 'border-slate-100 text-slate-400'}`}>
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <p className="text-xs leading-relaxed">Status updates dynamically derived from active facility issue logs. Pure DB-driven metrics.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}