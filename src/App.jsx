import { useState, useEffect, useMemo } from 'react';
import apiClient from './services/apiClient';

import {
    Building2, ShieldCheck, CarFront, Users, Wrench,
    MessageSquare, BarChart3, LogOut, LayoutDashboard,
    ChevronRight, Bell, Search, Loader2, Sun, Moon, AlertTriangle,
    CheckSquare, CalendarDays, Banknote, ShieldOff
} from 'lucide-react';

import OrganizationManagement from './components/OrganizationManagement';
import SmartParkingManagement from './components/SmartParkingManagement';
import MessagingSystem from './components/MessagingSystem';
import BuildingManagement from './components/BuildingManagement'; // Replaced FloorManagement
import EmployeeManagement from './components/EmployeeManagement';
import RoleBasedAccessControl from './components/RoleBasedAccessControl';
import AttendanceManagement from './components/AttendanceManagement';
import LeaveManagement from './components/LeaveManagement';
import PayrollManagement from './components/PayrollManagement';
import { BranchProvider } from './context/BranchContext';
import { fetchWorkforcePermissions, hasWorkforceAccess } from './config/workforceConfig';
import NotificationCenter from './components/NotificationCenter';

const FEATURE_MODULES = [
    {
        id: 'facility',
        title: 'Building & Facility',
        icon: Building2,
        color: 'bg-blue-500',
        features: [
            { name: 'Organization Management', roles: ['PA', 'SA'] },
            { name: 'Building Management', roles: ['PA', 'SA', 'CEO', 'BM', 'MM'] },
            { name: 'Room Management', roles: ['PA', 'SA', 'CEO', 'BM', 'MM', 'SM'] },
            { name: 'Facility Issue Management', roles: ['PA', 'SA', 'BM', 'MM', 'MS', 'EMP'] },
            { name: 'Maintenance Work Orders', roles: ['PA', 'SA', 'MM', 'MS'] },
            { name: 'Asset Management', roles: ['PA', 'SA', 'CEO', 'BM', 'IT', 'MM'] },
            { name: 'Asset Lifecycle Management', roles: ['PA', 'SA', 'IT', 'MM'] },
            { name: 'Utility Consumption Monitoring', roles: ['PA', 'SA', 'CEO', 'BM', 'MM'] },
            { name: 'Room Booking System', roles: ['PA', 'SA', 'BM', 'EMP'] }
        ]
    },
    {
        id: 'security',
        title: 'Security & Access',
        icon: ShieldCheck,
        color: 'bg-red-500',
        features: [
            { name: 'Access Permission Management', roles: ['PA', 'SA', 'SM', 'SS'] },
            { name: 'Access Logging', roles: ['PA', 'SA', 'SM', 'SS'] },
            { name: 'Security Incident Management', roles: ['PA', 'SA', 'SM', 'SS'] },
            { name: 'Emergency Alert System', roles: ['PA', 'SA', 'CEO', 'BM', 'SM'] }
        ]
    },
    {
        id: 'parking',
        title: 'Smart Parking',
        icon: CarFront,
        color: 'bg-emerald-500',
        features: [
            { name: 'Smart Parking Management', roles: ['PA', 'SA', 'BM', 'SM'] },
            { name: 'Parking Reservation System', roles: ['PA', 'SA', 'BM', 'EMP'] },
            { name: 'Parking Utilization Analytics', roles: ['PA', 'SA', 'BM', 'SM'] }
        ]
    },
    {
        id: 'workforce',
        title: 'Workforce Management',
        icon: Users,
        color: 'bg-purple-500',
        features: [
            { name: 'Employee Management', roles: ['PA', 'SA', 'CEO', 'HR', 'BM', 'DM'] },
            { name: 'Role-Based Access Control (RBAC)', roles: ['PA', 'SA'] },
            { name: 'Attendance Management', roles: ['PA', 'SA', 'HR', 'BM', 'DM', 'EMP'] },
            { name: 'Leave Management', roles: ['PA', 'SA', 'HR', 'BM', 'DM', 'EMP'] },
            { name: 'Payroll Management', roles: ['PA', 'SA', 'HR', 'CEO'] }
        ]
    },
    {
        id: 'operations',
        title: 'Operations & Support',
        icon: Wrench,
        color: 'bg-orange-500',
        features: [
            { name: 'Ticket Management System', roles: ['PA', 'SA', 'CEO', 'BM', 'IT', 'MM', 'EMP'] },
            { name: 'Ticket Comments & Collaboration', roles: ['PA', 'SA', 'IT', 'MM', 'EMP'] },
            { name: 'Department Management', roles: ['PA', 'SA', 'CEO', 'BM', 'HR'] }
        ]
    },
    {
        id: 'communication',
        title: 'Communication',
        icon: MessageSquare,
        color: 'bg-teal-500',
        features: [
            { name: 'Messaging System', roles: ['PA', 'SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'] },
            { name: 'Notification Center', roles: ['PA', 'SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'] },
            { name: 'Knowledge Base', roles: ['PA', 'SA', 'HR', 'IT', 'EMP'] }
        ]
    },
    {
        id: 'analytics',
        title: 'Analytics & AI',
        icon: BarChart3,
        color: 'bg-indigo-500',
        features: [
            { name: 'Organization Galaxy', roles: ['PA', 'SA', 'CEO', 'HR', 'BM'] },
            { name: 'Facility Heatmap', roles: ['PA', 'SA', 'CEO', 'BM', 'MM'] },
            { name: 'Reports & Analytics Dashboard', roles: ['PA', 'SA', 'CEO', 'BM', 'HR', 'IT', 'MM', 'SM'] },
            { name: 'Audit Log Management', roles: ['PA', 'SA', 'IT'] },
            { name: 'AI Ticket Classification', roles: ['PA', 'SA', 'IT', 'MM'] },
            { name: 'Predictive Maintenance', roles: ['PA', 'SA', 'MM'] },
            { name: 'Resource Utilization Analytics', roles: ['PA', 'SA', 'CEO', 'BM'] },
            { name: 'Executive Decision Dashboard', roles: ['PA', 'SA', 'CEO'] },
            { name: 'AI Command Center', roles: ['PA', 'SA', 'CEO'] }
        ]
    }
];

