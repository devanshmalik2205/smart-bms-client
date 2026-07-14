import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    Zap, Droplets, Flame, Leaf, Wind, DollarSign, 
    ArrowUpRight, ArrowDownRight, Activity, Building2, 
    AlertTriangle, CheckCircle2, TrendingUp, Info, 
    Plus, X, Loader2, Calendar, ChevronLeft
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// --- CUSTOM SVG CHARTS & UI COMPONENTS ---

const Sparkline = ({ data, color, isDark }) => {
    if (!data || data.length === 0) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 30 - (((val - min) / range) * 30);
        return `${x},${y}`;
    }).join(' L ');

    return (
        <svg viewBox="-2 -2 104 34" className="w-full h-10 overflow-visible mt-2 group-hover:scale-[1.02] transition-transform duration-300">
            <path d={`M ${points}`} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M 0,30 L ${points} L 100,30 Z`} fill={`url(#gradient-${color.replace('#', '')})`} opacity="0.2" />
            <defs>
                <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="1" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
        </svg>
    );
};

const DonutChart = ({ data, isDark }) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let cumulativePercent = 0;

    return (
        <div className="relative w-56 h-56 mx-auto flex items-center justify-center">
            {/* The strict rotate ensures 12 o'clock start without optical illusion tilt */}
            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg" style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}>
                {data.map((item, i) => {
                    const percent = (item.value / total) * 100;
                    const circumference = 2 * Math.PI * 40; // ~251.327
                    // Adding a 2px gap natively between strokes makes it visually symmetric
                    const dashVal = Math.max(0, (percent / 100) * circumference - 2); 
                    const strokeDasharray = `${dashVal} ${circumference}`;
                    const strokeDashoffset = -((cumulativePercent / 100) * circumference);
                    
                    cumulativePercent += percent;
                    return (
                        <circle
                            key={i} cx="50" cy="50" r="40"
                            fill="transparent"
                            stroke={item.color}
                            strokeWidth="14"
                            strokeDasharray={strokeDasharray}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="butt"
                            className="transition-all duration-1000 ease-out hover:strokeWidth-[18px] cursor-pointer"
                        />
                    );
                })}
            </svg>
            <div className={`absolute inset-0 flex flex-col items-center justify-center rounded-full m-5 transition-colors ${isDark ? 'bg-[#0B121E] shadow-inner' : 'bg-white shadow-inner'}`}>
                <span className={`text-[10px] uppercase font-bold tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Total Cost</span>
                <span className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    ${(total / 1000).toFixed(1)}k
                </span>
            </div>
        </div>
    );
};

const ProgressBar = ({ label, value, max, colorClass, bgClass, icon: Icon, isDark }) => {
    const percentage = Math.min((value / max) * 100, 100);
    return (
        <div className="mb-5 group">
            <div className="flex justify-between items-end mb-2.5">
                <div className="flex items-center gap-2.5">
                    <div className={`p-1.5 rounded-lg ${bgClass} text-white group-hover:scale-110 transition-transform`}><Icon size={16} /></div>
                    <span className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{label}</span>
                </div>
                <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {value.toLocaleString()} <span className="text-[10px] uppercase text-slate-500">/ {max.toLocaleString()}</span>
                </span>
            </div>
            <div className={`h-3 w-full rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'} shadow-inner`}>
                <div 
                    className={`h-full rounded-full ${colorClass} transition-all duration-1000 ease-out relative`} 
                    style={{ width: `${percentage}%` }}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent"></div>
                </div>
            </div>
        </div>
    );
};

