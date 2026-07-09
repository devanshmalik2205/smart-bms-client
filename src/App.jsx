import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import apiClient from './services/apiClient';
import { fetchWorkforcePermissions, hasWorkforceAccess, subscribeToWorkforcePermissions } from './config/workforceConfig';

import {
    Building2, ShieldCheck, CarFront, Users, Wrench,
    MessageSquare, BarChart3, LogOut, LayoutDashboard,
    ChevronRight, Bell, Search, Loader2, Sun, Moon, AlertTriangle,
    ShieldOff, Menu, X
} from 'lucide-react';

import OrganizationManagement from './components/OrganizationManagement';
import SmartParkingManagement from './components/SmartParkingManagement';
import MessagingSystem from './components/MessagingSystem';
import BuildingManagement from './components/BuildingManagement';
import EmployeeManagement from './components/EmployeeManagement';
import RoleBasedAccessControl from './components/RoleBasedAccessControl';
import AttendanceManagement from './components/AttendanceManagement';
import LeaveManagement from './components/LeaveManagement';
import PayrollManagement from './components/PayrollManagement';
import NotificationCenter from './components/NotificationCenter';
import KnowledgeBase from './components/KnowledgeBase';
import ParkingUtilizationAnalytics from './components/ParkingUtilizationAnalytics';
import AssetManagement from './components/AssetManagement';
import OrganizationGalaxy from './components/OrganizationGalaxy';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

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
            { name: 'Employee Management', roles: ['PA', 'SA', 'CEO', 'HR', 'BM', 'DM', 'MM', 'SM', 'IT', 'EMP'] },
            { name: 'Role-Based Access Control (RBAC)', roles: ['PA', 'SA', 'IT'] },
            { name: 'Attendance Management', roles: ['PA', 'SA', 'HR', 'BM', 'DM', 'MM', 'SM', 'EMP', 'SS', 'MS', 'CEO'] },
            { name: 'Leave Management', roles: ['PA', 'SA', 'HR', 'BM', 'DM', 'MM', 'SM', 'EMP', 'SS', 'MS', 'CEO'] },
            { name: 'Payroll Management', roles: ['PA', 'SA', 'HR', 'CEO', 'EMP', 'SS', 'MS'] }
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
        white:  { top: isDark ? '#334155' : '#ffffff', left: isDark ? '#1e293b' : '#f4f4f5', right: isDark ? '#0f172a' : '#e4e4e7', stroke: strokeColor },
        orange: { top: '#fbd38d', left: '#f6ad55', right: '#dd6b20', stroke: strokeColor },
        green:  { top: '#9ae6b4', left: '#68d391', right: '#38a169', stroke: strokeColor },
        maroon: { top: '#f687b3', left: '#d53f8c', right: '#97266d', stroke: strokeColor },
        grid:   { top: 'transparent', left: 'transparent', right: 'transparent', stroke: gridStroke }
    };
    const p = palettes[color];
    const w = 40 * scale, h = 20 * scale, depth = 45 * scale;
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
                status: data.status || 'active',
                orgId: data.orgId,
                branch_id: data.branch_id
            });
        } catch (err) {
            setError(err.response?.data?.error || 'Invalid credentials or server error.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={`h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans transition-colors duration-300 ${isDark ? 'bg-[#030712]' : 'bg-slate-100'}`}>
            <style>{`
                @keyframes cubeUp { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
                @keyframes cubeDown { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(12px); } }
                @keyframes cubeIsoRight { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(12px, -6px); } }
                @keyframes cubeIsoLeft { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-12px, -6px); } }
                .cube-anim-up { animation: cubeUp 4s ease-in-out infinite; }
                .cube-anim-down { animation: cubeDown 4.5s ease-in-out infinite; }
                .cube-anim-right { animation: cubeIsoRight 5s ease-in-out infinite; }
                .cube-anim-left { animation: cubeIsoLeft 5.5s ease-in-out infinite; }
            `}</style>
            
            <div className={`rounded-[2rem] w-full max-w-5xl h-[600px] flex flex-col md:flex-row overflow-hidden border relative transition-colors duration-300 ${isDark ? 'bg-[#0F1623] shadow-2xl shadow-black/80 border-slate-800' : 'bg-white shadow-2xl shadow-slate-300/50 border-slate-200'}`}>
                
                {/* Left Form Pane */}
                <div className={`w-full md:w-5/12 p-10 md:p-12 flex flex-col justify-center relative z-10 transition-colors duration-300 ${isDark ? 'bg-[#0B121E]' : 'bg-white'}`}>
                    
                    {/* Theme Toggle */}
                    <div className="absolute top-8 left-10">
                        <button type="button" onClick={toggleTheme} className={`p-2 rounded-full border transition-all ${isDark ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800' : 'border-slate-300 text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`} aria-label="Toggle Dark Mode">
                            {isDark ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>

                    <div className="mt-12">
                        <h1 className={`text-3xl md:text-4xl font-extrabold tracking-tight mb-8 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            Sign in to Smart<br/>BMS Dashboard
                        </h1>
                        
                        <form onSubmit={handleLogin} className="space-y-5">
                            {error && <div className={`px-4 py-3 rounded-xl text-xs font-medium border ${isDark ? 'text-red-400 bg-red-900/20 border-red-800/50' : 'text-red-600 bg-red-50 border-red-100'}`}>{error}</div>}
                            
                            <div className="relative">
                                <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Email Address</label>
                                <input type="email" required className={`w-full border-0 border-b focus:ring-0 px-0 py-2 bg-transparent font-medium text-sm transition-colors ${isDark ? 'border-slate-700 focus:border-white text-white placeholder-slate-700' : 'border-slate-300 focus:border-slate-900 text-slate-900 placeholder-slate-300'}`} placeholder="peter.parker@mail.com" value={email} onChange={e => setEmail(e.target.value)} />
                            </div>
                            
                            <div className="relative pt-2">
                                <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Password</label>
                                <input type="password" required className={`w-full border-0 border-b focus:ring-0 px-0 py-2 bg-transparent font-medium text-sm transition-colors tracking-widest ${isDark ? 'border-slate-700 focus:border-white text-white placeholder-slate-700' : 'border-slate-300 focus:border-slate-900 text-slate-900 placeholder-slate-300'}`} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
                            </div>

                            <div className="flex items-center pt-2">
                                <input type="checkbox" id="remember" className={`rounded-sm border-slate-600 bg-transparent w-3.5 h-3.5 focus:ring-0 focus:ring-offset-0 cursor-pointer ${isDark ? 'text-white' : 'text-slate-900'}`} />
                                <label htmlFor="remember" className={`ml-2 text-xs font-medium cursor-pointer ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Remember me</label>
                            </div>
                            
                            <div className="pt-6">
                                <button type="submit" disabled={isLoading} className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center shadow-lg ${isDark ? 'bg-white text-slate-900 shadow-white/10 hover:bg-slate-200' : 'bg-slate-900 text-white shadow-slate-900/20 hover:bg-black'}`}>
                                    {isLoading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                                    {isLoading ? 'Signing in...' : 'Sign in'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* Right Illustration Pane */}
                <div className={`hidden md:flex w-7/12 items-center justify-center relative overflow-hidden border-l transition-colors duration-300 ${isDark ? 'bg-[#141B2D] border-[#1E293B]' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="w-full h-full max-w-[800px] flex items-center justify-center p-8">
                        <svg viewBox="-300 -200 600 500" className="w-full h-auto drop-shadow-2xl" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                            <g transform="translate(0, 50)">
                                <g opacity={isDark ? "0.4" : "0.5"}>
                                    <IsometricCube x={0} y={150} scale={4.5} color="grid" isDark={isDark} />
                                </g>
                                
                                {/* Expanded White Base */}
                                <IsometricCube x={0} y={120} color="white" isDark={isDark} />
                                <IsometricCube x={-40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={-80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={-120} y={60} color="white" isDark={isDark} />
                                <IsometricCube x={120} y={60} color="white" isDark={isDark} />
                                <IsometricCube x={-160} y={40} color="white" isDark={isDark} />
                                <IsometricCube x={160} y={40} color="white" isDark={isDark} />
                                
                                {/* Floating White Cubes */}
                                <IsometricCube x={-40} y={55} color="white" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.2s' }} />
                                <IsometricCube x={40} y={55} color="white" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.2s' }} />
                                <IsometricCube x={-80} y={30} color="white" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.7s' }} />
                                <IsometricCube x={80} y={30} color="white" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '1.5s' }} />
                                <IsometricCube x={-120} y={10} color="white" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.9s' }} />
                                <IsometricCube x={120} y={10} color="white" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.4s' }} />
                                
                                {/* Green Side Structure */}
                                <g transform="translate(-150, 160)">
                                    <IsometricCube x={0} y={0} color="green" isDark={isDark} />
                                    <IsometricCube x={-40} y={-20} color="green" isDark={isDark} />
                                    <IsometricCube x={40} y={-20} color="green" isDark={isDark} />
                                    <IsometricCube x={-80} y={-40} color="green" isDark={isDark} />
                                    <IsometricCube x={0} y={-45} color="green" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.5s' }} />
                                    <IsometricCube x={-40} y={-65} color="green" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.1s' }} />
                                    <IsometricCube x={-80} y={-85} color="green" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.2s' }} />
                                </g>
                                
                                {/* Maroon Side Structure */}
                                <g transform="translate(150, 140)">
                                    <IsometricCube x={0} y={0} color="maroon" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.3s' }} />
                                    <IsometricCube x={-40} y={20} color="maroon" isDark={isDark} />
                                    <IsometricCube x={40} y={20} color="maroon" isDark={isDark} />
                                    <IsometricCube x={80} y={40} color="maroon" isDark={isDark} />
                                    <IsometricCube x={-40} y={-25} color="maroon" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.9s' }} />
                                    <IsometricCube x={0} y={-40} color="maroon" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.4s' }} />
                                    <IsometricCube x={40} y={-20} color="maroon" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.5s' }} />
                                </g>
                                
                                {/* Central Orange Stack (Taller & Wider) */}
                                <g transform="translate(0, -20)">
                                    {/* Base Layer */}
                                    <IsometricCube x={-80} y={-20} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.5s' }} />
                                    <IsometricCube x={80} y={-20} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.2s' }} />
                                    
                                    {/* Core Layer 1 */}
                                    <IsometricCube x={-40} y={0} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.1s' }} />
                                    <IsometricCube x={0} y={20} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.5s' }} />
                                    <IsometricCube x={40} y={0} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.8s' }} />
                                    
                                    {/* Core Layer 2 */}
                                    <IsometricCube x={0} y={-40} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.4s' }} />
                                    <IsometricCube x={-40} y={-40} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.1s' }} />
                                    <IsometricCube x={40} y={-40} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.6s' }} />
                                    
                                    {/* Core Layer 3 */}
                                    <IsometricCube x={0} y={-80} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.3s' }} />
                                    <IsometricCube x={-40} y={-80} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.7s' }} />
                                    <IsometricCube x={40} y={-80} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.9s' }} />
                                    
                                    {/* Top Spire */}
                                    <IsometricCube x={0} y={-120} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.2s' }} />
                                    <IsometricCube x={0} y={-160} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '1.7s' }} />
                                    
                                    {/* Floating Orbits */}
                                    <IsometricCube x={-120} y={-60} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.3s' }} />
                                    <IsometricCube x={120} y={-100} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.1s' }} />
                                </g>
                            </g>
                        </svg>
                    </div>
                </div>
            </div>
        </div>
    );
};

const getFeatureDisplayInfo = (name, roleCode) => {
    const isEmpOrStaff = ['EMP', 'MS', 'SS'].includes(String(roleCode || '').toUpperCase());
    if (!isEmpOrStaff) {
        return {
            title: name,
            desc: 'Click to access this functionality in your workspace'
        };
    }
    switch (name) {
        case 'Employee Management':
            return { title: 'My Profile', desc: 'View your personal information, designation, and branch assignment' };
        case 'Attendance Management':
            return { title: 'My Attendance', desc: 'Check in, check out, and view your daily work hours' };
        case 'Leave Management':
            return { title: 'My Leaves', desc: 'Submit new leave requests and check approval status' };
        case 'Payroll Management':
            return { title: 'My Payslips', desc: 'View monthly payslips, salary breakdowns, and net payouts' };
        default:
            return { title: name, desc: 'Click to access this functionality in your workspace' };
    }
};

const ALL_WORKFORCE_TABS = [
    'Employee Management',
    'Role-Based Access Control (RBAC)',
    'Attendance Management',
    'Leave Management',
    'Payroll Management'
];

const WorkforceManagementView = ({ initialFeature, user, onBack, isDark, onUpdateUser }) => {
    const roleCode = user?.roleCode || 'EMP';
    const stNormUser = String(user?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
    const isTerminatedUser = stNormUser === 'terminated' || stNormUser === 'inactive';
    const [permissions, setPermissions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = subscribeToWorkforcePermissions((res) => {
            if (Array.isArray(res) && res.length > 0) setPermissions(res);
        });
        fetchWorkforcePermissions().then((res) => {
            setPermissions(res);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const workforceTabs = useMemo(() => {
        if (isTerminatedUser && ['EMP', 'MS', 'SS'].includes(String(roleCode || '').toUpperCase())) {
            return ['Employee Management']; // Terminated employees can ONLY view My Profile / Red ID Card
        }
        return ALL_WORKFORCE_TABS.filter((tab) => {
            return hasWorkforceAccess(permissions, roleCode, tab, 'read');
        });
    }, [permissions, roleCode, isTerminatedUser]);

    const [selectedFeature, setSelectedFeature] = useState(() => {
        return localStorage.getItem('last_workforce_tab') || initialFeature || 'Employee Management';
    });

    const handleSelectTab = (tab) => {
        setSelectedFeature(tab);
        try {
            localStorage.setItem('last_workforce_tab', tab);
        } catch (e) {
            console.warn('Failed to save last_workforce_tab to localStorage', e);
        }
    };

    // Once permissions are loaded, resolve the correct tab to show (`Bug #100`).
    // If initialFeature or stored tab is accessible, prefer it. Otherwise fall back to the first allowed tab.
    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (workforceTabs.length === 0) return;
        if (workforceTabs.includes(selectedFeature)) {
            // keep current
        } else if (workforceTabs.includes(initialFeature)) {
            handleSelectTab(initialFeature);
        } else {
            handleSelectTab(workforceTabs[0]);
        }
    }, [initialFeature, workforceTabs, selectedFeature]); // eslint-disable-line react-hooks/exhaustive-deps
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
            <div className={`rounded-2xl border p-12 text-center ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                <ShieldCheck className={`h-12 w-12 mx-auto mb-3 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Access Restricted</h3>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    You do not have permission to access any Workforce Management modules.
                </p>
                <button onClick={onBack} className="mt-4 text-sm font-semibold text-blue-500 hover:underline">
                    Back to Modules
                </button>
            </div>
        );
    }

    const renderSelectedFeature = () => {
        switch (selectedFeature) {
            case 'Employee Management': return <EmployeeManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} onUpdateUser={onUpdateUser} />;
            case 'Role-Based Access Control (RBAC)': return <RoleBasedAccessControl user={user} permissions={permissions} onBack={onBack} isDark={isDark} onPermissionsChange={(newPerms) => setPermissions(newPerms)} />;
            case 'Attendance Management': return <AttendanceManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Leave Management': return <LeaveManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            case 'Payroll Management': return <PayrollManagement user={user} permissions={permissions} onBack={onBack} isDark={isDark} />;
            default: return null;
        }
    };

    return (
        <div className="space-y-4 md:space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className={`rounded-2xl md:rounded-3xl border p-2 ${isTerminatedUser ? 'border-rose-600/80 bg-gradient-to-r from-rose-950/80 via-slate-900 to-rose-950/80 shadow-lg shadow-rose-950/50' : (isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white')}`}>
                <div className="flex flex-col gap-3 p-3 md:p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <button onClick={onBack} className={`text-sm font-medium transition-colors ${isTerminatedUser ? 'text-rose-400 hover:text-rose-200' : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900')}`}>Back to Modules</button>
                        <h2 className={`mt-1 md:mt-2 text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2 ${isTerminatedUser ? 'text-rose-400' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            Workforce Management {isTerminatedUser && <span className="text-xs bg-rose-600 text-white font-mono px-2 py-0.5 rounded-full">REVOKED</span>}
                        </h2>
                    </div>
                    <div className="flex flex-wrap gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide">
                        {workforceTabs.map(f => (
                            <button key={f} onClick={() => handleSelectTab(f)} className={`whitespace-nowrap rounded-full px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm font-semibold transition-colors ${selectedFeature === f ? (isTerminatedUser ? 'bg-rose-600 text-white shadow-md shadow-rose-600/40' : 'bg-blue-600 text-white') : (isTerminatedUser ? 'bg-rose-950/60 text-rose-300 hover:bg-rose-900/60 border border-rose-500/40' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600')}`}>
                                {getFeatureDisplayInfo(f, roleCode).title.replace('Role-Based Access Control (RBAC)', 'RBAC')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            {renderSelectedFeature()}
        </div>
    );
};

const Dashboard = ({ user, onLogout, onUpdateUser, isDark, toggleTheme }) => {
    const [workforcePermissions, setWorkforcePermissions] = useState([]);
    const [liveStatus, setLiveStatus] = useState(() => user?.status || 'active');

    const pollStatus = useCallback(() => {
        if (!user) return;
        apiClient.get('/api/employees').then(res => {
            if (Array.isArray(res.data)) {
                const myEmp = res.data.find(e => String(e.employee_id) === String(user.employeeId || user.id));
                if (myEmp && myEmp.status) {
                    setLiveStatus(myEmp.status);
                    if (String(myEmp.status).trim().toLowerCase() !== String(user.status).trim().toLowerCase()) {
                        const updatedUser = { ...user, status: myEmp.status };
                        sessionStorage.setItem('authUser', JSON.stringify(updatedUser));
                        if (onUpdateUser) onUpdateUser(updatedUser);
                        window.dispatchEvent(new Event('authUserUpdated'));
                    }
                }
            }
        }).catch(() => {});
    }, [user, onUpdateUser]);

    useEffect(() => {
        pollStatus();
        const intervalId = setInterval(pollStatus, 2500);
        return () => clearInterval(intervalId);
    }, [pollStatus]);

    const effectiveUser = useMemo(() => ({
        ...user,
        status: liveStatus || user?.status || 'active'
    }), [user, liveStatus]);

    useEffect(() => {
        const unsubscribe = subscribeToWorkforcePermissions(res => {
            if (Array.isArray(res) && res.length > 0) {
                setWorkforcePermissions(res);
            }
        });
        fetchWorkforcePermissions().then(res => {
            if (Array.isArray(res) && res.length > 0) {
                setWorkforcePermissions(res);
            }
        });
        return () => unsubscribe();
    }, []);

    const stNormUser = String(effectiveUser.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
    const isTerminatedUser = stNormUser === 'terminated' || stNormUser === 'inactive';

    const allowedModules = useMemo(() => {
        if (isTerminatedUser && ['EMP', 'MS', 'SS'].includes(String(effectiveUser.roleCode || '').toUpperCase())) {
            return [{
                id: 'workforce',
                title: 'Workforce Management',
                icon: Users,
                color: 'bg-rose-600',
                features: [
                    { name: 'Employee Management', roles: [effectiveUser.roleCode] }
                ]
            }];
        }
        return FEATURE_MODULES.map(m => {
            if (m.id === 'workforce' && workforcePermissions.length > 0) {
                return {
                    ...m,
                    features: m.features.filter(f => hasWorkforceAccess(workforcePermissions, effectiveUser.roleCode, f.name, 'read'))
                };
            }
            return { ...m, features: m.features.filter(f => f.roles.includes(effectiveUser.roleCode)) };
        }).filter(m => m.features.length > 0);
    }, [effectiveUser.roleCode, workforcePermissions, isTerminatedUser]);

    const [activeModuleId, setActiveModuleId]           = useState(() => allowedModules[0]?.id || null);

    const activeModule = useMemo(() => {
        return allowedModules.find(m => m.id === activeModuleId) || allowedModules[0] || null;
    }, [allowedModules, activeModuleId]);

    const setActiveModule = useCallback((mod) => {
        setActiveModuleId(mod?.id || null);
    }, []);

    const [activeFeature, setActiveFeature]             = useState(null);
    const [targetOrgIdForBuilding, setTargetOrgIdForBuilding] = useState(null);
    const [showNotifications, setShowNotifications]     = useState(false);
    const [unreadNotifCount, setUnreadNotifCount]       = useState(0);
    const [unreadMsgCount, setUnreadMsgCount]           = useState(0);
    const [isMobileMenuOpen, setIsMobileMenuOpen]       = useState(false); // Mobile Menu State

    const notifPollRef = useRef(null);

    const pollNotifCount = useCallback(async () => {
        try {
            const res = await fetch(`${API}/api/notifications`, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': String(effectiveUser?.id || ''),
                    'x-org-id':  String(effectiveUser?.orgId || 1),
                }
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;
            const unread = data.filter(n => !n.is_read).length;
            setUnreadNotifCount(unread);
        } catch { /* silent */ }
    }, [effectiveUser]);

    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        pollNotifCount();
        notifPollRef.current = setInterval(pollNotifCount, 2500);
        return () => clearInterval(notifPollRef.current);
    }, [pollNotifCount]);

    const handleModuleChange = (module) => { 
        setActiveModule(module); 
        setActiveFeature(null); 
        setTargetOrgIdForBuilding(null); 
        setIsMobileMenuOpen(false); // Close mobile menu on select
    };
    
    const handleNavigateToBuilding = (orgId) => { setTargetOrgIdForBuilding(orgId); setActiveFeature('Building Management'); };
    const handleBackFromFeature = () => { setActiveFeature(null); setTargetOrgIdForBuilding(null); };

    const renderFeature = () => {
        switch (activeFeature) {
            case 'Organization Management':          return <OrganizationManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onNavigateToBuilding={handleNavigateToBuilding} />;
            case 'Building Management':              return <BuildingManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} targetOrgId={targetOrgIdForBuilding} />;
            case 'Employee Management':
            case 'Role-Based Access Control (RBAC)':
            case 'Attendance Management':
            case 'Leave Management':
            case 'Payroll Management':               return <WorkforceManagementView initialFeature={activeFeature} user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onUpdateUser={onUpdateUser} />;
            case 'Smart Parking Management':         return <SmartParkingManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Parking Utilization Analytics':    return <ParkingUtilizationAnalytics onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Messaging System':                 return <MessagingSystem user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onUnreadCountChange={setUnreadMsgCount} />;
            case 'Notification Center':              return <NotificationCenter user={effectiveUser} isDark={isDark} onClose={handleBackFromFeature} onUnreadCountChange={setUnreadNotifCount} fullPage={true} />;
            case 'Knowledge Base':                   return <KnowledgeBase user={effectiveUser} isDark={isDark} />;
            case 'Asset Management':                 return <AssetManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Organization Galaxy':              return <OrganizationGalaxy user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onMessageUser={(targetUser) => { window.messagingTargetUser = targetUser; setActiveFeature('Messaging System'); }} />;
            default: return (
                <div className="text-center py-20 animate-in fade-in duration-500">
                    <Wrench className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeFeature}</h3>
                    <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This feature is currently under development.</p>
                    <button onClick={handleBackFromFeature} className="mt-4 text-blue-500 hover:underline font-semibold">Go Back</button>
                </div>
            );
        }
    };

    if (!activeModule) return (
        <div className={`min-h-screen flex items-center justify-center transition-colors ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="text-center px-4">
                <ShieldCheck className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                <p className={`mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Your role ({user.roleName}) has no authorized features.</p>
                <button onClick={onLogout} className="text-blue-500 font-semibold hover:underline">Return to Login</button>
            </div>
        </div>
    );

    const totalUnread = unreadNotifCount + unreadMsgCount;

    return (
        <div className={`min-h-screen flex transition-colors duration-300 ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}>
            
            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div 
                    className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm transition-opacity"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar (Responsive) */}
            <aside className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-64 md:w-64 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-in-out border-r ${isTerminatedUser ? 'bg-gradient-to-b from-rose-950 via-slate-950 to-black border-rose-600/60 text-white' : (isDark ? 'bg-[#0f172a] border-slate-800 text-white' : 'bg-slate-900 border-slate-900 text-white shadow-2xl md:shadow-none')}`}>
                <div className={`h-16 flex items-center justify-between px-6 border-b shrink-0 ${isTerminatedUser ? 'border-rose-600/60 bg-rose-950/40' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <div className="flex items-center">
                        <Building2 className={`h-6 w-6 mr-3 ${isTerminatedUser ? 'text-rose-500' : 'text-blue-400'}`} />
                        <span className="text-lg font-bold tracking-wide">Smart BMS</span>
                    </div>
                    {/* Close button for mobile */}
                    <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden p-1 text-slate-400 hover:text-white">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className={`p-4 border-b ${isTerminatedUser ? 'border-rose-600/60 bg-rose-950/20' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <div className="flex items-center space-x-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-bold uppercase shrink-0 shadow-inner ${isTerminatedUser ? 'bg-rose-600 border border-rose-400 shadow-rose-600/50' : 'bg-blue-500'}`}>{effectiveUser.name?.charAt(0) || 'U'}</div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-medium truncate flex items-center gap-1.5">{effectiveUser.name}</p>
                            <p className={`text-xs truncate font-semibold ${isTerminatedUser ? 'text-rose-400' : 'text-slate-400'}`}>
                                {isTerminatedUser ? 'TERMINATED EMPLOYEE' : effectiveUser.roleName}
                            </p>
                        </div>
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-hide">
                    <p className={`px-3 text-xs font-semibold uppercase tracking-wider mb-3 ${isTerminatedUser ? 'text-rose-400' : 'text-slate-500'}`}>Authorized Modules</p>
                    {allowedModules.map(module => {
                        const Icon = module.icon;
                        const isActive = activeModule.id === module.id;
                        return (
                            <button key={module.id} onClick={() => handleModuleChange(module)} className={`w-full flex items-center px-3 py-3 text-sm font-medium rounded-xl transition-all ${isActive ? (isTerminatedUser ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/40 font-bold' : 'bg-blue-600 text-white shadow-lg shadow-blue-900/20') : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
                                <Icon className={`mr-3 h-5 w-5 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400'}`} />
                                {module.title}
                            </button>
                        );
                    })}
                </nav>
                <div className={`p-4 border-t ${isTerminatedUser ? 'border-rose-600/60' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <button onClick={onLogout} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-xl transition-colors ${isTerminatedUser ? 'text-rose-300 hover:text-white hover:bg-rose-900/60' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
                        <LogOut className={`mr-3 h-5 w-5 shrink-0 ${isTerminatedUser ? 'text-rose-400' : 'text-slate-400'}`} /> Sign out
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col h-screen w-full overflow-hidden">
                {isTerminatedUser && (
                    <div className="bg-gradient-to-r from-rose-700 via-red-800 to-rose-950 border-b-2 border-rose-500 px-4 sm:px-6 py-3 text-white shadow-xl flex items-center justify-between z-50 shrink-0">
                        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-extrabold tracking-wide">
                            <AlertTriangle className="h-5 w-5 text-rose-200 shrink-0 animate-pulse" />
                            <span>SECURITY LOCKDOWN: YOUR EMPLOYEE STATUS IS TERMINATED / REVOKED. ALL OTHER MODULES AND WORKSPACE FEATURES HAVE BEEN FROZEN.</span>
                        </div>
                        <span className="bg-rose-950/90 text-rose-300 border border-rose-500/60 px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-widest hidden lg:inline-flex items-center gap-1.5 shrink-0">
                            <ShieldOff className="h-3 w-3 text-rose-400" /> ACCESS REVOKED
                        </span>
                    </div>
                )}
                
                {/* Header */}
                <header className={`h-16 border-b flex items-center justify-between px-4 sm:px-6 shrink-0 transition-colors duration-300 z-10 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setIsMobileMenuOpen(true)} className={`md:hidden p-2 -ml-2 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
                            <Menu className="h-5 w-5" />
                        </button>
                        <h1 className={`text-lg sm:text-xl font-semibold flex items-center truncate ${isDark ? 'text-white' : 'text-slate-800'}`}>
                            <LayoutDashboard className={`hidden sm:block mr-2 h-5 w-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                            <span className="truncate">Platform Overview</span>
                        </h1>
                    </div>
                    
                    <div className="flex items-center space-x-2 sm:space-x-4">
                        <button onClick={toggleTheme} className={`p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200'}`} aria-label="Toggle Dark Mode">
                            {isDark ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        
                        <div className="relative hidden sm:block">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input type="text" placeholder="Search..." className={`pl-9 pr-4 py-1.5 border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-48 lg:w-64 transition-colors ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} />
                        </div>

                        {/* Notifications */}
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(prev => !prev)}
                                className={`relative p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                            >
                                <Bell className="h-5 w-5" />
                                {totalUnread > 0 && (
                                    <span className="absolute top-0 right-0 h-4 w-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                                        {totalUnread > 9 ? '9+' : totalUnread}
                                    </span>
                                )}
                            </button>

                            {showNotifications && (
                                <div className="absolute right-0 top-12 z-50 w-[90vw] sm:w-[400px]">
                                    <NotificationCenter
                                        user={effectiveUser}
                                        isDark={isDark}
                                        onClose={() => setShowNotifications(false)}
                                        onUnreadCountChange={setUnreadNotifCount}
                                        onOpenMessaging={() => { setShowNotifications(false); setActiveFeature('Messaging System'); }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
                    <div className="max-w-[1400px] mx-auto">
                        {!activeFeature && (
                            <div className="mb-6 sm:mb-8">
                                <h2 className={`text-xl sm:text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Welcome, {effectiveUser.name}</h2>
                                <p className={`mt-1 text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    You are securely logged in as a <span className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{effectiveUser.roleName}</span>.
                                    Your dashboard has been dynamically filtered to show only the features you are authorized to access.
                                </p>
                            </div>
                        )}

                        {activeFeature ? renderFeature() : (
                            <div className={`rounded-2xl shadow-sm border overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                                <div className={`px-4 sm:px-6 py-4 sm:py-5 border-b flex items-center ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-slate-50/50'}`}>
                                    <div className={`p-2.5 rounded-xl ${activeModule.color} text-white mr-4 shadow-sm`}>
                                        <activeModule.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                                    </div>
                                    <div>
                                        <h3 className={`text-base sm:text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeModule.title}</h3>
                                        <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{activeModule.features.length} authorized features in this module</p>
                                    </div>
                                </div>
                                <ul className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
                                    {activeModule.features.map((feature, idx) => {
                                        const info = getFeatureDisplayInfo(feature.name, effectiveUser.roleCode);
                                        return (
                                            <li key={idx} onClick={() => setActiveFeature(feature.name)} className={`px-4 sm:px-6 py-3.5 sm:py-4 flex items-center group cursor-pointer transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                                                <div className="flex-shrink-0 mr-4 hidden sm:block">
                                                    <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-bold text-xs ${isDark ? 'bg-blue-900/30 border-blue-800/50 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>{idx + 1}</div>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-semibold truncate ${isDark ? 'text-slate-200 group-hover:text-white' : 'text-slate-900 group-hover:text-blue-700'}`}>{info.title}</p>
                                                    <p className="text-xs text-slate-500 mt-0.5 truncate hidden sm:block">{info.desc}</p>
                                                </div>
                                                <ChevronRight className={`h-5 w-5 ml-2 transition-transform ${isDark ? 'text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1' : 'text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1'}`} />
                                            </li>
                                        );
                                    })}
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
    const [user, setUser] = useState(() => {
        const saved = sessionStorage.getItem('authUser');
        return saved ? JSON.parse(saved) : null;
    });
    const [isDark, setIsDark] = useState(() => {
        const saved = sessionStorage.getItem('isDarkTheme');
        if (saved !== null) return JSON.parse(saved);
        return typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    });
    const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);

    const toggleTheme = () => { const t = !isDark; setIsDark(t); sessionStorage.setItem('isDarkTheme', JSON.stringify(t)); };

    const handleLogin = (userData) => {
        sessionStorage.setItem('loginTime', Date.now().toString());
        sessionStorage.setItem('authUser', JSON.stringify(userData));
        setUser(userData);
        setShowTimeoutWarning(false);
    };

    const handleLogout = () => {
        sessionStorage.removeItem('authUser');
        sessionStorage.removeItem('loginTime');
        setUser(null);
        setShowTimeoutWarning(false);
    };

    useEffect(() => {
        const handleAuthUpdate = () => {
            const stored = sessionStorage.getItem('authUser');
            if (stored) {
                try {
                    setUser(JSON.parse(stored));
                } catch { /* silent */ }
            }
        };
        window.addEventListener('authUserUpdated', handleAuthUpdate);
        return () => window.removeEventListener('authUserUpdated', handleAuthUpdate);
    }, []);

    useEffect(() => {
        if (!user) return;
        const checkSession = () => {
            const loginTime = parseInt(sessionStorage.getItem('loginTime') || '0', 10);
            const elapsed = Date.now() - loginTime;
            const SESSION_LIMIT = 3 * 60 * 60 * 1000;
            const WARNING_THRESHOLD = SESSION_LIMIT - 5 * 60 * 1000;
            if (elapsed >= SESSION_LIMIT) handleLogout();
            else if (elapsed >= WARNING_THRESHOLD) setShowTimeoutWarning(true);
            else setShowTimeoutWarning(false);
        };
        checkSession();
        const id = setInterval(checkSession, 10000);
        return () => clearInterval(id);
    }, [user]);

    return (
        <div className={isDark ? 'dark' : ''}>
            {showTimeoutWarning && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[90%] sm:w-auto bg-red-500 text-white px-4 sm:px-6 py-3 rounded-2xl shadow-2xl flex items-center justify-center space-x-3 border-2 border-red-400">
                    <AlertTriangle className="h-5 w-5 animate-pulse shrink-0" />
                    <span className="font-semibold text-xs sm:text-sm text-center">Session expiring in less than 5 minutes. Please save your work!</span>
                </div>
            )}
            {!user
                ? <LoginScreen onLogin={handleLogin} isDark={isDark} toggleTheme={toggleTheme} />
                : <Dashboard user={user} onLogout={handleLogout} onUpdateUser={(u) => { sessionStorage.setItem('authUser', JSON.stringify(u)); setUser(u); window.dispatchEvent(new Event('authUserUpdated')); }} isDark={isDark} toggleTheme={toggleTheme} />
            }
        </div>
    );
}