const IsometricCube = ({ x, y, color = 'white', scale = 1, isDark = false, className = '', style = {} }) => {
    const strokeColor = isDark ? '#475569' : '#27272a';
    const gridStroke = isDark ? '#334155' : '#e4e4e7';

    const palettes = {
        white: { top: isDark ? '#334155' : '#ffffff', left: isDark ? '#1e293b' : '#f4f4f5', right: isDark ? '#0f172a' : '#e4e4e7', stroke: strokeColor },
        orange: { top: '#fbd38d', left: '#f6ad55', right: '#dd6b20', stroke: strokeColor },
        green: { top: '#9ae6b4', left: '#68d391', right: '#38a169', stroke: strokeColor },
        maroon: { top: '#f687b3', left: '#d53f8c', right: '#97266d', stroke: strokeColor },
        grid: { top: 'transparent', left: 'transparent', right: 'transparent', stroke: gridStroke }
    };

    const p = palettes[color];
    const w = 40 * scale;
    const h = 20 * scale;
    const depth = 45 * scale;

    return (
        <g transform={`translate(${x}, ${y})`}>
            <g strokeLinejoin="round" className={className} style={style}>
                <polygon points={`${w},0 ${w},${depth} 0,${depth+h} 0,${h}`} fill={p.right} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
                <polygon points={`${-w},0 ${-w},${depth} 0,${depth+h} 0,${h}`} fill={p.left} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
                <polygon points={`0,0 ${w},${-h} 0,${-h*2} ${-w},${-h}`} fill={p.top} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
            </g>
        </g>
    );
};

