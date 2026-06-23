import React, { useState } from 'react';
import { 
  Building2, ShieldCheck, CarFront, Users, Wrench, 
  MessageSquare, BarChart3, LogOut, LayoutDashboard, 
  ChevronRight, Bell, Search, Loader2
} from 'lucide-react';

// --- RBAC FEATURE MATRIX ---
const FEATURE_MODULES = [
  {
    id: 'facility',
    title: 'Building & Facility',
    icon: Building2,
    color: 'bg-blue-500',
    features: [
      { name: 'Organization Management', roles: ['SA'] },
      { name: 'Branch Management', roles: ['SA', 'CEO', 'BM'] },
      { name: 'Building Management', roles: ['SA', 'CEO', 'BM', 'MM'] },
      { name: 'Floor Management', roles: ['SA', 'CEO', 'BM', 'MM'] },
      { name: 'Room Management', roles: ['SA', 'CEO', 'BM', 'MM', 'SM'] },
      { name: 'Facility Issue Management', roles: ['SA', 'BM', 'MM', 'MS', 'EMP'] },
      { name: 'Maintenance Work Orders', roles: ['SA', 'MM', 'MS'] },
      { name: 'Maintenance History Tracking', roles: ['SA', 'MM', 'MS'] },
      { name: 'Asset Management', roles: ['SA', 'CEO', 'BM', 'IT', 'MM'] },
      { name: 'Asset Lifecycle Management', roles: ['SA', 'IT', 'MM'] },
      { name: 'Utility Consumption Monitoring', roles: ['SA', 'CEO', 'BM', 'MM'] },
      { name: 'Room Booking System', roles: ['SA', 'BM', 'EMP'] }
    ]
  },
  {
    id: 'security',
    title: 'Security & Access',
    icon: ShieldCheck,
    color: 'bg-red-500',
    features: [
      { name: 'Access Permission Management', roles: ['SA', 'SM', 'SS'] },
      { name: 'Access Logging', roles: ['SA', 'SM', 'SS'] },
      { name: 'Security Incident Management', roles: ['SA', 'SM', 'SS'] },
      { name: 'Emergency Alert System', roles: ['SA', 'CEO', 'BM', 'SM'] }
    ]
  },
  {
    id: 'parking',
    title: 'Smart Parking',
    icon: CarFront,
    color: 'bg-emerald-500',
    features: [
      { name: 'Smart Parking Management', roles: ['SA', 'BM', 'SM'] },
      { name: 'Parking Reservation System', roles: ['SA', 'BM', 'EMP'] },
      { name: 'Parking Utilization Analytics', roles: ['SA', 'BM', 'SM'] }
    ]
  },
  {
    id: 'workforce',
    title: 'Workforce Management',
    icon: Users,
    color: 'bg-purple-500',
    features: [
      { name: 'Employee Management', roles: ['SA', 'CEO', 'HR', 'BM', 'DM'] },
      { name: 'Role-Based Access Control (RBAC)', roles: ['SA'] },
      { name: 'Attendance Management', roles: ['SA', 'HR', 'BM', 'DM', 'EMP'] },
      { name: 'Leave Management', roles: ['SA', 'HR', 'BM', 'DM', 'EMP'] },
      { name: 'Payroll Management', roles: ['SA', 'HR', 'CEO'] },
      { name: 'Employee Self-Service Portal', roles: ['EMP'] }
    ]
  },
  {
    id: 'operations',
    title: 'Operations & Support',
    icon: Wrench,
    color: 'bg-orange-500',
    features: [
      { name: 'Ticket Management System', roles: ['SA', 'CEO', 'BM', 'IT', 'MM', 'EMP'] },
      { name: 'Ticket Comments & Collaboration', roles: ['SA', 'IT', 'MM', 'EMP'] },
      { name: 'Department Management', roles: ['SA', 'CEO', 'BM', 'HR'] }
    ]
  },
  {
    id: 'communication',
    title: 'Communication',
    icon: MessageSquare,
    color: 'bg-teal-500',
    features: [
      { name: 'Messaging System', roles: ['SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'] },
      { name: 'Notification Center', roles: ['SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'] },
      { name: 'Knowledge Base', roles: ['SA', 'HR', 'IT', 'EMP'] }
    ]
  },
  {
    id: 'analytics',
    title: 'Analytics & AI',
    icon: BarChart3,
    color: 'bg-indigo-500',
    features: [
      { name: 'Organization Galaxy', roles: ['SA', 'CEO', 'HR', 'BM'] },
      { name: 'Facility Heatmap', roles: ['SA', 'CEO', 'BM', 'MM'] },
      { name: 'Reports & Analytics Dashboard', roles: ['SA', 'CEO', 'BM', 'HR', 'IT', 'MM', 'SM'] },
      { name: 'Audit Log Management', roles: ['SA', 'IT'] },
      { name: 'AI Ticket Classification', roles: ['SA', 'IT', 'MM'] },
      { name: 'Predictive Maintenance', roles: ['SA', 'MM'] },
      { name: 'Resource Utilization Analytics', roles: ['SA', 'CEO', 'BM'] },
      { name: 'Executive Decision Dashboard', roles: ['SA', 'CEO'] },
      { name: 'AI Command Center', roles: ['SA', 'CEO'] }
    ]
  }
];

