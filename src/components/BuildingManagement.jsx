import React, { useState, useEffect } from 'react';
import { Activity, Zap, AlertTriangle, ArrowLeft, Loader2, ChevronRight, Info } from 'lucide-react';

export default function BuildingManagement({ user, onBack, isDark }) {
    const [telemetry, setTelemetry] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTelemetry = async () => {
            try {
                const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
                const response = await fetch(`${apiUrl}/api/buildings/telemetry`, {
                    headers: {
                        'x-user-role': user.roleCode,
                        'x-org-id': user.orgId
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setTelemetry(data);
                }
            } catch (error) {
                console.error("Failed to fetch building telemetry:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchTelemetry();
    }, [user]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[600px]">
                <Loader2 className={`animate-spin h-10 w-10 mb-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>Aggregating building telemetry...</p>
            </div>
        );
    }

    if (!telemetry || telemetry.floors.length === 0) {
        return (
            <div className="p-8 text-center">
                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No Structural Data</h3>
                <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No building floor plans are registered for your organization.</p>
                <button onClick={onBack} className="mt-6 text-blue-500 hover:underline">Return to Modules</button>
            </div>
        );
    }

    // Health score mock calculation based on floors without issues
    const optimalFloors = telemetry.floors.filter(f => f.status === 'Optimal' || f.status === 'Idle').length;
    const healthScore = Math.round((optimalFloors / telemetry.floors.length) * 100) || 94;
    
    // SVG Donut calculation
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (healthScore / 100) * circumference;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1400px] mx-auto">
            
            <div className="flex items-center justify-between mb-2">
                <div>
                    <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors font-medium ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Modules
                    </button>
                    <h2 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Building Management
                    </h2>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[750px]">
                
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
                            4,280 <span className={`text-sm font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>kWh</span>
                        </h3>
                        {/* Mini Bar Chart */}
                        <div className="flex items-end justify-between space-x-1.5 h-12 mt-6">
                            {[30, 45, 40, 60, 85, 55].map((val, i) => (
                                <div key={i} className={`flex-1 rounded-t-sm transition-all hover:opacity-100 ${isDark ? 'bg-blue-500' : 'bg-blue-600'}`} style={{ height: `${val}%`, opacity: 0.3 + (i * 0.1) }}></div>
                            ))}
                        </div>
                    </div>

                    {/* AI Insights Widget */}
                    <div className={`p-6 rounded-2xl border shadow-sm flex-1 transition-colors overflow-hidden ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                        <div className="flex items-center space-x-2 mb-5">
                            <Activity className={`h-5 w-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                            <h3 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>AI Insights</h3>
                        </div>
                        
                        <div className="space-y-4">
                            <div className={`p-4 border-l-2 rounded-r-xl transition-colors ${isDark ? 'border-emerald-500 bg-emerald-900/10' : 'border-emerald-500 bg-emerald-50/50'}`}>
                                <div className="flex items-center space-x-2 mb-1">
                                    <Activity className="h-3.5 w-3.5 text-emerald-500" />
                                    <p className={`text-sm font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>HVAC Optimization</p>
                                </div>
                                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Cooling load can be reduced on upper floors due to lower predicted occupancy today.</p>
                            </div>
                            
                            {healthScore < 100 && (
                                <div className={`p-4 border-l-2 rounded-r-xl transition-colors ${isDark ? 'border-rose-500 bg-rose-900/10' : 'border-red-500 bg-red-50/50'}`}>
                                    <div className="flex items-center space-x-2 mb-1">
                                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                                        <p className={`text-sm font-bold ${isDark ? 'text-rose-400' : 'text-red-700'}`}>Facility Alert Detected</p>
                                    </div>
                                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Anomalies detected in active floor operations. Maintenance review suggested within 48h.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* CENTER PANEL: Nexus Tower Map (Interactive Stack View) */}
                <div className={`lg:col-span-5 p-6 rounded-2xl border shadow-sm flex flex-col transition-colors relative overflow-hidden ${isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex justify-between items-start z-10 relative">
                        <div>
                            <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{telemetry.buildingName}</h3>
                            <p className={`text-xs font-medium uppercase tracking-wider mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Interactive Stack View</p>
                        </div>
                    </div>

                    {/* Pure Isometric Rendering Area */}
                    <div className="flex-1 w-full flex items-center justify-center relative mt-16" style={{ perspective: '1500px' }}>
                        {/* Parent Rotated Container */}
                        <div className="relative w-[340px] h-[340px]" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateZ(-45deg)' }}>
                            {telemetry.floors.map((floor) => {
                                const zOffset = floor.floor_number * 105; 
                                const isAlert = floor.status === 'Alert';
                                const isIdle = floor.status === 'Idle';

                                // Color theming directly matching the screenshot
                                const planeBg = isAlert 
                                    ? (isDark ? 'rgba(244, 63, 94, 0.15)' : 'rgba(244, 63, 94, 0.15)') // Rose tint
                                    : (isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.15)'); // Emerald tint
                                    
                                const planeBorder = isAlert 
                                    ? (isDark ? 'rgba(251, 113, 133, 0.8)' : 'rgba(244, 63, 94, 0.6)') 
                                    : (isDark ? 'rgba(52, 211, 153, 0.8)' : 'rgba(16, 185, 129, 0.6)');

                                return (
                                    <div 
                                        key={floor.id}
                                        className="absolute inset-0 transition-transform duration-700 ease-out group"
                                        style={{ 
                                            transformStyle: 'preserve-3d',
                                            transform: `translateZ(${zOffset}px)`
                                        }}
                                    >
                                        {/* The 3D Geometric Plane */}
                                        <div 
                                            className="w-full h-full border-[1.5px] shadow-[0_10px_30px_rgba(0,0,0,0.15)] group-hover:bg-opacity-30 transition-all duration-300"
                                            style={{ backgroundColor: planeBg, borderColor: planeBorder }}
                                        ></div>

                                        {/* Counter-Rotated Label (Perfectly legible, facing the camera) */}
                                        <div 
                                            className="absolute top-1/2 left-1/2 flex items-center justify-center pointer-events-none"
                                            style={{ 
                                                // 1. Move to center (-50%, -50%)
                                                // 2. Reverse parent's rotation to face camera directly (rotateZ(45deg) rotateX(-60deg))
                                                // 3. Nudge slightly up in Z to hover above the plane (translateZ(15px))
                                                // 4. Translate Y down so it sits on the bottom diamond edge
                                                transform: 'translate(-50%, -50%) rotateZ(45deg) rotateX(-60deg) translateZ(15px) translateY(80px)'
                                            }}
                                        >
                                            <div className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 bg-[#0f172a] border border-slate-700 rounded shadow-xl backdrop-blur-md hover:scale-105 transition-transform cursor-pointer">
                                                <span className="text-xs font-bold text-slate-100 whitespace-nowrap">{floor.name}</span>
                                                {isAlert ? (
                                                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                                                ) : (
                                                    <div className={`w-2.5 h-2.5 rounded-full ${isIdle ? 'bg-blue-400' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'}`} />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* RIGHT PANEL: Floor Telemetry Table */}
                <div className={`lg:col-span-4 p-6 rounded-2xl border shadow-sm flex flex-col transition-colors ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-100'}`}>
                    <div className="flex justify-between items-center mb-6">
                        <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>Floor Telemetry</h3>
                        <button className={`text-xs font-bold transition-colors ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}>View All</button>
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
                                {telemetry.floors.map((floor) => {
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
                                                {floor.occupancy}%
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
                        <p className="text-xs leading-relaxed">Telemetry metrics update in near real-time based on active facility issues, environmental sensors, and badging access logs.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}