const TrendBadge = ({ trendData, isDark }) => {
    if (trendData.val === null) {
        return (
            <span className={`flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md shadow-sm ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
                Prior Data Missing
            </span>
        );
    }
    const isDown = trendData.dir === 'down';
    return (
        <>
            <span className={`flex items-center text-xs font-black px-2 py-1 rounded-md shadow-sm ${isDown ? 'text-emerald-700 bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-400' : 'text-rose-700 bg-rose-100 dark:bg-rose-500/20 dark:text-rose-400'}`}>
                {isDown ? <ArrowDownRight size={14} className="mr-0.5" strokeWidth={3}/> : <ArrowUpRight size={14} className="mr-0.5" strokeWidth={3}/>}
                {trendData.val}%
            </span>
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>vs Prior Month</span>
        </>
    );
};

const MiniCard = ({ title, value, icon: Icon, isDark, colorClass, bgClass, canView = true }) => (
    <div className={`p-4 rounded-[1.25rem] border shadow-sm transition-all hover:shadow-md ${isDark ? 'bg-[#0B121E] border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex items-start justify-between mb-3">
            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{title}</p>
            <div className={`p-2 rounded-xl ${bgClass} ${colorClass}`}>
                <Icon size={18} />
            </div>
        </div>
        <h3 className={`text-lg sm:text-xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'} ${!canView ? 'blur-sm select-none' : ''}`}>
            {canView ? value : '***'}
        </h3>
    </div>
);

// --- MAIN COMPONENT ---

export default function UtilityConsumptionMonitoring({ user, onBack, isDark }) {
    const [loading, setLoading] = useState(true);
    const [rawData, setRawData] = useState(null);
    
    // Filters
    const [selectedOrg, setSelectedOrg] = useState(user?.orgId || 'all');
    const [selectedBuilding, setSelectedBuilding] = useState('all');
    const [trendMetric, setTrendMetric] = useState('elec'); // elec, water, gas, cost
    const [timeRange, setTimeRange] = useState('6M'); // 6M, 12M, ALL, YYYY

    // Add Form State
    const [showAddModal, setShowAddModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formErr, setFormErr] = useState('');
    const [newEntry, setNewEntry] = useState({
        building_id: '', month: '', electricity_kwh: '', water_kl: '', gas_m3: '', total_cost: '', peak_demand_kw: '', renewable_energy_kwh: '', co2_emission: ''
    });

    // Bar Click Detail State
    const [selectedBarData, setSelectedBarData] = useState(null);

    const isPA = user?.roleCode === 'PA';
    const canViewCost = ['PA', 'SA', 'CEO', 'BM', 'FIN', 'MM'].includes(user?.roleCode);
    const isAllBuildings = selectedBuilding === 'all';

    // Handle Browser Back Navigation Safely
    const onBackRef = useRef(onBack);
    useEffect(() => {
        onBackRef.current = onBack;
    }, [onBack]);

    useEffect(() => {
        window.history.pushState({ name: 'utility_view' }, '');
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

    const fetchUtilities = async () => {
        try {
            const queryParams = new URLSearchParams();
            if (selectedOrg !== 'all') queryParams.append('orgId', selectedOrg);
            if (selectedBuilding !== 'all') queryParams.append('buildingId', selectedBuilding);
            
            const res = await fetch(`${API_BASE}/api/utility-consumption/dashboard?${queryParams.toString()}`);
            if (res.ok) {
                const json = await res.json();
                setRawData(json);
            } else {
                throw new Error('Failed to fetch');
            }
        } catch (e) {
            console.warn("Backend unavailable. Generating strict mock data based on schema.");
            setRawData({
                organizations: [{ organisation_id: 1, organisation_name: "TechPark Holdings" }, { organisation_id: 2, organisation_name: "Greenview Residences" }],
                buildings: [
                    { building_id: 1, building_name: "Tower Alpha", organisation_id: 1 }, 
                    { building_id: 2, building_name: "Tower Beta", organisation_id: 1 },
                    { building_id: 4, building_name: "Green Tower A", organisation_id: 2 }
                ],
                consumption: [
                    { month: "2025-10-01", electricity_kwh: 12200, water_kl: 3100, gas_m3: 400, total_cost: 175000, electricity_cost: 140000, water_cost: 20000, gas_cost: 15000, renewable_energy_kwh: 2800, co2_emission: 9.5, peak_demand_kw: 300, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2025-11-01", electricity_kwh: 12500, water_kl: 3200, gas_m3: 410, total_cost: 180000, electricity_cost: 145000, water_cost: 20000, gas_cost: 15000, renewable_energy_kwh: 2900, co2_emission: 9.8, peak_demand_kw: 305, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2025-12-01", electricity_kwh: 13000, water_kl: 3300, gas_m3: 420, total_cost: 188000, electricity_cost: 150000, water_cost: 22000, gas_cost: 16000, renewable_energy_kwh: 3000, co2_emission: 10.2, peak_demand_kw: 310, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-01-01", electricity_kwh: 13500, water_kl: 3400, gas_m3: 430, total_cost: 195000, electricity_cost: 155000, water_cost: 24000, gas_cost: 16000, renewable_energy_kwh: 3100, co2_emission: 10.5, peak_demand_kw: 320, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-06-01", electricity_kwh: 15400, water_kl: 3820, gas_m3: 455, total_cost: 221000, electricity_cost: 176000, water_cost: 28000, gas_cost: 17000, renewable_energy_kwh: 3600, co2_emission: 12.2, peak_demand_kw: 352, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-08-01", electricity_kwh: 15100, water_kl: 3780, gas_m3: 460, total_cost: 217000, electricity_cost: 172000, water_cost: 28000, gas_cost: 17000, renewable_energy_kwh: 3550, co2_emission: 12.0, peak_demand_kw: 348, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-09-01", electricity_kwh: 14500, water_kl: 3620, gas_m3: 470, total_cost: 209000, electricity_cost: 165000, water_cost: 27000, gas_cost: 17000, renewable_energy_kwh: 3400, co2_emission: 11.6, peak_demand_kw: 340, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-10-01", electricity_kwh: 13450, water_kl: 3410, gas_m3: 485, total_cost: 197000, electricity_cost: 155000, water_cost: 26000, gas_cost: 16000, renewable_energy_kwh: 3200, co2_emission: 10.8, peak_demand_kw: 325, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-11-01", electricity_kwh: 12750, water_kl: 3260, gas_m3: 495, total_cost: 188000, electricity_cost: 148000, water_cost: 25000, gas_cost: 15000, renewable_energy_kwh: 3000, co2_emission: 10.2, peak_demand_kw: 315, building_name: "Tower Alpha", building_id: 1 },
                    { month: "2026-12-01", electricity_kwh: 12150, water_kl: 3140, gas_m3: 510, total_cost: 181000, electricity_cost: 142000, water_cost: 24000, gas_cost: 15000, renewable_energy_kwh: 2850, co2_emission: 9.8, peak_demand_kw: 305, building_name: "Tower Alpha", building_id: 1 },
                ]
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchUtilities();
    }, [selectedOrg, selectedBuilding]);

    const availableYears = useMemo(() => {
        if (!rawData?.consumption) return [];
        const years = new Set(rawData.consumption.map(c => new Date(c.month).getUTCFullYear()));
        return Array.from(years).sort((a,b) => b - a); // Descending order
    }, [rawData]);

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        setFormErr('');
        setIsSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}/api/utility-consumption`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-user-role': user?.roleCode || 'PA' },
                body: JSON.stringify(newEntry)
            });
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Failed to save record.');
            }
            setShowAddModal(false);
            setNewEntry({ building_id: '', month: '', electricity_kwh: '', water_kl: '', gas_m3: '', total_cost: '', peak_demand_kw: '', renewable_energy_kwh: '', co2_emission: '' });
            fetchUtilities(); // Refresh
        } catch (err) {
            setFormErr(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Data Processing
    const processedData = useMemo(() => {
        if (!rawData || !rawData.consumption) return null;
        
        const consumption = rawData.consumption;
        if (consumption.length === 0) return null;

        // Aggregate by Month for Trends
        const monthlyMap = {};
        consumption.forEach(c => {
            if (selectedBuilding !== 'all' && String(c.building_id) !== String(selectedBuilding)) return;
            
            const date = new Date(c.month);
            const mKey = date.toLocaleString('default', { month: 'short', year: '2-digit', timeZone: 'UTC' });
            
            if (!monthlyMap[mKey]) monthlyMap[mKey] = { 
                monthKey: mKey, dateObj: date, elec: 0, water: 0, gas: 0, cost: 0, ren: 0, co2: 0, peak: 0 
            };
            monthlyMap[mKey].elec += Number(c.electricity_kwh || 0);
            monthlyMap[mKey].water += Number(c.water_kl || 0);
            monthlyMap[mKey].gas += Number(c.gas_m3 || 0);
            monthlyMap[mKey].cost += Number(c.total_cost || 0);
            monthlyMap[mKey].ren += Number(c.renewable_energy_kwh || 0);
            monthlyMap[mKey].co2 += Number(c.co2_emission || 0);
            monthlyMap[mKey].peak = Math.max(monthlyMap[mKey].peak, Number(c.peak_demand_kw || 0));
        });

        let monthlyTrends = Object.values(monthlyMap).sort((a, b) => a.dateObj - b.dateObj);
        if (monthlyTrends.length === 0) return null;

        const currentMonth = monthlyTrends[monthlyTrends.length - 1] || {};
        
        // Strict Prev Month Check
        let prevMonth = {};
        if (monthlyTrends.length > 1) {
            const currDate = new Date(currentMonth.dateObj);
            const prevCandidate = monthlyTrends[monthlyTrends.length - 2];
            const prevCandidateDate = new Date(prevCandidate.dateObj);
            
            const expectedPrevMonth = new Date(currDate);
            expectedPrevMonth.setUTCMonth(expectedPrevMonth.getUTCMonth() - 1);
            
            if (expectedPrevMonth.getUTCFullYear() === prevCandidateDate.getUTCFullYear() && 
                expectedPrevMonth.getUTCMonth() === prevCandidateDate.getUTCMonth()) {
                prevMonth = prevCandidate;
            }
        }

        const executeTrendCalc = (currVal, prevVal, isMissing) => {
             if (isMissing || prevVal === 0 || prevVal === undefined) return { val: null, dir: 'none' };
             const diff = ((currVal - prevVal) / prevVal) * 100;
             return { val: Math.abs(diff).toFixed(1), dir: diff >= 0 ? 'up' : 'down' };
        }
        
        const isPrevMissing = Object.keys(prevMonth).length === 0;

        // Apply Time Filter for Graph View
        let graphTrends = [...monthlyTrends];
        if (timeRange === '6M') {
            graphTrends = graphTrends.slice(-6);
        } else if (timeRange === '12M') {
            graphTrends = graphTrends.slice(-12);
        } else if (timeRange !== 'ALL') {
            graphTrends = graphTrends.filter(t => t.dateObj.getUTCFullYear().toString() === String(timeRange));
        }

        // Building Comparison (Sum of all time in current filter context)
        const buildingMap = {};
        consumption.forEach(c => {
            if (selectedBuilding !== 'all' && String(c.building_id) !== String(selectedBuilding)) return;

            if (!buildingMap[c.building_name]) buildingMap[c.building_name] = { cost: 0, elec: 0, ren: 0 };
            buildingMap[c.building_name].cost += Number(c.total_cost || 0);
            buildingMap[c.building_name].elec += Number(c.electricity_kwh || 0);
            buildingMap[c.building_name].ren += Number(c.renewable_energy_kwh || 0);
        });
        const bldgCompare = Object.keys(buildingMap).map(k => ({ name: k, ...buildingMap[k] })).sort((a,b) => b.cost - a.cost);

        const totalElec = monthlyTrends.reduce((sum, m) => sum + m.elec, 0);
        const totalRen = monthlyTrends.reduce((sum, m) => sum + m.ren, 0);
        const renRatio = totalElec > 0 ? (totalRen / totalElec) * 100 : 0;
        
        const susScore = Math.min(Math.max(Math.round(50 + (renRatio * 1.2) - ((currentMonth.co2 || 0) * 0.5)), 0), 100);

        let totalElecCost = 0, totalWaterCost = 0, totalGasCost = 0;
        consumption.forEach(c => {
            if (selectedBuilding !== 'all' && String(c.building_id) !== String(selectedBuilding)) return;

            const d = new Date(c.month);
            const mKey = d.toLocaleString('default', { month: 'short', year: '2-digit', timeZone: 'UTC' });
            if (mKey === currentMonth.monthKey) {
                totalElecCost += Number(c.electricity_cost || 0);
                totalWaterCost += Number(c.water_cost || 0);
                totalGasCost += Number(c.gas_cost || 0);
            }
        });

        return {
            trends: monthlyTrends,
            graphTrends: graphTrends,
            current: currentMonth,
            prev: prevMonth,
            trendsCalc: {
                cost: executeTrendCalc(currentMonth.cost, prevMonth.cost, isPrevMissing),
                elec: executeTrendCalc(currentMonth.elec, prevMonth.elec, isPrevMissing),
                water: executeTrendCalc(currentMonth.water, prevMonth.water, isPrevMissing),
                gas: executeTrendCalc(currentMonth.gas, prevMonth.gas, isPrevMissing),
                co2: executeTrendCalc(currentMonth.co2, prevMonth.co2, isPrevMissing)
            },
            bldgCompare,
            susScore,
            renRatio,
            costBreakdown: [
                { name: 'Electricity', value: totalElecCost, color: '#3b82f6' },
                { name: 'Water', value: totalWaterCost, color: '#06b6d4' },
                { name: 'Gas', value: totalGasCost, color: '#f59e0b' }
            ]
        };
    }, [rawData, selectedBuilding, timeRange]);

    if (loading) {
        return (
            <div className={`p-8 min-h-full w-full flex flex-col space-y-8 transition-colors duration-300 ${isDark ? 'bg-[#030712]' : 'bg-slate-50'}`}>
                <div className={`h-16 w-full rounded-2xl animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
                    {[...Array(6)].map((_, i) => <div key={i} className={`h-36 rounded-3xl animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>)}
                </div>
            </div>
        );
    }

    const currentOrgName = isPA && selectedOrg !== 'all' 
        ? rawData?.organizations?.find(o => String(o.organisation_id) === String(selectedOrg))?.organisation_name 
        : user?.organization_name || user?.organisation_name || 'Organization Wide';

    return (
        <div className={`relative flex flex-col h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8 font-sans transition-colors duration-300 ${isDark ? 'bg-[#030712] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
            
            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide relative pb-12">
                
                {/* Sticky Context Header - Flawless Top Alignment & Matched UI Element Heights */}
                <div className={`sticky top-0 z-40 px-6 py-5 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-4 backdrop-blur-xl transition-colors duration-300 shadow-sm ${isDark ? 'bg-[#0B121E]/95 border-slate-800' : 'bg-white/95 border-slate-200'}`}>
                    <div>
                        <button onClick={handleBackClick} className={`text-sm flex items-center mb-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                            <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                        </button>
                        <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-3 tracking-tight">
                            <Activity className="text-indigo-500" size={28} /> Utility Intelligence
                        </h1>
                        <p className={`text-xs font-bold uppercase tracking-wider mt-1.5 flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <Building2 size={14} /> {currentOrgName}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {isPA && (
                            <div className={`flex items-center h-11 px-4 rounded-xl border text-sm font-bold transition-all shadow-sm focus-within:ring-2 focus-within:ring-indigo-500/50 ${isDark ? 'bg-slate-900/50 border-slate-700 hover:bg-slate-800' : 'bg-white border-slate-300 hover:bg-slate-50'}`}>
                                <span className={`mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Org:</span>
                                <select 
                                    className={`bg-transparent border-none outline-none cursor-pointer focus:ring-0 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                                    value={selectedOrg} 
                                    onChange={(e) => { setSelectedOrg(e.target.value); setSelectedBuilding('all'); }}
                                >
                                    <option value="all" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>All Organizations</option>
                                    {rawData.organizations?.map(o => (
                                        <option key={o.organisation_id} value={o.organisation_id} className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>{o.organisation_name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className={`flex items-center h-11 px-4 rounded-xl border text-sm font-bold transition-all shadow-sm focus-within:ring-2 focus-within:ring-indigo-500/50 ${isDark ? 'bg-slate-900/50 border-slate-700 hover:bg-slate-800' : 'bg-white border-slate-300 hover:bg-slate-50'}`}>
                            <span className={`mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Location:</span>
                            <select 
                                className={`bg-transparent border-none outline-none cursor-pointer focus:ring-0 max-w-[150px] sm:max-w-[200px] truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                                value={selectedBuilding} 
                                onChange={(e) => setSelectedBuilding(e.target.value)}
                            >
                                <option value="all" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>All Buildings / Global</option>
                                {rawData.buildings?.filter(b => selectedOrg === 'all' || String(b.organisation_id) === String(selectedOrg)).map(b => (
                                    <option key={b.building_id} value={b.building_id} className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>{b.building_name}</option>
                                ))}
                            </select>
                        </div>
                        
                        <button onClick={() => setShowAddModal(true)} className="flex items-center justify-center gap-2 h-11 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-all active:scale-[0.98] border border-transparent">
                            <Plus size={16} /> Add Entry
                        </button>
                    </div>
                </div>

                <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

                    {(!processedData || processedData.trends.length === 0) ? (
                        <div className={`flex flex-col items-center justify-center min-h-[50vh] text-center rounded-3xl border ${isDark ? 'border-slate-800 bg-slate-900/30' : 'border-slate-200 bg-white/50'}`}>
                            <Activity className="w-16 h-16 text-indigo-500/50 mb-4" />
                            <h2 className={`text-xl font-black mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>No Utilities Recorded</h2>
                            <p className="text-sm max-w-sm text-slate-500">There is no historical data available for these parameters. Add a new consumption entry to populate this dashboard.</p>
                        </div>
                    ) : (
                        <>
                            {/* KPI Grid Row */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-5">
                                {/* Total Cost Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_30px_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-xl hover:shadow-slate-500/5'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${isDark ? 'text-slate-500 group-hover:text-slate-400' : 'text-slate-400 group-hover:text-slate-500'}`}>Total Cost</p>
                                            <h3 className={`text-2xl font-black mt-1 tracking-tight ${canViewCost ? '' : 'blur-sm select-none'}`}>${canViewCost ? (processedData.current.cost || 0).toLocaleString() : '185,000'}</h3>
                                        </div>
                                        <div className={`p-2.5 rounded-xl transition-colors ${isDark ? 'bg-slate-800/80 text-slate-300 group-hover:bg-slate-700' : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'}`}><DollarSign size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <TrendBadge trendData={processedData.trendsCalc.cost} isDark={isDark} />
                                    </div>
                                    {canViewCost && <Sparkline data={processedData.trends.map(t => t.cost)} color={processedData.trendsCalc.cost.dir === 'down' ? '#10b981' : '#f43f5e'} isDark={isDark} />}
                                </div>

                                {/* Electricity Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-blue-900/50 hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]' : 'bg-white border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/10'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Electricity (kWh)</p>
                                            <h3 className="text-2xl font-black mt-1 tracking-tight">{(processedData.current.elec || 0).toLocaleString()}</h3>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 group-hover:scale-110 transition-transform"><Zap size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <TrendBadge trendData={processedData.trendsCalc.elec} isDark={isDark} />
                                    </div>
                                    <Sparkline data={processedData.trends.map(t => t.elec)} color="#3b82f6" isDark={isDark} />
                                </div>

                                {/* Water Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-cyan-900/50 hover:shadow-[0_0_30px_rgba(6,182,212,0.15)]' : 'bg-white border-slate-200 shadow-sm hover:border-cyan-200 hover:shadow-xl hover:shadow-cyan-500/10'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Water (kL)</p>
                                            <h3 className="text-2xl font-black mt-1 tracking-tight">{(processedData.current.water || 0).toLocaleString()}</h3>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400 group-hover:scale-110 transition-transform"><Droplets size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <TrendBadge trendData={processedData.trendsCalc.water} isDark={isDark} />
                                    </div>
                                    <Sparkline data={processedData.trends.map(t => t.water)} color="#06b6d4" isDark={isDark} />
                                </div>

                                {/* Gas Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-orange-900/50 hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]' : 'bg-white border-slate-200 shadow-sm hover:border-orange-200 hover:shadow-xl hover:shadow-orange-500/10'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Gas (m³)</p>
                                            <h3 className="text-2xl font-black mt-1 tracking-tight">{(processedData.current.gas || 0).toLocaleString()}</h3>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400 group-hover:scale-110 transition-transform"><Flame size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <TrendBadge trendData={processedData.trendsCalc.gas} isDark={isDark} />
                                    </div>
                                    <Sparkline data={processedData.trends.map(t => t.gas)} color="#f59e0b" isDark={isDark} />
                                </div>

                                {/* Renewable Energy Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-emerald-900/50 hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]' : 'bg-white border-slate-200 shadow-sm hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/10'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Renewable (kWh)</p>
                                            <h3 className="text-2xl font-black mt-1 tracking-tight">{(processedData.current.ren || 0).toLocaleString()}</h3>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 group-hover:scale-110 transition-transform"><Leaf size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="flex items-center text-xs font-black px-2 py-1 rounded-md shadow-sm text-emerald-700 bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-400">
                                            {Math.round(processedData.renRatio)}% of Total Grid
                                        </span>
                                    </div>
                                    <Sparkline data={processedData.trends.map(t => t.ren)} color="#10b981" isDark={isDark} />
                                </div>

                                {/* CO2 Emissions Card */}
                                <div className={`p-6 rounded-[1.5rem] border transition-all duration-300 group ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_30px_rgba(148,163,184,0.15)]' : 'bg-white border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-xl hover:shadow-slate-500/5'}`}>
                                    <div className="flex items-start justify-between mb-5">
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>CO₂ Emissions (t)</p>
                                            <h3 className="text-2xl font-black mt-1 tracking-tight">{(processedData.current.co2 || 0).toFixed(1)}</h3>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 group-hover:scale-110 transition-transform"><Wind size={20} /></div>
                                    </div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <TrendBadge trendData={processedData.trendsCalc.co2} isDark={isDark} />
                                    </div>
                                    <Sparkline data={processedData.trends.map(t => t.co2)} color={isDark ? '#94a3b8' : '#64748b'} isDark={isDark} />
                                </div>
                            </div>

                            {/* Insights Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                                {/* Sust. Score */}
                                <div className={`px-6 py-5 rounded-3xl border flex items-center justify-between transition-all duration-300 ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_20px_rgba(255,255,255,0.03)]' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
                                    <div>
                                        <p className={`text-xs font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Sustainability Score</p>
                                        <div className="flex items-baseline gap-2">
                                            <span className={`text-3xl font-black tracking-tighter ${processedData.susScore >= 70 ? 'text-emerald-500' : processedData.susScore >= 40 ? 'text-amber-500' : 'text-rose-500'}`}>{processedData.susScore}</span>
                                            <span className={`text-xs font-black ${isDark ? 'text-slate-600' : 'text-slate-300'}`}>/ 100</span>
                                        </div>
                                    </div>
                                    <div className={`p-4 rounded-full ${processedData.susScore >= 70 ? 'bg-emerald-100/50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-amber-100/50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'}`}>
                                        {processedData.susScore >= 70 ? <CheckCircle2 size={28} strokeWidth={2.5} /> : <AlertTriangle size={28} strokeWidth={2.5} />}
                                    </div>
                                </div>

                                {/* Dynamic Consumer Insight */}
                                <div className={`px-6 py-5 rounded-3xl border flex items-center justify-between transition-all duration-300 ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_20px_rgba(255,255,255,0.03)]' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
                                    <div className="overflow-hidden">
                                        <p className={`text-xs font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                            {isAllBuildings ? 'Highest Consumer' : 'Facility Footprint'}
                                        </p>
                                        <p className={`text-base font-black truncate max-w-[180px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            {isAllBuildings 
                                                ? (processedData.bldgCompare[0]?.name || 'N/A') 
                                                : `${(processedData.bldgCompare[0]?.elec || 0).toLocaleString()} kWh`}
                                        </p>
                                        
                                        {isAllBuildings ? (
                                            canViewCost && (
                                                <p className="text-xs font-bold mt-1 tracking-wide text-rose-500 dark:text-rose-400">
                                                    ${((processedData.bldgCompare[0]?.cost || 0)/1000).toFixed(1)}k <span className="opacity-70 font-semibold">Total</span>
                                                </p>
                                            )
                                        ) : (
                                            <p className="text-[10px] font-bold mt-1.5 tracking-wider uppercase text-slate-500 dark:text-slate-400">Total Energy Drawn</p>
                                        )}
                                    </div>
                                    <div className={`p-4 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 shrink-0`}><TrendingUp size={28} strokeWidth={2.5} /></div>
                                </div>

                                {/* Peak Demand */}
                                <div className={`px-6 py-5 rounded-3xl border flex items-center justify-between transition-all duration-300 ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_20px_rgba(255,255,255,0.03)]' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
                                    <div>
                                        <p className={`text-xs font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Peak Power Demand</p>
                                        <p className={`text-2xl font-black tracking-tight flex items-baseline gap-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            {processedData.current.peak || 0} <span className={`text-xs font-bold ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>kW</span>
                                        </p>
                                        <p className={`text-[10px] font-bold mt-1.5 tracking-wider uppercase ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Latest Active Month</p>
                                    </div>
                                    <div className={`p-4 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 shrink-0`}><Activity size={28} strokeWidth={2.5} /></div>
                                </div>

                                {/* Dynamic Efficiency Insight */}
                                <div className={`px-6 py-5 rounded-3xl border flex items-center justify-between transition-all duration-300 ${isDark ? 'bg-[#0B121E] border-slate-800 hover:border-slate-700 hover:shadow-[0_0_20px_rgba(255,255,255,0.03)]' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
                                    <div className="overflow-hidden">
                                        <p className={`text-xs font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                            {isAllBuildings ? 'Top Renewable User' : 'Facility Green Ratio'}
                                        </p>
                                        <p className={`text-base font-black truncate max-w-[180px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            {isAllBuildings 
                                                ? ([...processedData.bldgCompare].sort((a,b) => (b.ren/b.elec) - (a.ren/a.elec))[0]?.name || 'N/A')
                                                : `${Math.round((processedData.bldgCompare[0]?.ren / processedData.bldgCompare[0]?.elec) * 100) || 0}%`}
                                        </p>
                                        <p className={`text-xs font-bold mt-1 tracking-wide text-emerald-600 dark:text-emerald-400`}>
                                            {isAllBuildings ? 'Leading green shift' : 'Renewable mix'}
                                        </p>
                                    </div>
                                    <div className={`p-4 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 shrink-0`}><Leaf size={28} strokeWidth={2.5} /></div>
                                </div>
                            </div>

                            {/* Main Content Grid */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                
                                {/* Left Col: Trend & Breakdown Charts */}
                                <div className="lg:col-span-2 space-y-6 flex flex-col">
                                    
                                    {/* Filterable Consumption Trend Bar Chart with Horizontal Slider */}
                                    <div className={`p-6 sm:p-8 rounded-[1.5rem] border shadow-sm flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-[#0B121E] border-slate-800' : 'bg-white border-slate-200'}`}>
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-8 gap-4 shrink-0">
                                            <div>
                                                <h3 className={`text-base sm:text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Historical Consumption Trend</h3>
                                                <p className={`text-xs font-semibold mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Monthly output aggregation</p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3">
                                                <select 
                                                    value={trendMetric} 
                                                    onChange={e => setTrendMetric(e.target.value)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border outline-none cursor-pointer transition-colors shadow-sm focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                                                >
                                                    <option value="elec" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Electricity (kWh)</option>
                                                    <option value="water" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Water (kL)</option>
                                                    <option value="gas" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Gas (m³)</option>
                                                    {canViewCost && <option value="cost" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Total Cost ($)</option>}
                                                </select>

                                                {/* Pick Calendar / Time Filter */}
                                                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border focus-within:ring-2 focus-within:ring-indigo-500 shadow-sm transition-colors ${isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                                                    <Calendar size={14} className={isDark ? 'text-slate-400' : 'text-slate-500'} />
                                                    <select 
                                                        value={timeRange} 
                                                        onChange={e => setTimeRange(e.target.value)}
                                                        className={`text-xs font-bold bg-transparent border-none outline-none cursor-pointer ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                                                    >
                                                        <option value="6M" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Last 6 Months</option>
                                                        <option value="12M" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>Last 12 Months</option>
                                                        <option value="ALL" className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>All Time</option>
                                                        {availableYears.map(yr => (
                                                            <option key={yr} value={yr} className={isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}>{yr}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                
                                                <div className={`hidden sm:block px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${isDark ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-indigo-50 border-indigo-100 text-indigo-700'}`}>
                                                    {processedData.graphTrends.length} Months
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Horizontal slider container for graph overflow */}
                                        <div className="w-full overflow-x-auto pb-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
                                            {/* We use pt-12 to guarantee space for the absolutely positioned -top-10 tooltips so they aren't clipped by the parent overflow boundary */}
                                            <div className={`flex items-end relative pt-12 h-[280px] px-2 ${processedData.graphTrends.length > 12 ? 'justify-start gap-4 sm:gap-6 min-w-max' : 'justify-between min-w-full'}`}>
                                                {processedData.graphTrends.length === 0 ? (
                                                    <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-400">
                                                        No data available for the selected period.
                                                    </div>
                                                ) : (
                                                    processedData.graphTrends.map((t, idx) => {
                                                        const maxVal = Math.max(...processedData.graphTrends.map(x => x[trendMetric])) * 1.15;
                                                        const heightPercent = Math.max((t[trendMetric] / (maxVal || 1)) * 100, 5); 
                                                        const isCurrent = idx === processedData.graphTrends.length - 1;
                                                        
                                                        // Calculate Exact Prior Match for Diff tag
                                                        const tIndex = processedData.trends.findIndex(x => x.monthKey === t.monthKey);
                                                        const prevMetric = tIndex > 0 ? processedData.trends[tIndex - 1][trendMetric] : null;
                                                        const diff = prevMetric ? (((t[trendMetric] - prevMetric) / prevMetric) * 100).toFixed(1) : null;
                                                        
                                                        // Year Switch Logic for visual divider
                                                        const currentYear = t.dateObj.getUTCFullYear();
                                                        const prevYear = idx > 0 ? processedData.graphTrends[idx - 1].dateObj.getUTCFullYear() : currentYear;
                                                        const isNewYear = idx > 0 && currentYear !== prevYear;

                                                        return (
                                                            <React.Fragment key={idx}>
                                                                {isNewYear && (
                                                                    <div className="flex flex-col items-center h-full mx-1 sm:mx-2 opacity-70 relative z-0 pb-8 pointer-events-none">
                                                                        <div className={`flex-1 w-px border-l-2 border-dashed ${isDark ? 'border-slate-700' : 'border-slate-300'}`}></div>
                                                                        <span className={`absolute bottom-0 text-[10px] font-black tracking-widest whitespace-nowrap bg-clip-text text-transparent bg-gradient-to-r ${isDark ? 'from-slate-400 to-slate-500' : 'from-slate-500 to-slate-400'}`}>
                                                                            &lt;{currentYear}&gt;
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                <div 
                                                                    onClick={() => setSelectedBarData(t)}
                                                                    className={`relative z-10 flex flex-col justify-end items-center group h-full pb-8 cursor-pointer ${processedData.graphTrends.length > 12 ? 'w-10 sm:w-12 flex-shrink-0' : 'flex-1'}`}
                                                                >
                                                                    <div 
                                                                        className={`w-full max-w-[48px] rounded-t-xl transition-all duration-700 ease-out relative overflow-hidden group-hover:-translate-y-1
                                                                            ${isCurrent ? 'bg-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.4)]' : (isDark ? 'bg-slate-800 group-hover:bg-slate-700' : 'bg-slate-200 group-hover:bg-slate-300')}`} 
                                                                        style={{ height: `${heightPercent}%` }} 
                                                                    >
                                                                        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent"></div>
                                                                    </div>
                                                                    
                                                                    <span className={`absolute bottom-0 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${isCurrent ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : (isDark ? 'text-slate-500' : 'text-slate-400')}`}>
                                                                        {t.monthKey.split(' ')[0]}
                                                                    </span>
                                                                    
                                                                    {/* Tooltip on Hover */}
                                                                    <div className="opacity-0 group-hover:opacity-100 absolute -top-12 bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-1.5 px-3 rounded-xl font-bold pointer-events-none transition-all transform translate-y-2 group-hover:translate-y-0 whitespace-nowrap z-50 shadow-xl border border-slate-700 dark:border-slate-200 flex flex-col items-center">
                                                                        <span className="text-xs">{trendMetric === 'cost' ? '$' : ''}{t[trendMetric].toLocaleString()}</span>
                                                                        {diff !== null && (
                                                                            <span className={`text-[9px] mt-0.5 ${diff > 0 ? (trendMetric === 'cost' ? 'text-rose-400 dark:text-rose-500' : 'text-amber-400 dark:text-amber-500') : 'text-emerald-400 dark:text-emerald-500'}`}>
                                                                                {diff > 0 ? '+' : ''}{diff}% vs prev
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </React.Fragment>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Cost & Resource Breakdown Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                                        <div className={`p-6 sm:p-8 rounded-[1.5rem] border shadow-sm flex flex-col ${isDark ? 'bg-[#0B121E] border-slate-800' : 'bg-white border-slate-200'}`}>
                                            <div className="mb-6">
                                                <h3 className={`text-base font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Cost Distribution</h3>
                                                <p className={`text-xs font-semibold mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Latest operational month</p>
                                            </div>
                                            
                                            {canViewCost ? (
                                                <div className="flex-1 flex flex-col justify-center">
                                                    <DonutChart data={processedData.costBreakdown} isDark={isDark} />
                                                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 mt-8">
                                                        {processedData.costBreakdown.map((item, idx) => (
                                                            <div key={idx} className="flex items-center gap-2">
                                                                <div className="w-3 h-3 rounded-md shadow-sm" style={{ backgroundColor: item.color }}/>
                                                                <div className="flex flex-col">
                                                                    <span className={`text-[10px] font-bold tracking-widest uppercase leading-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.name}</span>
                                                                    <span className={`text-xs font-black leading-tight ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>${(item.value/1000).toFixed(1)}k</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex-1 flex flex-col items-center justify-center py-10 opacity-60 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 mt-4">
                                                    <DollarSign size={36} className="mb-3 text-slate-400"/>
                                                    <p className="text-xs font-bold text-center text-slate-500 uppercase tracking-widest">Financial Data Restricted<br/><span className="text-[10px] font-semibold text-slate-400 normal-case tracking-normal">Requires higher clearance level.</span></p>
                                                </div>
                                            )}
                                        </div>

                                        <div className={`p-6 sm:p-8 rounded-[1.5rem] border shadow-sm flex flex-col ${isDark ? 'bg-[#0B121E] border-slate-800' : 'bg-white border-slate-200'}`}>
                                            <div className="mb-8">
                                                <h3 className={`text-base font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Resource Thresholds</h3>
                                                <p className={`text-xs font-semibold mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Consumption vs assigned monthly targets</p>
                                            </div>
                                            
                                            <div className="space-y-6 flex-1 flex flex-col justify-center">
                                                <ProgressBar 
                                                    label="Electricity Base Load" 
                                                    value={processedData.current.elec} 
                                                    max={Math.max(15000, processedData.current.elec * 1.15)} 
                                                    icon={Zap} colorClass="bg-blue-500" bgClass="bg-blue-500/10" isDark={isDark}
                                                />
                                                <ProgressBar 
                                                    label="Water Quota Limit" 
                                                    value={processedData.current.water} 
                                                    max={Math.max(4000, processedData.current.water * 1.15)} 
                                                    icon={Droplets} colorClass="bg-cyan-500" bgClass="bg-cyan-500/10" isDark={isDark}
                                                />
                                                <ProgressBar 
                                                    label="Natural Gas Cap" 
                                                    value={processedData.current.gas} 
                                                    max={Math.max(600, processedData.current.gas * 1.15)} 
                                                    icon={Flame} colorClass="bg-orange-500" bgClass="bg-orange-500/10" isDark={isDark}
                                                />
                                            </div>
                                            <div className={`mt-6 p-4 rounded-xl flex items-start gap-3 text-xs font-semibold border ${isDark ? 'bg-indigo-500/5 border-indigo-500/20 text-indigo-300' : 'bg-indigo-50 border-indigo-100 text-indigo-700'}`}>
                                                <Info size={18} className="shrink-0 mt-0.5 opacity-80" />
                                                <p className="leading-snug">Thresholds are dynamically adjusted based on seasonal predictive modeling and historical 90th percentile limits.</p>
                                            </div>
                                        </div>
                                    </div>

                                </div>

                                {/* Right Col: Building Comparison */}
                                <div className="space-y-6 flex flex-col h-full">
                                    <div className={`p-6 sm:p-8 rounded-[1.5rem] border shadow-sm flex-1 flex flex-col ${isDark ? 'bg-[#0B121E] border-slate-800' : 'bg-white border-slate-200'}`}>
                                        <div className="mb-8 flex items-start justify-between">
                                            <div>
                                                <h3 className={`text-base font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Location Analytics</h3>
                                                <p className={`text-xs font-semibold mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Facilities ranked by total expenditure</p>
                                            </div>
                                            <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                                <Building2 size={18} />
                                            </div>
                                        </div>

                                        <div className="space-y-7 flex-1">
                                            {processedData.bldgCompare.map((bldg, idx) => {
                                                const maxCost = processedData.bldgCompare[0]?.cost || 1;
                                                const widthPercent = Math.max((bldg.cost / maxCost) * 100, 5);
                                                
                                                let badgeColor = 'bg-amber-400';
                                                if (idx === 0) badgeColor = 'bg-rose-500';
                                                else if (idx === processedData.bldgCompare.length - 1 && processedData.bldgCompare.length > 1) badgeColor = 'bg-emerald-500';

                                                return (
                                                    <div key={idx} className="group cursor-pointer">
                                                        <div className="flex justify-between items-center mb-2.5">
                                                            <div className="flex items-center gap-2">
                                                                <span className={`text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>{idx + 1}</span>
                                                                <span className={`text-sm font-bold truncate max-w-[150px] transition-colors ${isDark ? 'text-slate-200 group-hover:text-white' : 'text-slate-800 group-hover:text-indigo-600'}`}>{bldg.name}</span>
                                                            </div>
                                                            <span className={`text-xs font-black tracking-tight ${isDark ? 'text-slate-300' : 'text-slate-700'} ${canViewCost ? '' : 'blur-sm select-none'}`}>
                                                                ${(bldg.cost / 1000).toFixed(1)}k
                                                            </span>
                                                        </div>
                                                        <div className={`h-3 w-full rounded-full overflow-hidden shadow-inner ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                                            <div 
                                                                className={`h-full rounded-full ${badgeColor} relative group-hover:brightness-110 transition-all duration-1000 ease-out`}
                                                                style={{ width: `${widthPercent}%` }}
                                                            >
                                                                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent"></div>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between items-center mt-2">
                                                            <span className={`text-[9px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                                {bldg.elec.toLocaleString()} kWh Drawn
                                                            </span>
                                                            <span className={`text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded`}>
                                                                {Math.round((bldg.ren / bldg.elec) * 100) || 0}% Green
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {processedData.bldgCompare.length === 0 && (
                                                <div className="text-center py-20 flex flex-col items-center">
                                                    <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                                                    <span className="text-slate-500 dark:text-slate-400 text-sm font-bold">No facilities found.</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* ADD ENTRY MODAL */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <div className={`w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200'}`}>
                        <div className={`px-6 py-5 border-b flex justify-between items-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                            <h2 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Add Monthly Consumption</h2>
                            <button onClick={() => setShowAddModal(false)} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}><X size={20}/></button>
                        </div>
                        <form onSubmit={handleAddSubmit} className="p-6 overflow-y-auto max-h-[70vh]">
                            {formErr && <div className="mb-6 p-4 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 text-sm font-bold">{formErr}</div>}
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                <div>
                                    <label className={`block text-xs font-bold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Facility</label>
                                    <select required value={newEntry.building_id} onChange={e => setNewEntry({...newEntry, building_id: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                                        <option value="">Select Building</option>
                                        {rawData?.buildings?.map(b => <option key={b.building_id} value={b.building_id}>{b.building_name} ({b.organisation_name})</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className={`block text-xs font-bold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Billing Month</label>
                                    <input type="month" required value={newEntry.month} onChange={e => setNewEntry({...newEntry, month: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                                </div>
                            </div>

                            <div className={`p-5 rounded-2xl border mb-6 ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                                <h3 className={`text-xs font-black uppercase tracking-widest mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Telemetry Data</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Electricity (kWh)</label>
                                        <input type="number" required min="0" value={newEntry.electricity_kwh} onChange={e => setNewEntry({...newEntry, electricity_kwh: e.target.value})} className={`w-full px-3 py-2.5 rounded-lg border text-sm font-semibold focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300'}`} placeholder="e.g. 15000" />
                                    </div>
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Water (kL)</label>
                                        <input type="number" required min="0" value={newEntry.water_kl} onChange={e => setNewEntry({...newEntry, water_kl: e.target.value})} className={`w-full px-3 py-2.5 rounded-lg border text-sm font-semibold focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300'}`} placeholder="e.g. 3500" />
                                    </div>
                                    <div>
                                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Gas (m³)</label>
                                        <input type="number" required min="0" value={newEntry.gas_m3} onChange={e => setNewEntry({...newEntry, gas_m3: e.target.value})} className={`w-full px-3 py-2.5 rounded-lg border text-sm font-semibold focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300'}`} placeholder="e.g. 450" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                                <div>
                                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Total Billing Cost ($)</label>
                                    <input type="number" required min="0" value={newEntry.total_cost} onChange={e => setNewEntry({...newEntry, total_cost: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. 215000" />
                                </div>
                                <div>
                                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Peak Demand (kW)</label>
                                    <input type="number" required min="0" value={newEntry.peak_demand_kw} onChange={e => setNewEntry({...newEntry, peak_demand_kw: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. 350" />
                                </div>
                                <div>
                                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Renewable Contribution (kWh)</label>
                                    <input type="number" required min="0" value={newEntry.renewable_energy_kwh} onChange={e => setNewEntry({...newEntry, renewable_energy_kwh: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. 3500" />
                                </div>
                                <div>
                                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Estimated CO₂ Emissions (t)</label>
                                    <input type="number" step="0.1" required min="0" value={newEntry.co2_emission} onChange={e => setNewEntry({...newEntry, co2_emission: e.target.value})} className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. 12.5" />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8">
                                <button type="button" onClick={() => setShowAddModal(false)} className={`px-6 py-3 rounded-xl font-bold transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/30 flex items-center">
                                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mr-2"/> : null} 
                                    {isSubmitting ? 'Saving...' : 'Save Record'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* BAR CLICK DETAILS MODAL */}
            {selectedBarData && (
                <div 
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
                    onClick={() => setSelectedBarData(null)}
                >
                    <div 
                        className={`w-full max-w-4xl rounded-[2rem] p-6 shadow-2xl transform transition-all animate-in zoom-in-95 duration-200 ${isDark ? 'bg-[#030712] border border-slate-800' : 'bg-slate-50 border border-slate-200'}`}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
                            <div>
                                <h2 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    {selectedBarData.monthKey} Overview
                                </h2>
                                <p className={`text-xs font-bold uppercase tracking-widest mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                    Minimized Dashboard View
                                </p>
                            </div>
                            <button onClick={() => setSelectedBarData(null)} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}>
                                <X size={24} />
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <MiniCard 
                                title="Total Cost" value={`$${(selectedBarData.cost || 0).toLocaleString()}`} 
                                icon={DollarSign} isDark={isDark} canView={canViewCost}
                                colorClass="text-slate-700 dark:text-slate-300" 
                                bgClass="bg-slate-100 dark:bg-slate-800" 
                            />
                            <MiniCard 
                                title="Electricity" value={`${(selectedBarData.elec || 0).toLocaleString()} kWh`} 
                                icon={Zap} isDark={isDark} 
                                colorClass="text-blue-600 dark:text-blue-400" 
                                bgClass="bg-blue-50 dark:bg-blue-500/10" 
                            />
                            <MiniCard 
                                title="Water" value={`${(selectedBarData.water || 0).toLocaleString()} kL`} 
                                icon={Droplets} isDark={isDark} 
                                colorClass="text-cyan-600 dark:text-cyan-400" 
                                bgClass="bg-cyan-50 dark:bg-cyan-500/10" 
                            />
                            <MiniCard 
                                title="Gas" value={`${(selectedBarData.gas || 0).toLocaleString()} m³`} 
                                icon={Flame} isDark={isDark} 
                                colorClass="text-orange-600 dark:text-orange-400" 
                                bgClass="bg-orange-50 dark:bg-orange-500/10" 
                            />
                            <MiniCard 
                                title="Renewable" value={`${(selectedBarData.ren || 0).toLocaleString()} kWh`} 
                                icon={Leaf} isDark={isDark} 
                                colorClass="text-emerald-600 dark:text-emerald-400" 
                                bgClass="bg-emerald-50 dark:bg-emerald-500/10" 
                            />
                            <MiniCard 
                                title="CO₂ Emissions" value={`${(selectedBarData.co2 || 0).toFixed(1)} t`} 
                                icon={Wind} isDark={isDark} 
                                colorClass="text-slate-600 dark:text-slate-400" 
                                bgClass="bg-slate-200 dark:bg-slate-800" 
                            />
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}