const LoginScreen = ({ onLogin, isDark, toggleTheme }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const response = await apiClient.post('/api/auth/login', { email, password });
            const data = response.data;
            const token = data.token || data.accessToken || data.jwt || `session-token-${data.employeeId || data.id}`;
            localStorage.setItem('token', token);
            onLogin({
                id: data.employeeId || data.id,
                employeeId: data.employeeId || data.id,
                name: data.name,
                roleCode: data.roleCode,
                roleName: data.roleName,
                designation: data.designation || '',
                orgId: data.orgId,
                branch_id: data.branch_id
            });
        } catch (err) {
            console.error(err);
            setError(err.message || 'Failed to connect to the server. Is the backend running?');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={`h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans transition-colors duration-300 ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
            <style>
                {`
          @keyframes cubeUp {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-12px); }
          }
          @keyframes cubeDown {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(12px); }
          }
          @keyframes cubeIsoRight {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(12px, -6px); }
          }
          @keyframes cubeIsoLeft {
            0%, 100% { transform: translate(0, 0); }
            50% { transform: translate(-12px, -6px); }
          }
          .cube-anim-up { animation: cubeUp 4s ease-in-out infinite; }
          .cube-anim-down { animation: cubeDown 4.5s ease-in-out infinite; }
          .cube-anim-right { animation: cubeIsoRight 5s ease-in-out infinite; }
          .cube-anim-left { animation: cubeIsoLeft 5.5s ease-in-out infinite; }
        `}
            </style>

            <div className={`rounded-[2rem] shadow-2xl w-full max-w-6xl h-full max-h-[750px] flex flex-col md:flex-row overflow-hidden border relative transition-colors duration-300 ${isDark ? 'bg-slate-900 shadow-black/60 border-slate-800' : 'bg-white shadow-slate-300/50 border-slate-200'}`}>

                <div className={`w-full md:w-5/12 p-8 md:p-12 lg:p-16 flex flex-col justify-center relative z-10 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
                    <div className="flex items-center mb-8 lg:mb-10">
                        <button
                            onClick={toggleTheme}
                            className={`p-2.5 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 border ${
                                isDark
                                    ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 border-slate-700'
                                    : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200 border-transparent'
                            }`}
                            aria-label="Toggle Dark Mode"
                        >
                            {isDark ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                    </div>

                    <h1 className={`text-[2rem] lg:text-[2.25rem] leading-[1.15] font-extrabold tracking-tight mb-8 lg:mb-10 transition-colors duration-300 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Sign in to Smart BMS Dashboard
                    </h1>

                    <form onSubmit={handleLogin} className="space-y-6">
                        {error && (
                            <div className={`px-4 py-3 rounded-xl text-sm font-medium border ${isDark ? 'text-red-400 bg-red-900/20 border-red-800/50' : 'text-red-600 bg-red-50 border-red-100'}`}>
                                {error}
                            </div>
                        )}

                        <div className="relative">
                            <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                className={`w-full border-0 border-b-2 focus:ring-0 px-0 py-2 bg-transparent font-medium text-base transition-colors ${
                                    isDark
                                        ? 'border-slate-700 focus:border-white text-white placeholder-slate-600'
                                        : 'border-slate-200 focus:border-slate-900 text-slate-900 placeholder-slate-300'
                                }`}
                                placeholder="peter.parker@mail.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        <div className="relative">
                            <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                className={`w-full border-0 border-b-2 focus:ring-0 px-0 py-2 bg-transparent font-medium text-base transition-colors ${
                                    isDark
                                        ? 'border-slate-700 focus:border-white text-white placeholder-slate-600'
                                        : 'border-slate-200 focus:border-slate-900 text-slate-900 placeholder-slate-300'
                                }`}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        <div className="flex items-center mt-6">
                            <input
                                id="remember_me"
                                type="checkbox"
                                className={`h-4 w-4 bg-transparent rounded cursor-pointer transition-colors focus:ring-offset-0 ${
                                    isDark
                                        ? 'text-white border-slate-600 focus:ring-white'
                                        : 'text-slate-900 border-slate-300 focus:ring-slate-900'
                                }`}
                            />
                            <label htmlFor="remember_me" className={`ml-2 block text-xs font-medium cursor-pointer ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                Remember me
                            </label>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className={`px-8 py-3.5 rounded-full text-sm font-bold transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center shadow-lg ${
                                    isDark
                                        ? 'bg-white text-slate-900 shadow-white/10 hover:bg-slate-100'
                                        : 'bg-slate-900 text-white shadow-slate-900/20 hover:bg-black'
                                }`}
                            >
                                {isLoading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                                {isLoading ? 'Signing in...' : 'Sign in'}
                            </button>
                        </div>
                    </form>
                </div>

                <div className={`hidden md:flex w-7/12 items-center justify-center relative overflow-hidden border-l transition-colors duration-300 ${
                    isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50 border-slate-100'
                }`}>
                    <div className="w-full h-full max-w-[800px] flex items-center justify-center p-8">
                        <svg viewBox="-300 -200 600 500" className="w-full h-auto drop-shadow-2xl" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                            <g transform="translate(0, 50)">
                                <g opacity={isDark ? "0.6" : "0.5"}>
                                    <IsometricCube x={0} y={150} scale={3.5} color="grid" isDark={isDark} />
                                    <path d="M-140,150 L-140,250 M140,150 L140,250 M-70,115 L-70,215 M70,115 L70,215 M0,80 L0,180" stroke={isDark ? '#475569' : '#cbd5e1'} strokeWidth="1" />
                                    <path d="M-140,250 L0,320 L140,250" stroke={isDark ? '#475569' : '#cbd5e1'} fill="none" strokeWidth="1"/>
                                    <path d="M-70,215 L0,250 L70,215" stroke={isDark ? '#475569' : '#cbd5e1'} fill="none" strokeWidth="1"/>
                                    <path d="M-180,180 L-140,200 L-140,220" fill="none" stroke={isDark ? '#64748b' : '#94a3b8'} strokeWidth="1.5" strokeLinejoin="round"/>
                                    <circle cx="-140" cy="220" r="2" fill={isDark ? '#64748b' : '#94a3b8'} />
                                    <path d="M180,120 L120,150 L120,180" fill="none" stroke={isDark ? '#64748b' : '#94a3b8'} strokeWidth="1.5" strokeLinejoin="round"/>
                                    <circle cx="120" cy="180" r="2" fill={isDark ? '#64748b' : '#94a3b8'} />
                                </g>
                                <IsometricCube x={0} y={120} color="white" isDark={isDark} />
                                <IsometricCube x={-40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={-80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={0} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={-40} y={55} color="white" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.2s' }} />
                                <IsometricCube x={0} y={75} color="white" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.5s' }} />
                                <IsometricCube x={40} y={55} color="white" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.2s' }} />
                                <IsometricCube x={0} y={35} color="white" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.8s' }} />
                                <g transform="translate(-160, 160)">
                                    <IsometricCube x={0} y={0} color="white" isDark={isDark} className="cube-anim-up" />
                                    <IsometricCube x={40} y={-20} color="white" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1s' }} />
                                    <IsometricCube x={0} y={-45} color="green" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.5s' }} />
                                </g>
                                <g transform="translate(180, 140)">
                                    <IsometricCube x={0} y={0} color="maroon" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.3s' }} />
                                </g>
                                <g transform="translate(0, -20)">
                                    <path d="M-40,55 L-40,0 M40,55 L40,0 M0,35 L0,-20 M0,75 L0,20" stroke={isDark ? '#475569' : '#cbd5e1'} strokeWidth="1.5" strokeDasharray="4 4" />
                                    <IsometricCube x={-40} y={0} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.1s' }} />
                                    <IsometricCube x={0} y={20} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.5s' }} />
                                    <IsometricCube x={40} y={0} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.8s' }} />
                                    <IsometricCube x={-40} y={-45} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.4s' }} />
                                    <IsometricCube x={0} y={-25} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '2.1s' }} />
                                    <IsometricCube x={40} y={-45} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '1.2s' }} />
                                    <IsometricCube x={0} y={-70} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.6s' }} />
                                </g>
                            </g>
                        </svg>
                    </div>
                </div>
            </div>
        </div>
    );
};