// --- ISOMETRIC CUBE SVG HELPER ---
const IsometricCube = ({ x, y, color = 'white', scale = 1 }) => {
  // Define color palettes based on the requested theme
  const palettes = {
    white: { top: '#ffffff', left: '#f4f4f5', right: '#e4e4e7', stroke: '#18181b' },
    orange: { top: '#fbd38d', left: '#f6ad55', right: '#dd6b20', stroke: '#18181b' },
    green: { top: '#9ae6b4', left: '#68d391', right: '#38a169', stroke: '#18181b' },
    maroon: { top: '#f687b3', left: '#d53f8c', right: '#97266d', stroke: '#18181b' },
    grid: { top: 'transparent', left: 'transparent', right: 'transparent', stroke: '#d4d4d8' }
  };
  
  const p = palettes[color];
  // Base dimensions for isometric grid (width: 40, height: 20 per face)
  const w = 40 * scale;
  const h = 20 * scale;
  const depth = 45 * scale;

  return (
    <g transform={`translate(${x}, ${y})`} strokeLinejoin="round">
      {/* Right Face */}
      <polygon points={`${w},0 ${w},${depth} 0,${depth+h} 0,${h}`} fill={p.right} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
      {/* Left Face */}
      <polygon points={`${-w},0 ${-w},${depth} 0,${depth+h} 0,${h}`} fill={p.left} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
      {/* Top Face */}
      <polygon points={`0,0 ${w},${-h} 0,${-h*2} ${-w},${-h}`} fill={p.top} stroke={p.stroke} strokeWidth={color === 'grid' ? 1 : 1.5} />
    </g>
  );
};

// --- COMPONENTS ---

