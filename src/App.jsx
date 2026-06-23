import React, { useState } from 'react';
import { 
  Building2, ShieldCheck, CarFront, Users, Wrench, 
  MessageSquare, BarChart3, LogOut, LayoutDashboard, 
  ChevronRight, Lock, Mail, Bell, Search, Loader2
} from 'lucide-react';

// --- RBAC CONFIGURATION ---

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
      { name: 'Emergency Alert System', roles: ['SA', 'CEO', 'BM', 'SM'] },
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
      // Connects to the local backend during dev, or Render URL in production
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
      setError('Failed to connect to the server. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-blue-600">
          <Building2 size={48} strokeWidth={1.5} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900">
          Smart BMS
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Unified Building Management System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-2xl sm:px-10 border border-slate-100">
          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-lg">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700">Email address</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-slate-300 rounded-lg border py-2"
                  placeholder="admin@techpark.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-slate-300 rounded-lg border py-2"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-70"
              >
                {isLoading ? <Loader2 className="animate-spin h-5 w-5 mr-2" /> : null}
                {isLoading ? 'Authenticating...' : 'Sign in to Workspace'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const Dashboard = ({ user, onLogout }) => {
  // Filter modules based on user role RBAC BEFORE setting initial state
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
          <p className="text-slate-500 mb-4">You do not have permission to view any modules.</p>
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
            <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold uppercase">
              {user.name.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-slate-400 truncate">{user.roleName}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Modules</p>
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
                <Icon className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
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
            <LogOut className="mr-3 h-5 w-5 text-slate-400" />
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
              <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 overflow-auto p-8 bg-slate-50">
          <div className="max-w-5xl mx-auto">
            
            {/* Greeting */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Welcome back, {user.name}</h2>
              <p className="mt-1 text-sm text-slate-500">
                You are logged in as <span className="font-medium text-slate-700">{user.roleName}</span>. 
                Based on your authorized role, you only have access to the features listed below.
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
                  <p className="text-sm text-slate-500">Stage-by-stage implementation plan</p>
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
                      <p className="text-xs text-slate-500 mt-0.5">Pending development in upcoming stages</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
                  </li>
                ))}
              </ul>
            </div>

            {/* Next Steps Card */}
            <div className="mt-8 bg-blue-50 border border-blue-100 rounded-2xl p-6">
              <h4 className="text-base font-bold text-blue-900 mb-2">Stage 1 Complete</h4>
              <p className="text-sm text-blue-800 mb-4">
                We have successfully mapped out the database schema and established the feature taxonomy. 
                The next stage will involve building out the <strong>Organization & Building Management</strong> CRUD interfaces, connecting to the Neon database via the Render backend.
              </p>
              <button className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors shadow-sm">
                Acknowledge & Proceed to Stage 2
              </button>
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