const WORKFORCE_TAB_META = {
    'Employee Management':               { icon: Users, color: 'text-blue-500',   bg: 'bg-blue-500/10',   label: 'Employees',  desc: 'Profiles & roles' },
    'Role-Based Access Control (RBAC)':  { icon: ShieldCheck, color: 'text-violet-500', bg: 'bg-violet-500/10', label: 'RBAC',    desc: 'Access control' },
    'Attendance Management':             { icon: CheckSquare, color: 'text-emerald-500',bg: 'bg-emerald-500/10',label: 'Attendance', desc: 'Daily tracking' },
    'Leave Management':                  { icon: CalendarDays, color: 'text-amber-500',  bg: 'bg-amber-500/10',  label: 'Leaves',   desc: 'Approvals & requests' },
    'Payroll Management':                { icon: Banknote,   color: 'text-rose-500',  bg: 'bg-rose-500/10',  label: 'Payroll',   desc: 'Salary & payouts' },
};

const ALL_WORKFORCE_TABS = [
    'Employee Management',
    'Role-Based Access Control (RBAC)',
    'Attendance Management',
    'Leave Management',
    'Payroll Management',
];

const WorkforceManagementView = ({ initialFeature, user, onBack, isDark }) => {
    const roleCode = user?.roleCode || 'EMP';
    const [permissions, setPermissions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchWorkforcePermissions().then((res) => {
            setPermissions(res);
            setIsLoading(false);
        });
    }, []);

    const workforceTabs = useMemo(() => {
        return ALL_WORKFORCE_TABS.filter((tab) => {
            return hasWorkforceAccess(permissions, roleCode, tab, 'read');
        });
    }, [permissions, roleCode]);

    const [selectedFeature, setSelectedFeature] = useState(initialFeature);

    // Once permissions are loaded, resolve the correct tab to show.
    // If initialFeature is accessible, prefer it. Otherwise fall back to the first allowed tab.
    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (workforceTabs.length === 0) return;
        if (workforceTabs.includes(initialFeature)) {
            setSelectedFeature(initialFeature);
        } else if (!workforceTabs.includes(selectedFeature)) {
            setSelectedFeature(workforceTabs[0]);
        }
    }, [initialFeature, workforceTabs]); // eslint-disable-line react-hooks/exhaustive-deps
    /* eslint-enable react-hooks/set-state-in-effect */

    if (isLoading) {
        return (
            <div className={`rounded-2xl border p-12 flex flex-col items-center justify-center text-center ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                <Loader2 className={`h-8 w-8 animate-spin mb-3 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Loading workforce permissions...
                </p>
            </div>
        );
    }

    if (workforceTabs.length === 0) {
        return (
            <div className={`rounded-2xl border p-8 text-center ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                <ShieldOff className={`mx-auto h-10 w-10 mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No Workforce Access</h3>
                <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    No workforce features are currently available for your role.
                </p>
                <button onClick={onBack} className="mt-4 text-blue-500 hover:underline">Go Back</button>
            </div>
        );
    }

    const renderSelectedFeature = () => {
        switch (selectedFeature) {
            case 'Employee Management':
                return <EmployeeManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Role-Based Access Control (RBAC)':
                return <RoleBasedAccessControl user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Attendance Management':
                return <AttendanceManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Leave Management':
                return <LeaveManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Payroll Management':
                return <PayrollManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            default:
                return null;
        }
    };

    const activeMeta = WORKFORCE_TAB_META[selectedFeature] || {};
    const ActiveIcon = activeMeta.icon || Users;

    return (
        <div className="space-y-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* ── Workforce glassmorphism animations ──────────────────────── */}
            <style>{`
                @keyframes wf-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
                .wf-float { animation: wf-float 3s ease-in-out infinite; }
                .wf-tab-active { 
                    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
                }
                .wf-tab-active-dark { 
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                }
                .wf-glass-card {
                    backdrop-filter: blur(20px) saturate(180%);
                    -webkit-backdrop-filter: blur(20px) saturate(180%);
                }
                .wf-header-3d { perspective: 800px; }
            `}</style>

            {/* ── Header banner — Glassmorphism ──────────────────────────── */}
            <div className={`rounded-2xl mb-5 overflow-hidden relative ${isDark
                ? 'bg-slate-900/60 border border-slate-800 shadow-xl'
                : 'bg-white/70 border border-slate-200/80 shadow-sm'
            } wf-glass-card`}>

                <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
                    <div className="flex items-center gap-4">
                        {/* Back button — frosted */}
                        <button
                            onClick={onBack}
                            className={`p-2 rounded-xl border transition-all duration-200 shrink-0 hover:scale-105 active:scale-95 ${isDark
                                ? 'border-slate-600/50 text-slate-400 hover:text-white hover:border-violet-500/40 hover:bg-slate-800/60 hover:shadow-lg hover:shadow-violet-500/10'
                                : 'border-slate-200/80 text-slate-500 hover:text-slate-900 hover:bg-white/80 hover:border-violet-300/50 hover:shadow-lg hover:shadow-violet-200/30'
                            } backdrop-blur-sm`}
                            title="Back to Modules"
                        >
                            <ChevronRight className="h-4 w-4 rotate-180" />
                        </button>

                        {/* Active icon — glassy with 3D lift */}
                        <div className={`p-2.5 rounded-xl relative transition-transform duration-300 hover:scale-110 ${isDark
                            ? 'bg-gradient-to-br from-violet-500/20 to-purple-600/10 border border-violet-500/20 shadow-lg shadow-violet-500/10'
                            : 'bg-gradient-to-br from-violet-100/80 to-purple-100/50 border border-violet-200/50 shadow-lg shadow-violet-200/30'
                        }`} style={{ transform: 'translateZ(10px)' }}>
                            <ActiveIcon className={`h-5 w-5 ${activeMeta.color || 'text-blue-500'}`} />
                        </div>

                        <div>
                            <p className={`text-[10px] font-bold uppercase tracking-[0.18em] mb-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                Workforce Management
                            </p>
                            <h2 className={`text-lg font-bold leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                {activeMeta.label || selectedFeature}
                            </h2>
                        </div>
                    </div>

                    {/* ── 3D Decorative cubes (hidden on small screens) ──── */}
                    <div className="hidden lg:block absolute right-48 top-1/2 -translate-y-1/2 wf-header-3d opacity-50 pointer-events-none" aria-hidden="true">
                        <svg viewBox="-60 -50 120 100" width="90" height="70" xmlns="http://www.w3.org/2000/svg">
                            <g className="wf-float" style={{ animationDelay: '0s' }}>
                                <IsometricCube x={0} y={10} scale={0.5} color="white" isDark={isDark} />
                            </g>
                            <g className="wf-float" style={{ animationDelay: '0.5s' }}>
                                <IsometricCube x={-25} y={0} scale={0.4} color="orange" isDark={isDark} />
                            </g>
                            <g className="wf-float" style={{ animationDelay: '1s' }}>
                                <IsometricCube x={25} y={-5} scale={0.45} color="green" isDark={isDark} />
                            </g>
                        </svg>
                    </div>

                    {/* ── Tab pills — Frosted glass ─────────────────────── */}
                    <div className={`flex flex-wrap gap-1.5 p-1.5 rounded-xl border backdrop-blur-md relative z-10 ${isDark
                        ? 'bg-slate-800/40 border-slate-600/40'
                        : 'bg-white/40 border-slate-200/60'
                    }`}>
                        {workforceTabs.map((featureName) => {
                            const meta = WORKFORCE_TAB_META[featureName] || {};
                            const Icon = meta.icon || Users;
                            const isActive = selectedFeature === featureName;
                            return (
                                <button
                                    key={featureName}
                                    onClick={() => setSelectedFeature(featureName)}
                                    title={featureName}
                                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 ${
                                        isActive
                                            ? `${isDark
                                                ? 'bg-slate-900/80 border border-violet-500/30 wf-tab-active-dark'
                                                : 'bg-white/90 border border-violet-200/60 wf-tab-active'
                                              } ${meta.color || 'text-blue-600'}`
                                            : `border border-transparent ${isDark
                                                ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
                                                : 'text-slate-500 hover:text-slate-700 hover:bg-white/50'
                                              }`
                                    }`}
                                >
                                    <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? meta.color : ''}`} />
                                    <span>{meta.label || featureName.replace('Role-Based Access Control (RBAC)', 'RBAC')}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {renderSelectedFeature()}
        </div>
    );
};


const Dashboard = ({ user, onLogout, isDark, toggleTheme }) => {
    const allowedModules = FEATURE_MODULES.map(module => ({
        ...module,
        features: module.features.filter(f => f.roles.includes(user.roleCode))
    })).filter(module => module.features.length > 0);

    const [activeModule, setActiveModule] = useState(allowedModules[0] || null);
    const [activeFeature, setActiveFeature] = useState(null);
    const [targetOrgIdForBuilding, setTargetOrgIdForBuilding] = useState(null);
    const [showNotifications, setShowNotifications] = useState(false);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const [unreadMsgCount, setUnreadMsgCount] = useState(0);

    const handleModuleChange = (module) => {
        setActiveModule(module);
        setActiveFeature(null);
        setTargetOrgIdForBuilding(null); // reset cross-navigation context
    };

    const handleNavigateToBuilding = (orgId) => {
        setTargetOrgIdForBuilding(orgId);
        setActiveFeature('Building Management');
    };

    const handleBackFromFeature = () => {
        setActiveFeature(null);
        setTargetOrgIdForBuilding(null);
    };

    const renderFeature = () => {
        switch (activeFeature) {
            case 'Organization Management':
                return <OrganizationManagement user={user} onBack={handleBackFromFeature} isDark={isDark} onNavigateToBuilding={handleNavigateToBuilding} />;
            case 'Building Management':
                return <BuildingManagement user={user} onBack={handleBackFromFeature} isDark={isDark} targetOrgId={targetOrgIdForBuilding} />;
            case 'Employee Management':
                return <WorkforceManagementView initialFeature={activeFeature} user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Role-Based Access Control (RBAC)':
                return <WorkforceManagementView initialFeature={activeFeature} user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Attendance Management':
                return <WorkforceManagementView initialFeature={activeFeature} user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Leave Management':
                return <WorkforceManagementView initialFeature={activeFeature} user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Payroll Management':
                return <WorkforceManagementView initialFeature={activeFeature} user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Smart Parking Management':
                return <SmartParkingManagement user={user} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Messaging System':
                return <MessagingSystem user={user} onBack={handleBackFromFeature} isDark={isDark} onUnreadCountChange={setUnreadMsgCount} />;
            case 'Notification Center':
                return (
                    <NotificationCenter
                        user={user}
                        isDark={isDark}
                        onClose={handleBackFromFeature}
                        onUnreadCountChange={setUnreadNotifCount}
                        fullPage={true}
                    />
                );
            default:
                return fallbackFeatureView();
        }
    };

    const fallbackFeatureView = () => (
        <div className="text-center py-20 animate-in fade-in duration-500">
            <Wrench className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeFeature}</h3>
            <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This feature is currently under development in this sprint.</p>
            <button onClick={handleBackFromFeature} className="mt-4 text-blue-500 hover:underline">Go Back</button>
        </div>
    );

    if (!activeModule) {
        return (
            <div className={`min-h-screen flex items-center justify-center transition-colors ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
                <div className="text-center">
                    <ShieldCheck className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                    <p className={`mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Your role ({user.roleName}) has no authorized features.</p>
                    <button onClick={onLogout} className="text-blue-500 hover:underline">Return to Login</button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen flex transition-colors duration-300 ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
            <aside className={`w-64 flex-col hidden md:flex border-r transition-colors duration-300 ${isDark ? 'bg-[#0f172a] border-slate-800 text-white' : 'bg-slate-900 border-slate-900 text-white'}`}>
                <div className={`h-16 flex items-center px-6 border-b ${isDark ? 'border-slate-800' : 'border-slate-800'}`}>
                    <Building2 className="h-6 w-6 text-blue-400 mr-3" />
                    <span className="text-lg font-bold tracking-wide">Smart BMS</span>
                </div>
                <div className={`p-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-800'}`}>
                    <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold uppercase shrink-0">
                            {user.name.charAt(0)}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-medium truncate">{user.name}</p>
                            <p className="text-xs text-slate-400 truncate">{user.roleName}</p>
                        </div>
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
                    <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Authorized Modules</p>
                    {allowedModules.map((module) => {
                        const Icon = module.icon;
                        const isActive = activeModule.id === module.id;
                        return (
                            <button
                                key={module.id}
                                onClick={() => handleModuleChange(module)}
                                className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                    isActive
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
                                        : `text-slate-300 hover:text-white ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-800'}`
                                }`}
                            >
                                <Icon className={`mr-3 h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                                {module.title}
                            </button>
                        );
                    })}
                </nav>
                <div className={`p-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-800'}`}>
                    <button
                        onClick={onLogout}
                        className={`flex items-center w-full px-3 py-2 text-sm font-medium text-slate-300 rounded-lg hover:text-white transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-800'}`}
                    >
                        <LogOut className="mr-3 h-5 w-5 shrink-0 text-slate-400" />
                        Sign out
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <header className={`h-16 border-b flex items-center justify-between px-6 shrink-0 transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center">
                        <h1 className={`text-xl font-semibold flex items-center ${isDark ? 'text-white' : 'text-slate-800'}`}>
                            <LayoutDashboard className={`mr-2 h-5 w-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                            Platform Overview
                        </h1>
                    </div>
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={toggleTheme}
                            className={`p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                isDark
                                    ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                                    : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                            }`}
                            aria-label="Toggle Dark Mode"
                        >
                            {isDark ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className={`pl-9 pr-4 py-1.5 border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64 transition-colors ${
                                    isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                                }`}
                            />
                        </div>
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(prev => !prev)}
                                className={`relative p-1.5 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                            >
                                <Bell className="h-5 w-5" />
                                {(unreadNotifCount + unreadMsgCount) > 0 && (
                                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
        {(unreadNotifCount + unreadMsgCount) > 9 ? '9+' : (unreadNotifCount + unreadMsgCount)}
    </span>
                                )}
                            </button>

                            {showNotifications && (
                                <div className="absolute right-0 top-10 z-50">
                                    <NotificationCenter
                                        user={user}
                                        isDark={isDark}
                                        onClose={() => setShowNotifications(false)}
                                        onUnreadCountChange={setUnreadNotifCount}
                                        unreadMsgCount={unreadMsgCount}
                                        onOpenMessaging={() => {
                                            setShowNotifications(false);
                                            setActiveFeature('Messaging System');
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-auto p-8">
                    <div className="max-w-[1400px] mx-auto">
                        {activeFeature ? null : (
                            <div className="mb-8">
                                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Welcome, {user.name}</h2>
                                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    You are securely logged in as a <span className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{user.roleName}</span>.
                                    Your dashboard has been dynamically filtered to show only the features you are authorized to access.
                                </p>
                            </div>
                        )}

                        {activeFeature ? renderFeature() : (
                            <div className={`rounded-2xl shadow-sm border overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                                <div className={`px-6 py-5 border-b flex items-center ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-slate-50/50'}`}>
                                    <div className={`p-2 rounded-lg ${activeModule.color} text-white mr-4`}>
                                        <activeModule.icon className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeModule.title}</h3>
                                        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{activeModule.features.length} authorized features in this module</p>
                                    </div>
                                </div>
                                <ul className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
                                    {activeModule.features.map((feature, idx) => (
                                        <li
                                            key={idx}
                                            onClick={() => setActiveFeature(feature.name)}
                                            className={`px-6 py-4 flex items-center group cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}
                                        >
                                            <div className="flex-shrink-0 mr-4">
                                                <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-semibold text-sm ${isDark ? 'bg-blue-900/30 border-blue-800/50 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>
                                                    {idx + 1}
                                                </div>
                                            </div>
                                            <div className="flex-1">
                                                <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{feature.name}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">Click to access this module</p>
                                            </div>
                                            <ChevronRight className={`h-5 w-5 transition-colors ${isDark ? 'text-slate-600 group-hover:text-blue-400' : 'text-slate-300 group-hover:text-blue-500'}`} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default function App() {
    // Read from sessionStorage to survive page refreshes, will be empty on new tabs
    const [user, setUser] = useState(() => {
        const savedUser = sessionStorage.getItem('authUser');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [isDark, setIsDark] = useState(() => {
        const savedTheme = sessionStorage.getItem('isDarkTheme');
        if (savedTheme !== null) return JSON.parse(savedTheme);
        if (typeof window !== 'undefined') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches;
        }
        return false;
    });

    const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);

    const toggleTheme = () => {
        const newTheme = !isDark;
        setIsDark(newTheme);
        sessionStorage.setItem('isDarkTheme', JSON.stringify(newTheme));
    };

    const handleLogin = (userData) => {
        sessionStorage.setItem('loginTime', Date.now().toString());
        sessionStorage.setItem('authUser', JSON.stringify(userData));
        setUser(userData);
        setShowTimeoutWarning(false);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        sessionStorage.removeItem('authUser');
        sessionStorage.removeItem('loginTime');
        setUser(null);
        setShowTimeoutWarning(false);
    };

    // Auto-logout and Warning functionality check
    useEffect(() => {
        if (!user) return;

        const checkSession = () => {
            const loginTimeStr = sessionStorage.getItem('loginTime');
            if (!loginTimeStr) return;

            const loginTime = parseInt(loginTimeStr, 10);
            const now = Date.now();
            const elapsed = now - loginTime;

            const SESSION_LIMIT = 3 * 60 * 60 * 1000; // 3 hours
            const WARNING_TIME = 5 * 60 * 1000; // 5 minutes 
            const WARNING_THRESHOLD = SESSION_LIMIT - WARNING_TIME;

            if (elapsed >= SESSION_LIMIT) {
                // Time is up
                handleLogout();
            } else if (elapsed >= WARNING_THRESHOLD) {
                // Show warning 5 mins prior
                setShowTimeoutWarning(true);
            } else {
                setShowTimeoutWarning(false);
            }
        };

        // Check immediately on mount/refresh
        checkSession();
        
        // Loop check every 10 seconds to save performance
        const intervalId = setInterval(checkSession, 10000);

        return () => clearInterval(intervalId);
    }, [user]);

    useEffect(() => {
        const handleUnauthorized = () => {
            handleLogout();
        };
        window.addEventListener('auth:unauthorized', handleUnauthorized);
        return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
    }, []);

    return (
        <BranchProvider user={user}>
            <div className={isDark ? 'dark' : ''}>
                {showTimeoutWarning && (
                    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-red-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center space-x-3 border-2 border-red-400">
                        <AlertTriangle className="h-5 w-5 animate-pulse" />
                        <span className="font-medium text-sm">Session expiring in less than 5 minutes. Please save your work!</span>
                    </div>
                )}
                {!user ? (
                    <LoginScreen onLogin={handleLogin} isDark={isDark} toggleTheme={toggleTheme} />
                ) : (
                    <Dashboard user={user} onLogout={handleLogout} isDark={isDark} toggleTheme={toggleTheme} />
                )}
            </div>
        </BranchProvider>
    );
}