const LoginScreen = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        onLogin({ name: data.name, roleCode: data.roleCode, roleName: data.roleName });
      } else {
        setError(data.error || 'Invalid credentials.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to the server. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-4 sm:p-8 font-sans selection:bg-slate-200">
      <div className="bg-white rounded-[2rem] shadow-2xl shadow-slate-200/50 w-full max-w-6xl min-h-[650px] flex flex-col md:flex-row overflow-hidden border border-slate-100 relative">
        
        {/* Left Side: Clean Form */}
        <div className="w-full md:w-5/12 p-10 md:p-16 lg:p-20 flex flex-col justify-center relative z-10 bg-white">
          
          {/* Minimalist Logo */}
          <div className="flex items-center mb-16">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M12 2V12L19 19" stroke="#E11D48" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h1 className="text-[2.25rem] leading-[1.15] font-extrabold text-slate-900 tracking-tight mb-12">
            Sign in to Smart BMS<br />Analysis Dashboard
          </h1>

          <form onSubmit={handleLogin} className="space-y-8">
            {error && (
              <div className="text-red-500 text-sm font-medium">
                {error}
              </div>
            )}

            <div className="relative">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                className="w-full border-0 border-b-2 border-slate-200 focus:border-slate-900 focus:ring-0 px-0 py-2 text-slate-900 bg-transparent placeholder-slate-300 font-medium text-base transition-colors"
                placeholder="peter.parker@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="relative">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                required
                className="w-full border-0 border-b-2 border-slate-200 focus:border-slate-900 focus:ring-0 px-0 py-2 text-slate-900 bg-transparent placeholder-slate-300 font-medium text-base transition-colors"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="flex items-center mt-6">
              <input
                id="remember_me"
                type="checkbox"
                className="h-4 w-4 text-slate-900 border-slate-300 rounded focus:ring-slate-900 focus:ring-offset-0 cursor-pointer"
              />
              <label htmlFor="remember_me" className="ml-2 block text-xs text-slate-500 font-medium cursor-pointer">
                Remember me
              </label>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="bg-[#18181B] hover:bg-black text-white px-8 py-3.5 rounded-full text-sm font-semibold transition-all transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100 flex items-center shadow-lg shadow-slate-900/20"
              >
                {isLoading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Isometric Illustration */}
        <div className="hidden md:flex w-7/12 bg-[#FAFAFA] items-center justify-center relative overflow-hidden border-l border-slate-100">
          {/* Subtle background radial gradient for depth */}
          <div className="absolute inset-0 bg-radial-gradient from-white to-transparent opacity-60"></div>
          
          <svg className="w-full h-full max-w-[800px]" viewBox="-300 -200 600 500" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(0, 50)">
              {/* --- BACKGROUND GRID --- */}
              <g opacity="0.4">
                <IsometricCube x={0} y={150} scale={3.5} color="grid" />
                <path d="M-140,150 L-140,250 M140,150 L140,250 M-70,115 L-70,215 M70,115 L70,215 M0,80 L0,180" stroke="#d4d4d8" strokeWidth="1" />
                <path d="M-140,250 L0,320 L140,250" stroke="#d4d4d8" fill="none" strokeWidth="1"/>
                <path d="M-70,215 L0,250 L70,215" stroke="#d4d4d8" fill="none" strokeWidth="1"/>
                {/* Circuit board traces */}
                <path d="M-180,180 L-140,200 L-140,220" fill="none" stroke="#a1a1aa" strokeWidth="1.5" strokeLinejoin="round"/>
                <circle cx="-140" cy="220" r="2" fill="#a1a1aa" />
                <path d="M180,120 L120,150 L120,180" fill="none" stroke="#a1a1aa" strokeWidth="1.5" strokeLinejoin="round"/>
                <circle cx="120" cy="180" r="2" fill="#a1a1aa" />
              </g>

              {/* --- BASE CUBES (WHITE/GREY) --- */}
              {/* Bottom Layer */}
              <IsometricCube x={0} y={120} color="white" />
              <IsometricCube x={-40} y={100} color="white" />
              <IsometricCube x={40} y={100} color="white" />
              <IsometricCube x={-80} y={80} color="white" />
              <IsometricCube x={0} y={80} color="white" />
              <IsometricCube x={80} y={80} color="white" />
              
              {/* Middle Layer */}
              <IsometricCube x={-40} y={55} color="white" />
              <IsometricCube x={0} y={75} color="white" />
              <IsometricCube x={40} y={55} color="white" />
              <IsometricCube x={0} y={35} color="white" />

              {/* --- FLOATING ACCENT CUBES --- */}
              <g transform="translate(-160, 160)">
                <IsometricCube x={0} y={0} color="white" />
                <IsometricCube x={40} y={-20} color="white" />
                <IsometricCube x={0} y={-45} color="green" /> {/* Green Accent */}
              </g>

              <g transform="translate(180, 140)">
                <IsometricCube x={0} y={0} color="maroon" /> {/* Maroon Accent */}
              </g>

              {/* --- TOP CUBES (ORANGE CLUSTER) --- */}
              <g transform="translate(0, -20)">
                {/* Connecting lines from base to top cluster */}
                <path d="M-40,55 L-40,0 M40,55 L40,0 M0,35 L0,-20 M0,75 L0,20" stroke="#d4d4d8" strokeWidth="1.5" strokeDasharray="4 4" />
                
                <IsometricCube x={-40} y={0} color="orange" />
                <IsometricCube x={0} y={20} color="orange" />
                <IsometricCube x={40} y={0} color="orange" />
                
                <IsometricCube x={-40} y={-45} color="orange" />
                <IsometricCube x={0} y={-25} color="orange" />
                <IsometricCube x={40} y={-45} color="orange" />
                
                <IsometricCube x={0} y={-70} color="orange" />
              </g>
              
            </g>
          </svg>
        </div>

      </div>
    </div>
  );
};

const Dashboard = ({ user, onLogout }) => {
  const allowedModules = FEATURE_MODULES.map(module => ({
    ...module,
    features: module.features.filter(f => f.roles.includes(user.roleCode))
  })).filter(module => module.features.length > 0);

  const [activeModule, setActiveModule] = useState(allowedModules[0] || null);

  if (!activeModule) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-slate-400 mb-4" />
          <h2 className="text-xl font-bold text-slate-700">Access Denied</h2>
          <p className="text-slate-500 mb-4">Your role ({user.roleName}) has no authorized features.</p>
          <button onClick={onLogout} className="text-blue-600 hover:underline">Return to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <Building2 className="h-6 w-6 text-blue-400 mr-3" />
          <span className="text-lg font-bold tracking-wide">Smart BMS</span>
        </div>
        
        <div className="p-4 border-b border-slate-800">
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
                onClick={() => setActiveModule(module)}
                className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  isActive 
                    ? 'bg-blue-600 text-white' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {module.title}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={onLogout}
            className="flex items-center w-full px-3 py-2 text-sm font-medium text-slate-300 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5 shrink-0 text-slate-400" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center">
            <h1 className="text-xl font-semibold text-slate-800 flex items-center">
              <LayoutDashboard className="mr-2 h-5 w-5 text-slate-500" />
              Platform Overview
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search..." 
                className="pl-9 pr-4 py-1.5 border border-slate-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50 w-64"
              />
            </div>
            <button className="text-slate-400 hover:text-slate-600 relative">
              <Bell className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-auto p-8 bg-slate-50">
          <div className="max-w-5xl mx-auto">
            
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Welcome, {user.name}</h2>
              <p className="mt-1 text-sm text-slate-500">
                You are securely logged in as a <span className="font-medium text-slate-700">{user.roleName}</span>. 
                Your dashboard has been dynamically filtered to show only the features you are authorized to access.
              </p>
            </div>

            {/* Feature List for Active Module */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-200 flex items-center bg-slate-50/50">
                <div className={`p-2 rounded-lg ${activeModule.color} text-white mr-4`}>
                  <activeModule.icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{activeModule.title}</h3>
                  <p className="text-sm text-slate-500">{activeModule.features.length} authorized features in this module</p>
                </div>
              </div>
              <ul className="divide-y divide-slate-100">
                {activeModule.features.map((feature, idx) => (
                  <li key={idx} className="px-6 py-4 flex items-center hover:bg-slate-50 transition-colors group cursor-pointer">
                    <div className="flex-shrink-0 mr-4">
                      <div className="h-8 w-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm">
                        {idx + 1}
                      </div>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">{feature.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Feature deployment scheduled for next stage</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  return <Dashboard user={user} onLogout={() => setUser(null)} />;
}