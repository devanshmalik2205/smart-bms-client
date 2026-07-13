import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import apiClient from './services/apiClient';
import { fetchWorkforcePermissions, hasWorkforceAccess, subscribeToWorkforcePermissions } from './config/workforceConfig';

import {
    Building2, ShieldCheck, CarFront, Users, Wrench,
    MessageSquare, BarChart3, LogOut, LayoutDashboard,
    ChevronRight, Bell, Search, Loader2, Sun, Moon, AlertTriangle,
    ShieldOff, Menu, X, QrCode, Database, Laptop, Activity, MoveHorizontal, 
    GripHorizontal, Plus, Layers, BookOpen, ChevronLeft, Bold, Smile, 
    AtSign, Send, User, AlertCircle, RefreshCw, Bot, Sparkles, ChevronDown, ChevronUp, FileJson, FileText, Table, Terminal, Download
} from 'lucide-react';

import OrganizationManagement from './components/OrganizationManagement';
import SmartParkingManagement from './components/SmartParkingManagement';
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
import UtilityConsumptionMonitoring from './components/UtilityConsumption';
import TicketManagement from './components/TicketManagement';

import orgSvg from './assets/organization.svg';
import bldgSvg from './assets/building.svg';
import assetSvg from './assets/asset.svg';
import utilSvg from './assets/utility.svg';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export const getAvatarColor = (name) => {
    const colors = [
        { bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-700 dark:text-blue-400' },
        { bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-700 dark:text-emerald-400' },
        { bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-700 dark:text-purple-400' },
        { bg: 'bg-pink-100 dark:bg-pink-900/40', text: 'text-pink-700 dark:text-pink-400' },
        { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-700 dark:text-amber-400' },
        { bg: 'bg-teal-100 dark:bg-teal-900/40', text: 'text-teal-700 dark:text-teal-400' },
        { bg: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-700 dark:text-rose-400' },
        { bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-700 dark:text-indigo-400' }
    ];
    let hash = 0;
    const str = name || 'User';
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
};

const FEATURE_MODULES = [
    {
        id: 'analytics',
        title: 'Dashboard',
        icon: LayoutDashboard,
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
    },
    {
        id: 'facility',
        title: 'Building & Facility',
        icon: Building2,
        color: 'bg-blue-500',
        features: [
            { name: 'Organization Management', roles: ['PA', 'SA'] },
            { name: 'Building Management', roles: ['PA', 'SA', 'CEO', 'BM', 'MM'] },
            { name: 'Asset Management', roles: ['PA', 'SA', 'CEO', 'BM', 'IT', 'MM'] },
            { name: 'Utility Consumption Monitoring', roles: ['PA', 'SA', 'CEO', 'BM', 'MM'] }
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
            { name: 'Notification Center', roles: ['PA', 'SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'] }
        ]
    },
    {
        id: 'knowledge',
        title: 'Knowledge Base',
        icon: BookOpen,
        color: 'bg-amber-500',
        features: [
            { name: 'Knowledge Base', roles: ['PA', 'SA', 'HR', 'IT', 'EMP'] }
        ]
    }
];

const SEARCH_KEYWORDS = {
    'Building Management': ['room', 'booking', 'building', 'space', 'spaces', 'facility', 'floor', 'desk', 'workspace'],
    'Asset Management': ['asset', 'lifecycle', 'hardware', 'laptop', 'inventory', 'equipment', 'device', 'it'],
    'Utility Consumption Monitoring': ['utility', 'consumption', 'electricity', 'water', 'gas', 'energy', 'power', 'meter'],
    'Organization Management': ['branch', 'organization', 'company', 'subsidiary', 'corp', 'office', 'hq'],
    'Smart Parking Management': ['parking', 'car', 'vehicle', 'slot', 'garage', 'parking lot', 'license plate'],
    'Parking Reservation System': ['reserve parking', 'book parking', 'my parking'],
    'Parking Utilization Analytics': ['parking analytics', 'parking stats', 'occupancy'],
    'Employee Management': ['employee', 'staff', 'worker', 'profile', 'people', 'hr', 'user'],
    'Role-Based Access Control (RBAC)': ['role', 'rbac', 'access', 'permission', 'rights', 'security'],
    'Attendance Management': ['attendance', 'check in', 'check out', 'time', 'clock', 'timesheet', 'punch'],
    'Leave Management': ['leave', 'holiday', 'vacation', 'time off', 'sick', 'pto', 'absence'],
    'Payroll Management': ['payroll', 'salary', 'payslip', 'wage', 'compensation', 'pay', 'slip'],
    'Ticket Management System': ['ticket', 'support', 'issue', 'helpdesk', 'repair', 'fix', 'maintenance', 'breakdown', 'complaint'],
    'Department Management': ['department', 'unit', 'division', 'team'],
    'Messaging System': ['message', 'chat', 'communication', 'inbox', 'dm', 'text'],
    'Notification Center': ['notification', 'alert', 'bell', 'update'],
    'Knowledge Base': ['knowledge', 'article', 'faq', 'help', 'guide', 'wiki', 'kb', 'manual', 'how to'],
    'Organization Galaxy': ['galaxy', '3d', 'map', 'interactive', 'visualizer'],
    'Reports & Analytics Dashboard': ['report', 'analytics', 'dashboard', 'chart', 'graph', 'metrics', 'stats'],
    'Facility Heatmap': ['heatmap', 'density', 'crowd', 'heat'],
    'Audit Log Management': ['audit', 'log', 'history', 'trace', 'track'],
    'Predictive Maintenance': ['predictive', 'ai', 'forecast'],
};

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

const FormattedMessage = ({ text }) => {
    const lines = text.split('\n');
    return (
        <div className="space-y-1">
            {lines.map((line, i) => {
                if (line.trim() === '') return <div key={i} className="h-1.5" />;
                
                let keyCounter = 0;
                const parts = line.split(/(\*\*.*?\*\*)/g);
                const renderedParts = parts.map(part => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                        return <strong key={keyCounter++} className="font-bold">{part.slice(2, -2)}</strong>;
                    }
                    const italicParts = part.split(/(\*.*?\*)/g);
                    return italicParts.map(ip => {
                        if (ip.startsWith('*') && ip.endsWith('*')) {
                            return <em key={keyCounter++} className="italic opacity-90">{ip.slice(1, -1)}</em>;
                        }
                        return <span key={keyCounter++}>{ip}</span>;
                    });
                });

                return <p key={i} className="leading-relaxed text-sm break-words">{renderedParts}</p>;
            })}
        </div>
    );
};

const SmartBMSAssistant = ({ user, isDark }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'model', text: '👋 **Hello! I am the Smart BMS Insight Engine.**\n\nI analyze your live database to generate meaningful reports. Please select an insight below to get started:' }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen]);

    const CATEGORIZED_OPTIONS = [
        {
            category: 'Facility & Assets',
            icon: Building2,
            options: [
                { id: 'empty_rooms', label: 'Available Rooms', icon: Building2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                { id: 'asset_health', label: 'Asset Health', icon: Laptop, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                { id: 'asset_categories', label: 'Asset Types', icon: Database, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                { id: 'utility_trends', label: 'Utility Usage', icon: Activity, color: 'text-amber-500', bg: 'bg-amber-500/10' }
            ]
        },
        {
            category: 'Workforce & HR',
            icon: Users,
            options: [
                { id: 'workforce_overview', label: 'Daily Workforce', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                { id: 'pending_leaves', label: 'Leave Backlog', icon: BookOpen, color: 'text-pink-500', bg: 'bg-pink-500/10' },
                { id: 'dept_distribution', label: 'Dept Sizes', icon: Layers, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
                { id: 'payroll_summary', label: 'Payroll Overview', icon: Table, color: 'text-green-500', bg: 'bg-green-500/10' }
            ]
        },
        {
            category: 'Operations & Support',
            icon: Wrench,
            options: [
                { id: 'critical_tickets', label: 'Critical Tickets', icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-500/10' },
                { id: 'ticket_performance', label: 'Ticket Stats', icon: BarChart3, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                { id: 'support_availability', label: 'Support Teams', icon: ShieldCheck, color: 'text-teal-500', bg: 'bg-teal-500/10' },
                { id: 'parking_status', label: 'Parking Status', icon: CarFront, color: 'text-slate-500', bg: 'bg-slate-500/10' }
            ]
        }
    ];

    const handleExport = (text, title) => {
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeTitle = title.replace(/\s+/g, '_').toLowerCase();
        a.download = `smart_bms_${safeTitle}_report.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const generateRealInsight = async (optionId) => {
        const headers = {
            'x-user-id': String(user?.id || user?.employeeId || 1),
            'x-org-id': String(user?.orgId || 1),
            'x-user-role': String(user?.roleCode || 'PA'),
            'x-branch-id': String(user?.branch_id || 1)
        };

        try {
            switch(optionId) {
                case 'critical_tickets': {
                    const res = await apiClient.get('/api/tickets', { headers });
                    const critical = (res.data || []).filter(t => String(t.priority).toLowerCase() === 'high' && t.status !== 'resolved');
                    if (critical.length === 0) return "✅ **Great news!**\nThere are no critical pending tickets at the moment. Your facility is operating smoothly.";
                    
                    let text = `🚨 **Critical Maintenance Alerts**\nI found **${critical.length}** high-priority ticket(s) requiring immediate attention:\n\n`;
                    critical.slice(0, 3).forEach(t => {
                        text += `• **[TCK-${t.ticket_id}] ${t.title}**\n  Status: *${t.status}* | Assignee: *${t.assignee_first ? t.assignee_first + ' ' + t.assignee_last : 'Unassigned'}*\n`;
                    });
                    if (critical.length > 3) text += `\n*...and ${critical.length - 3} more.*`;
                    text += `\n\n💡 *Insight:* ${critical.some(t => !t.assigned_employee_id) ? "You have unassigned critical tickets! Please dispatch the maintenance team immediately." : "All critical tickets are assigned. Monitor their progress closely to avoid operational delays."}`;
                    return text;
                }
                case 'workforce_overview': {
                    const empRes = await apiClient.get('/api/employees', { headers });
                    const attRes = await apiClient.get('/api/attendance', { headers });
                    const employees = empRes.data || [];
                    const attendance = attRes.data || [];
                    const today = new Date().toISOString().slice(0, 10);
                    const todayAtt = attendance.filter(a => a.attendance_date === today || a.date === today);

                    const total = employees.length;
                    const present = todayAtt.filter(a => a.attendance_status === 'present' || a.attendance_status === 'half day').length;
                    const onLeave = todayAtt.filter(a => a.attendance_status === 'on leave').length;
                    const absent = total - present - onLeave;

                    return `👥 **Daily Workforce Overview**\nHere is the real-time staff availability for today:\n\n• **Total Registered Staff:** ${total}\n• **Currently Present:** ${present}\n• **On Leave:** ${onLeave}\n• **Absent / Pending:** ${absent > 0 ? absent : 0}\n\n💡 *Insight:* ${((present/total) || 0) < 0.5 ? "Attendance is currently below 50%. This might impact facility operations and ticket resolution times." : "Staffing levels look healthy for today's operations."}`;
                }
                case 'support_availability': {
                    const res = await apiClient.get('/api/tickets/support-availability', { headers });
                    const data = res.data || [];
                    let text = `🛡️ **Support Staff Availability**\nReal-time status of your operational teams:\n\n`;
                    let totalActive = 0;
                    data.forEach(d => {
                        text += `• **${d.team}:** ${d.active} available (out of ${d.total})\n`;
                        totalActive += d.active;
                    });
                    text += `\n💡 *Insight:* With **${totalActive}** staff members currently available across all support teams, you have ${totalActive < 3 ? 'limited' : 'sufficient'} capacity to handle incoming incidents.`;
                    return text;
                }
                case 'asset_health': {
                    const res = await apiClient.get('/api/assets/dashboard', { headers });
                    const stats = res.data?.stats || { total: 0, active: 0, maintenance: 0, inactive: 0 };
                    return `💻 **Asset Health Summary**\nCurrent status of tracked facility assets:\n\n• **Total Assets:** ${stats.total}\n• **Active & Online:** ${stats.active}\n• **Under Maintenance:** ${stats.maintenance}\n• **Inactive/Disposed:** ${stats.inactive}\n\n💡 *Insight:* ${(stats.maintenance / (stats.total || 1)) > 0.1 ? "More than 10% of your assets are under maintenance. You may need to review equipment reliability or maintenance vendor performance." : "Asset operational health is excellent, with minimal equipment down for maintenance."}`;
                }
                case 'utility_trends': {
                    const res = await apiClient.get('/api/utility-consumption/dashboard', { headers });
                    const consumption = res.data?.consumption || [];
                    if (consumption.length === 0) return "⚡ **Utility Trends**\nNo utility consumption data is currently available.";
                    const latest = consumption[consumption.length - 1];
                    return `⚡ **Latest Utility Consumption**\nData for **${latest.month || 'Current Month'}**:\n\n• **Electricity:** ${Number(latest.electricity_kwh || 0).toLocaleString()} kWh\n• **Water:** ${Number(latest.water_kl || 0).toLocaleString()} kL\n• **Gas:** ${Number(latest.gas_m3 || 0).toLocaleString()} m³\n• **Total Cost:** ₹${Number(latest.total_cost || 0).toLocaleString()}\n\n💡 *Insight:* Peak demand hit ${latest.peak_demand_kw || 0} kW. Ensure major HVAC systems are optimized to reduce peak load penalties.`;
                }
                case 'parking_status': {
                    const res = await apiClient.get('/api/parking', { headers });
                    const slots = res.data || [];
                    const total = slots.length;
                    const available = slots.filter(s => s.status === 'available').length;
                    const occupied = slots.filter(s => s.status === 'occupied').length;
                    const reserved = slots.filter(s => s.status === 'reserved').length;
                    return `🚗 **Parking Utilization**\nReal-time parking capacity:\n\n• **Total Slots:** ${total}\n• **Available:** ${available}\n• **Occupied:** ${occupied}\n• **Reserved:** ${reserved}\n\n💡 *Insight:* Capacity is at **${Math.round(((occupied + reserved) / (total || 1)) * 100) || 0}%**. ${available < 5 ? "Parking is nearly full! Consider sending an alert to staff to use alternative transit." : "There is ample parking available for visitors and incoming staff."}`;
                }
                case 'ticket_performance': {
                    const res = await apiClient.get('/api/tickets', { headers });
                    const tkts = res.data || [];
                    const total = tkts.length;
                    const resolved = tkts.filter(t => t.status === 'resolved').length;
                    const open = tkts.filter(t => t.status === 'open').length;
                    const prog = total - resolved - open;
                    return `📊 **Ticket Resolution Performance**\n\n• **Total Tickets Logged:** ${total}\n• **Resolved:** ${resolved}\n• **Currently Open:** ${open}\n• **In Progress:** ${prog > 0 ? prog : 0}\n\n💡 *Insight:* Your team has a resolution rate of **${Math.round((resolved / (total || 1)) * 100)}%**. Keep pushing to close the remaining ${open} open tickets to maintain service level agreements.`;
                }
                case 'pending_leaves': {
                    const res = await apiClient.get('/api/leaves', { headers });
                    const leaves = res.data || [];
                    const pending = leaves.filter(l => l.status === 'pending');
                    return `📅 **Leave Request Backlog**\n\nThere are currently **${pending.length}** pending leave requests awaiting approval.\n\n💡 *Insight:* ${pending.length > 5 ? "You have a high backlog of leave requests. Prompt approvals are recommended to maintain staff morale and plan shift rosters accurately." : "Leave approval queues are clear and manageable."}`;
                }
                case 'dept_distribution': {
                    const res = await apiClient.get('/api/employees', { headers });
                    const emps = res.data || [];
                    const depts = {};
                    emps.forEach(e => {
                        const dName = e.department_name || 'Unassigned';
                        depts[dName] = (depts[dName] || 0) + 1;
                    });
                    let text = `🏢 **Department Size Distribution**\n\n`;
                    Object.entries(depts).sort((a,b) => b[1] - a[1]).slice(0, 5).forEach(([dept, count]) => {
                        text += `• **${dept}:** ${count} staff\n`;
                    });
                    text += `\n💡 *Insight:* Understanding headcount density helps optimize workspace allocation, HVAC tuning, and cleaning schedules.`;
                    return text;
                }
                case 'asset_categories': {
                    const res = await apiClient.get('/api/assets/dashboard', { headers });
                    const categories = res.data?.categories || [];
                    if (categories.length === 0) return "📦 **Asset Categories**\nNo asset data found.";
                    let text = `📦 **Top Asset Categories**\n\n`;
                    categories.sort((a,b) => b.count - a.count).slice(0, 5).forEach(c => {
                        text += `• **${c.name}:** ${c.count} items\n`;
                    });
                    text += `\n💡 *Insight:* IT and Hardware usually require the highest refresh rates. Monitor the warranties on your largest categories closely.`;
                    return text;
                }
                case 'payroll_summary': {
                    const res = await apiClient.get('/api/payroll', { headers });
                    const payrolls = res.data || [];
                    if(payrolls.length === 0) return "💰 **Payroll Overview**\nNo payroll data found.";
                    
                    const currentMonth = payrolls[0].month; 
                    const currentPayrolls = payrolls.filter(p => p.month === currentMonth);
                    const totalNet = currentPayrolls.reduce((sum, p) => sum + parseFloat(String(p.net_salary).replace(/[^0-9.-]+/g,"")), 0);
                    
                    let text = `💰 **Payroll Overview (${currentMonth})**\n\n• **Processed:** ${currentPayrolls.length} employees\n• **Total Net Payout:** ₹${totalNet.toLocaleString('en-IN')}\n\n`;
                    text += `💡 *Insight:* Ensure all departmental budgets account for these recent disbursements.`;
                    return text;
                }
                case 'empty_rooms': {
                    const [rRes, bRes] = await Promise.all([
                        apiClient.get('/api/rooms', { headers }).catch(() => ({data:[]})),
                        apiClient.get('/api/bookings', { headers }).catch(() => ({data:[]}))
                    ]);
                    const rooms = rRes.data || [];
                    const bookings = bRes.data || [];
                    const now = new Date();
                    const activeRoomIds = bookings
                        .filter(b => new Date(b.start_time) <= now && new Date(b.end_time) >= now && b.status !== 'cancelled')
                        .map(b => String(b.room_id));
                    const available = rooms.filter(r => !activeRoomIds.includes(String(r.room_id)));
                    
                    let text = `🏢 **Available Rooms (Real-time)**\nOut of ${rooms.length} total rooms, **${available.length}** are currently free.\n\n`;
                    available.slice(0, 5).forEach(r => {
                        text += `• **${r.room_name || r.room_code}** (Cap: ${r.capacity} pax)\n`;
                    });
                    if(available.length > 5) text += `\n*...and ${available.length - 5} more.*`;
                    text += `\n\n💡 *Insight:* Good availability for ad-hoc meetings right now.`;
                    return text;
                }
                default:
                    return "Sorry, I couldn't understand that request.";
            }
        } catch (err) {
            console.error("Insight Engine Fetch Error:", err);
            return `❌ **Connection Error**\nI couldn't retrieve the latest data for this report. Please ensure your backend services are running and try again.\n\n*(Error: ${err.message})*`;
        }
    };

    const handleOptionSelect = async (option) => {
        if (isLoading) return;
        
        const newMessages = [...messages, { role: 'user', text: `Generate report: ${option.label}` }];
        setMessages(newMessages);
        setIsLoading(true);

        const minDelay = new Promise(resolve => setTimeout(resolve, 800));
        
        try {
            const [botResponse] = await Promise.all([generateRealInsight(option.id), minDelay]);
            setMessages(prev => [...prev, { role: 'model', text: botResponse, reportTitle: option.label }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'model', text: `❌ **Error**\nSomething went wrong while generating the report.` }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl z-[90] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transform hover:scale-110 active:scale-95 flex items-center justify-center ${isOpen ? 'scale-0 opacity-0 pointer-events-none' : 'scale-100 opacity-100'} ${isDark ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-900/50 border border-indigo-500/30' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/40'}`}
                aria-label="Open Insight Engine"
            >
                <Database size={24} className="animate-pulse duration-1000" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                </span>
            </button>

            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[95] sm:hidden animate-in fade-in duration-300" 
                    onClick={() => setIsOpen(false)}
                />
            )}

            <div className={`fixed top-0 bottom-0 right-0 w-full sm:w-[420px] lg:w-[450px] z-[100] shadow-2xl transform transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'} ${isDark ? 'bg-[#0f172a] border-l border-slate-800' : 'bg-slate-50 border-l border-slate-200'}`}>
                
                {/* Header */}
                <div className={`flex items-center justify-between p-4 border-b shrink-0 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-md">
                            <BarChart3 size={20} />
                        </div>
                        <div>
                            <h3 className={`font-bold text-sm sm:text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>Smart BMS Insights</h3>
                            <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Real-Time Database Query</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setIsOpen(false)}
                        className={`p-2 rounded-full transition-all active:scale-90 ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'}`}
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Chat History */}
                <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-thin">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 fade-in duration-300`}>
                            <div className={`flex items-start max-w-[90%] sm:max-w-[85%] gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${msg.role === 'user' ? 'bg-slate-800 text-white' : 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white'}`}>
                                    {msg.role === 'user' ? <User size={14} /> : <Database size={14} />}
                                </div>
                                <div className={`p-3 sm:p-4 rounded-2xl shadow-sm w-full ${
                                    msg.role === 'user' 
                                        ? 'bg-slate-800 text-white rounded-tr-sm' 
                                        : (isDark ? 'bg-slate-800/80 text-slate-200 rounded-tl-sm border border-slate-700/50' : 'bg-white text-slate-800 rounded-tl-sm border border-slate-200')
                                }`}>
                                    {msg.role === 'user' ? (
                                        <p className="text-sm">{msg.text}</p>
                                    ) : (
                                        <div className="flex flex-col gap-1.5 w-full">
                                            <FormattedMessage text={msg.text} />
                                            {idx > 0 && (
                                                <div className="flex justify-end mt-1 border-t pt-2 border-current/10 w-full">
                                                    <button 
                                                        onClick={() => handleExport(msg.text, msg.reportTitle || 'Insight')} 
                                                        className={`text-[10px] flex items-center gap-1 font-bold uppercase tracking-wider transition-all active:scale-95 hover:opacity-70`}
                                                        title="Download Report as Markdown"
                                                    >
                                                        <Download size={12} /> Export Report
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start animate-in fade-in duration-300">
                            <div className="flex items-start gap-2 max-w-[85%]">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm">
                                    <Database size={14} />
                                </div>
                                <div className={`p-4 rounded-2xl flex items-center gap-1.5 rounded-tl-sm border shadow-sm ${isDark ? 'bg-slate-800/80 text-slate-400 border-slate-700/50' : 'bg-white text-slate-500 border-slate-200'}`}>
                                    <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Categorized Options Panel */}
                <div className={`p-3 sm:p-4 border-t shrink-0 flex flex-col gap-3 ${isDark ? 'border-slate-800 bg-slate-900/95' : 'border-slate-200 bg-white/95'} backdrop-blur-md`}>
                    <p className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider px-1 flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <Layers size={12} /> Insight Categories
                    </p>
                    <div className="flex-1 overflow-y-auto max-h-[35vh] sm:max-h-[300px] scrollbar-thin pr-1 pb-1 space-y-4">
                        {CATEGORIZED_OPTIONS.map((cat, i) => (
                            <div key={i} className="space-y-1.5">
                                <h4 className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                                    <cat.icon size={10} /> {cat.category}
                                </h4>
                                <div className="grid grid-cols-2 gap-2">
                                    {cat.options.map(option => {
                                        const Icon = option.icon;
                                        return (
                                            <button 
                                                key={option.id}
                                                onClick={() => handleOptionSelect(option)}
                                                disabled={isLoading}
                                                className={`flex items-center gap-2 text-left p-2 rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 border hover:shadow-md ${isDark ? 'bg-slate-800 border-slate-700 hover:border-indigo-500/50 text-slate-200' : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-700'}`}
                                            >
                                                <div className={`p-1.5 rounded-lg shrink-0 ${option.bg}`}>
                                                    <Icon size={12} className={option.color} /> 
                                                </div>
                                                <span className="text-[9px] sm:text-[10px] font-semibold leading-tight">{option.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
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
            
            <div className={`rounded-[2rem] w-full max-w-5xl h-auto min-h-[500px] md:h-[600px] flex flex-col md:flex-row overflow-hidden border relative transition-all duration-500 animate-in zoom-in-95 ${isDark ? 'bg-[#0F1623] shadow-2xl shadow-black/80 border-slate-800' : 'bg-white shadow-2xl shadow-slate-300/50 border-slate-200'}`}>
                
                <div className={`w-full md:w-5/12 p-8 md:p-12 flex flex-col justify-center relative z-10 transition-colors duration-300 ${isDark ? 'bg-[#0B121E]' : 'bg-white'}`}>
                    <div className="absolute top-6 right-6 md:top-8 md:left-10 md:right-auto">
                        <button type="button" onClick={toggleTheme} className={`p-2 rounded-full border transition-all active:scale-90 ${isDark ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800' : 'border-slate-300 text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`} aria-label="Toggle Dark Mode">
                            {isDark ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>

                    <div className="mt-8 md:mt-12">
                        <h1 className={`text-2xl md:text-4xl font-extrabold tracking-tight mb-6 md:mb-8 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            Sign in to Smart<br/>BMS Dashboard
                        </h1>
                        
                        <form onSubmit={handleLogin} className="space-y-4 md:space-y-5">
                            {error && <div className={`px-4 py-3 rounded-xl text-xs font-medium border animate-in fade-in ${isDark ? 'text-red-400 bg-red-900/20 border-red-800/50' : 'text-red-600 bg-red-50 border-red-100'}`}>{error}</div>}
                            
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
                            
                            <div className="pt-4 md:pt-6">
                                <button type="submit" disabled={isLoading} className={`w-full md:w-auto px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-200 transform hover:scale-[1.02] active:scale-95 disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center shadow-lg ${isDark ? 'bg-white text-slate-900 shadow-white/10 hover:bg-slate-200' : 'bg-slate-900 text-white shadow-slate-900/20 hover:bg-black'}`}>
                                    {isLoading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                                    {isLoading ? 'Signing in...' : 'Sign in'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className={`hidden md:flex w-7/12 items-center justify-center relative overflow-hidden border-l transition-colors duration-300 ${isDark ? 'bg-[#141B2D] border-[#1E293B]' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="w-full h-full max-w-[800px] flex items-center justify-center p-8">
                        <svg viewBox="-300 -200 600 500" className="w-full h-auto drop-shadow-2xl" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                            <g transform="translate(0, 50)">
                                <g opacity={isDark ? "0.4" : "0.5"}>
                                    <IsometricCube x={0} y={150} scale={4.5} color="grid" isDark={isDark} />
                                </g>
                                
                                <IsometricCube x={0} y={120} color="white" isDark={isDark} />
                                <IsometricCube x={-40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={40} y={100} color="white" isDark={isDark} />
                                <IsometricCube x={-80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={80} y={80} color="white" isDark={isDark} />
                                <IsometricCube x={-120} y={60} color="white" isDark={isDark} />
                                <IsometricCube x={120} y={60} color="white" isDark={isDark} />
                                <IsometricCube x={-160} y={40} color="white" isDark={isDark} />
                                <IsometricCube x={160} y={40} color="white" isDark={isDark} />
                                
                                <IsometricCube x={-40} y={55} color="white" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.2s' }} />
                                <IsometricCube x={40} y={55} color="white" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.2s' }} />
                                <IsometricCube x={-80} y={30} color="white" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.7s' }} />
                                <IsometricCube x={80} y={30} color="white" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '1.5s' }} />
                                <IsometricCube x={-120} y={10} color="white" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.9s' }} />
                                <IsometricCube x={120} y={10} color="white" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.4s' }} />
                                
                                <g transform="translate(-150, 160)">
                                    <IsometricCube x={0} y={0} color="green" isDark={isDark} />
                                    <IsometricCube x={-40} y={-20} color="green" isDark={isDark} />
                                    <IsometricCube x={40} y={-20} color="green" isDark={isDark} />
                                    <IsometricCube x={-80} y={-40} color="green" isDark={isDark} />
                                    <IsometricCube x={0} y={-45} color="green" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.5s' }} />
                                    <IsometricCube x={-40} y={-65} color="green" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.1s' }} />
                                    <IsometricCube x={-80} y={-85} color="green" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.2s' }} />
                                </g>
                                
                                <g transform="translate(150, 140)">
                                    <IsometricCube x={0} y={0} color="maroon" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.3s' }} />
                                    <IsometricCube x={-40} y={20} color="maroon" isDark={isDark} />
                                    <IsometricCube x={40} y={20} color="maroon" isDark={isDark} />
                                    <IsometricCube x={80} y={40} color="maroon" isDark={isDark} />
                                    <IsometricCube x={-40} y={-25} color="maroon" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.9s' }} />
                                    <IsometricCube x={0} y={-40} color="maroon" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.4s' }} />
                                    <IsometricCube x={40} y={-20} color="maroon" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.5s' }} />
                                </g>
                                
                                <g transform="translate(0, -20)">
                                    <IsometricCube x={-80} y={-20} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.5s' }} />
                                    <IsometricCube x={80} y={-20} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.2s' }} />
                                    
                                    <IsometricCube x={-40} y={0} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.1s' }} />
                                    <IsometricCube x={0} y={20} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.5s' }} />
                                    <IsometricCube x={40} y={0} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '0.8s' }} />
                                    
                                    <IsometricCube x={0} y={-40} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.4s' }} />
                                    <IsometricCube x={-40} y={-40} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '1.1s' }} />
                                    <IsometricCube x={40} y={-40} color="orange" isDark={isDark} className="cube-anim-left" style={{ animationDelay: '0.6s' }} />
                                    
                                    <IsometricCube x={0} y={-80} color="orange" isDark={isDark} className="cube-anim-right" style={{ animationDelay: '1.3s' }} />
                                    <IsometricCube x={-40} y={-80} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '0.7s' }} />
                                    <IsometricCube x={40} y={-80} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.9s' }} />
                                    
                                    <IsometricCube x={0} y={-120} color="orange" isDark={isDark} className="cube-anim-up" style={{ animationDelay: '0.2s' }} />
                                    <IsometricCube x={0} y={-160} color="orange" isDark={isDark} className="cube-anim-down" style={{ animationDelay: '1.7s' }} />
                                    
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

const ALL_WORKFORCE_TABS = [
    'Employee Management',
    'Role-Based Access Control (RBAC)',
    'Attendance Management',
    'Leave Management',
    'Payroll Management'
];

const WorkforceManagementView = ({ initialFeature, user, onBack, isDark, onUpdateUser }) => {
    const roleCode = user?.roleCode || 'EMP';
    const [permissions, setPermissions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const stNormUser = String(user?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
    const isTerminatedUser = stNormUser === 'terminated' || stNormUser === 'inactive';

    useEffect(() => {
        fetchWorkforcePermissions().then((res) => {
            setPermissions(res);
            setIsLoading(false);
        });
    }, []);

    const workforceTabs = useMemo(() => {
        if (isTerminatedUser) {
            return ['Employee Management'];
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

    useEffect(() => {
        if (workforceTabs.length === 0) return;
        if (workforceTabs.includes(selectedFeature)) {
            // keep current
        } else if (workforceTabs.includes(initialFeature)) {
            handleSelectTab(initialFeature);
        } else {
            handleSelectTab(workforceTabs[0]);
        }
    }, [initialFeature, workforceTabs, selectedFeature]);

    if (isLoading) {
        return (
            <div className={`rounded-2xl border p-12 flex flex-col items-center justify-center text-center animate-in fade-in ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                <Loader2 className={`h-8 w-8 animate-spin mb-3 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Loading workforce permissions...
                </p>
            </div>
        );
    }

    if (workforceTabs.length === 0) {
        return (
            <div className={`rounded-2xl border p-8 text-center animate-in zoom-in-95 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                <ShieldOff className={`mx-auto h-10 w-10 mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No Workforce Access</h3>
                <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    No workforce features are currently available for your role.
                </p>
                <button onClick={onBack} className="mt-4 text-blue-500 hover:text-blue-400 font-semibold hover:underline transition-colors">Go Back</button>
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
            <div className={`rounded-2xl md:rounded-3xl border p-2 shadow-sm transition-all duration-300 hover:shadow-md ${isTerminatedUser ? 'border-rose-600/80 bg-gradient-to-r from-rose-950/80 via-slate-900 to-rose-950/80 shadow-lg shadow-rose-950/50' : (isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white')}`}>
                <div className="flex flex-col gap-3 p-3 md:p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <button onClick={onBack} className={`text-sm font-medium transition-colors flex items-center group ${isTerminatedUser ? 'text-rose-400 hover:text-rose-200' : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900')}`}>
                            <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                        </button>
                        <h2 className={`mt-1 md:mt-2 text-lg sm:text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2 truncate ${isTerminatedUser ? 'text-rose-400' : (isDark ? 'text-white' : 'text-slate-900')}`}>
                            <span className="truncate">Workforce Management</span>
                            {isTerminatedUser && <span className="text-[10px] sm:text-xs bg-rose-600 text-white font-mono px-2 py-0.5 rounded-full shrink-0">REVOKED</span>}
                        </h2>
                    </div>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-hide shrink-0">
                        {workforceTabs.map(f => (
                            <button key={f} onClick={() => handleSelectTab(f)} className={`whitespace-nowrap rounded-full px-3 md:px-4 py-1.5 md:py-2 text-[10px] sm:text-xs md:text-sm font-semibold transition-all duration-200 active:scale-95 ${selectedFeature === f ? (isTerminatedUser ? 'bg-rose-600 text-white shadow-md shadow-rose-600/40' : 'bg-blue-600 text-white shadow-md') : (isTerminatedUser ? 'bg-rose-950/60 text-rose-300 hover:bg-rose-900/60 border border-rose-500/40' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600')}`}>
                                {getFeatureDisplayInfo(f, roleCode).title.replace('Role-Based Access Control (RBAC)', 'RBAC')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            <div className="animate-in slide-in-from-bottom-2 fade-in duration-300">
                {renderSelectedFeature()}
            </div>
        </div>
    );
};

const AVAILABLE_WIDGETS = [
    { id: 'org-stats', name: 'Organization Overview', targetFeature: 'Organization Management', category: 'Facility', icon: Building2, roles: ['PA', 'SA', 'CEO', 'BM'], defaultCols: 3, defaultRows: 1, minCols: 1, maxCols: 4, minRows: 1, maxRows: 2 },
    { id: 'quick-messages', name: 'Contacts', targetFeature: 'Messaging System', category: 'Communication', icon: MessageSquare, roles: ['PA', 'SA', 'CEO', 'BM', 'DM', 'HR', 'IT', 'MM', 'MS', 'SM', 'SS', 'EMP'], defaultCols: 2, defaultRows: 2, minCols: 1, maxCols: 4, minRows: 1, maxRows: 4 },
    { id: 'qr-scanner', name: 'Quick Room Scan', targetFeature: 'Building Management', category: 'Operations', icon: QrCode, roles: ['PA', 'SA', 'CEO', 'BM', 'MM', 'EMP'], defaultCols: 1, defaultRows: 2, minCols: 1, maxCols: 2, minRows: 1, maxRows: 3 },
    { id: 'active-depts', name: 'Active Departments', targetFeature: 'Building Management', category: 'Facility', icon: Users, roles: ['PA', 'SA', 'CEO'], defaultCols: 1, defaultRows: 1, minCols: 1, maxCols: 2, minRows: 1, maxRows: 2 },
    { id: 'asset-summary', name: 'Asset Summary', targetFeature: 'Asset Management', category: 'Facility', icon: Laptop, roles: ['PA', 'SA', 'CEO'], defaultCols: 2, defaultRows: 1, minCols: 1, maxCols: 4, minRows: 1, maxRows: 2 },
    { id: 'utility-trend', name: 'Consumption Trend', targetFeature: 'Utility Consumption Monitoring', category: 'Analytics', icon: Activity, roles: ['PA', 'SA', 'CEO', 'BM', 'MM'], defaultCols: 2, defaultRows: 2, minCols: 1, maxCols: 4, minRows: 1, maxRows: 3 },
    { id: 'org-galaxy', name: 'Organization Galaxy', targetFeature: 'Organization Galaxy', category: 'Analytics', icon: Database, roles: ['PA', 'SA', 'CEO', 'HR', 'BM'], defaultCols: 1, defaultRows: 1, minCols: 1, maxCols: 4, minRows: 1, maxRows: 4 }
];

const OrgStatsWidget = ({ isDark, widgetData }) => {
    const [stats, setStats] = useState({ orgs: '-', branches: '-', avg: '-' });
    const cols = widgetData?.cols || 3;
    const rows = widgetData?.rows || 1;
    const is1x1 = cols === 1 && rows === 1;
    
    useEffect(() => {
        Promise.all([
            apiClient.get('/api/organizations').catch(() => ({ data: [] })),
            apiClient.get('/api/branches').catch(() => ({ data: [] }))
        ]).then(([orgsRes, branchesRes]) => {
            const orgsCount = orgsRes.data?.length || 0;
            const branchesCount = branchesRes.data?.length || 0;
            setStats({
                orgs: orgsCount,
                branches: branchesCount,
                avg: orgsCount ? (branchesCount / orgsCount).toFixed(1) : '0.0'
            });
        });
    }, []);

    const gridCols = cols === 1 
        ? (rows === 1 ? 'grid-cols-1 grid-rows-3' : 'grid-cols-1 grid-rows-3') 
        : cols === 2 ? 'grid-cols-2' : 'grid-cols-3';

    return (
        <div className={`grid h-full gap-1.5 sm:gap-3 w-full min-h-0 animate-in fade-in duration-500 ${gridCols}`}>
            <div className={`flex ${is1x1 ? 'flex-row justify-between px-3' : 'flex-col justify-center p-2 sm:p-3'} items-center rounded-xl border transition-all hover:scale-[1.02] ${is1x1 ? 'min-h-0' : 'min-h-[60px]'} ${isDark ? 'bg-gradient-to-br from-indigo-500/10 to-blue-500/5 border-indigo-500/20 hover:border-indigo-500/40' : 'bg-gradient-to-br from-indigo-50 to-blue-50/50 border-indigo-100 hover:border-indigo-300'}`}>
                <p className={`text-[8px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${is1x1 ? 'mb-0 w-auto' : 'mb-0.5 sm:mb-1 w-full text-center'} ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Organizations</p>
                <h3 className={`font-black ${is1x1 ? 'text-sm sm:text-base' : 'text-xl sm:text-3xl lg:text-4xl'} ${isDark ? 'text-white' : 'text-indigo-900'}`}>{stats.orgs}</h3>
            </div>
            <div className={`flex ${is1x1 ? 'flex-row justify-between px-3' : 'flex-col justify-center p-2 sm:p-3'} items-center rounded-xl border transition-all hover:scale-[1.02] ${is1x1 ? 'min-h-0' : 'min-h-[60px]'} ${isDark ? 'bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border-emerald-500/20 hover:border-emerald-500/40' : 'bg-gradient-to-br from-emerald-50 to-teal-50/50 border-emerald-100 hover:border-emerald-300'}`}>
                <p className={`text-[8px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${is1x1 ? 'mb-0 w-auto' : 'mb-0.5 sm:mb-1 w-full text-center'} ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Total Branches</p>
                <h3 className={`font-black ${is1x1 ? 'text-sm sm:text-base' : 'text-xl sm:text-3xl lg:text-4xl'} ${isDark ? 'text-white' : 'text-emerald-900'}`}>{stats.branches}</h3>
            </div>
            <div className={`flex ${is1x1 ? 'flex-row justify-between px-3' : 'flex-col justify-center p-2 sm:p-3'} items-center rounded-xl border transition-all hover:scale-[1.02] ${is1x1 ? 'min-h-0' : 'min-h-[60px]'} ${isDark ? 'bg-gradient-to-br from-purple-500/10 to-pink-500/5 border-purple-500/20 hover:border-purple-500/40' : 'bg-gradient-to-br from-purple-50 to-pink-50/50 border-purple-100 hover:border-purple-300'}`}>
                <p className={`text-[8px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${is1x1 ? 'mb-0 w-auto' : 'mb-0.5 sm:mb-1 w-full text-center'} ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>Avg Size</p>
                <h3 className={`font-black ${is1x1 ? 'text-sm sm:text-base' : 'text-xl sm:text-3xl lg:text-4xl'} ${isDark ? 'text-white' : 'text-purple-900'}`}>{stats.avg}</h3>
            </div>
        </div>
    );
};

const QuickMessagesWidget = ({ isDark, user, widgetData, onNavigate }) => {
    const [members, setMembers] = useState([]);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [isLoading, setIsLoading] = useState(true);

    const fetchDirectory = useCallback(async () => {
        try {
            const headers = {
                'x-user-id': String(user?.id || user?.employeeId || 6),
                'x-org-id': String(user?.orgId || user?.organisation_id || 1)
            };
            const [membersRes, unreadRes] = await Promise.all([
                fetch(`${API}/api/messages/members`, { headers }).catch(() => null),
                fetch(`${API}/api/messages/unread`, { headers }).catch(() => null)
            ]);
            if (membersRes && membersRes.ok) {
                const data = await membersRes.json();
                setMembers(Array.isArray(data) ? data : []);
            }
            if (unreadRes && unreadRes.ok) {
                const data = await unreadRes.json();
                const counts = {};
                if (Array.isArray(data)) {
                    data.forEach(item => { counts[item.sender_id] = parseInt(item.count); });
                }
                setUnreadCounts(counts);
            }
        } catch (err) {
            console.error("Widget fetch error", err);
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchDirectory();
        const interval = setInterval(fetchDirectory, 3000); 
        return () => clearInterval(interval);
    }, [fetchDirectory]);

    const sortedMembers = useMemo(() => {
        return [...members].sort((a, b) => {
            const aCount = unreadCounts[a.id] || 0;
            const bCount = unreadCounts[b.id] || 0;
            if (aCount !== bCount) return bCount - aCount;
            return (a.name || '').localeCompare(b.name || '');
        });
    }, [members, unreadCounts]);

    const cols = widgetData?.cols || 2;
    const isCompact = cols === 1;

    const handleUserClick = (e, member) => {
        e.stopPropagation();
        window.messagingTargetUser = member;
        if (onNavigate) onNavigate();
    };

    if (isLoading) return <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin h-6 w-6 text-blue-500" /></div>;

    return (
        <div className="flex flex-col h-full w-full overflow-hidden relative min-h-0 animate-in fade-in duration-500">
            <div className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Contacts ({sortedMembers.length})
            </div>
            <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin min-h-0 pb-2">
                {isCompact ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {sortedMembers.map(m => {
                            const unread = unreadCounts[m.id] || 0;
                            const avatarColor = getAvatarColor(m.name);
                            return (
                                <div key={m.id} onClick={(e) => handleUserClick(e, m)} className="relative flex flex-col items-center group cursor-pointer p-1" title={m.name}>
                                    <div className={`h-10 w-10 sm:h-12 sm:w-12 rounded-full flex items-center justify-center font-bold text-sm sm:text-base transition-transform duration-200 group-hover:scale-110 shadow-sm ${unread > 0 ? 'ring-2 ring-red-500 ' : ''} ${avatarColor.bg} ${avatarColor.text}`}>
                                        {m.name.charAt(0)}
                                    </div>
                                    {unread > 0 && (
                                        <span className="absolute top-0 right-0 sm:right-1 bg-red-500 text-white text-[9px] sm:text-[10px] font-black rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900 z-10 animate-pulse">
                                            {unread > 9 ? '9+' : unread}
                                        </span>
                                    )}
                                    <span className={`text-[8px] sm:text-[9px] mt-1.5 truncate w-full text-center transition-colors ${isDark ? 'text-slate-400 group-hover:text-slate-200' : 'text-slate-500 group-hover:text-slate-900'}`}>
                                        {m.name.split(' ')[0]}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className={`grid gap-1.5 sm:gap-2 ${cols >= 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                        {sortedMembers.map(m => {
                            const unread = unreadCounts[m.id] || 0;
                            const avatarColor = getAvatarColor(m.name);
                            return (
                                <div key={m.id} onClick={(e) => handleUserClick(e, m)} className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all duration-200 border hover:scale-[1.01] ${unread > 0 ? (isDark ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.15)]' : 'bg-red-50 border-red-200 hover:bg-red-100 shadow-sm') : (isDark ? 'bg-slate-800/50 border-transparent hover:bg-slate-800' : 'bg-slate-50 border-transparent hover:bg-slate-100')}`}>
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <div className={`h-8 w-8 sm:h-10 sm:w-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 shadow-sm relative ${unread > 0 ? 'ring-2 ring-red-500 ' : ''} ${avatarColor.bg} ${avatarColor.text}`}>
                                            {m.name.charAt(0)}
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className={`text-xs sm:text-sm truncate transition-colors ${unread > 0 ? 'font-black text-red-600 dark:text-red-400' : (isDark ? 'font-semibold text-slate-200 group-hover:text-white' : 'font-semibold text-slate-800 group-hover:text-black')}`}>{m.name}</span>
                                            <span className={`text-[9px] sm:text-[10px] truncate ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{m.department ? `${m.role} • ${m.department}` : (m.role || 'Employee')}</span>
                                        </div>
                                    </div>
                                    {unread > 0 && (
                                        <div className="bg-red-500 text-white text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-full shadow-md shrink-0 ml-2 animate-in zoom-in">
                                            {unread > 9 ? '9+' : unread} New
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

const QrScannerWidget = ({ isDark, user, widgetData }) => {
    const [scanId, setScanId] = useState('');
    const [roomData, setRoomData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [bookingPurpose, setBookingPurpose] = useState('Quick Sync');
    const [isBookingLoading, setIsBookingLoading] = useState(false);
    const [bookingMessage, setBookingMessage] = useState(null);
    
    const cols = widgetData?.cols || 1;
    const rows = widgetData?.rows || 2;
    const is1x1 = cols === 1 && rows === 1;

    useEffect(() => {
        let html5QrCode;
        if (isScanning) {
            const initScanner = async () => {
                if (!window.Html5Qrcode) {
                    const script = document.createElement('script');
                    script.src = "https://unpkg.com/html5-qrcode";
                    script.async = true;
                    script.onload = startScan;
                    document.body.appendChild(script);
                } else {
                    startScan();
                }
            }

            const startScan = async () => {
                try {
                    html5QrCode = new window.Html5Qrcode("widget-qr-reader");
                    await html5QrCode.start(
                        { facingMode: "environment" },
                        { fps: 10, qrbox: { width: 220, height: 220 }, aspectRatio: 1.0 },
                        (decodedText) => {
                            if (html5QrCode) {
                                html5QrCode.stop().then(() => html5QrCode.clear()).catch(()=>{});
                            }
                            setIsScanning(false);
                            try {
                                const data = JSON.parse(decodedText);
                                if (data.type === 'room' && data.id) {
                                    setScanId(String(data.id));
                                    fetchRoom(String(data.id));
                                } else {
                                    setError("Invalid QR format");
                                }
                            } catch(e) {
                                setScanId(decodedText);
                                fetchRoom(decodedText);
                            }
                        },
                        () => {}
                    );
                } catch (e) {
                    setError("Camera access denied");
                    setIsScanning(false);
                }
            }
            initScanner();
        }
        return () => {
            if (html5QrCode) {
                try { html5QrCode.stop().then(() => html5QrCode.clear()).catch(()=>{}); } catch(e){}
            }
        }
    }, [isScanning]);

    const fetchRoom = async (idToFetch) => {
        setLoading(true);
        setError('');
        try {
            const [roomsRes, bookingsRes] = await Promise.all([
                 apiClient.get('/api/rooms'),
                 apiClient.get('/api/bookings')
            ]);
            const rooms = roomsRes.data || [];
            const bookings = bookingsRes.data || [];
            const room = rooms.find(r => String(r.room_id) === idToFetch || String(r.room_code).toLowerCase() === idToFetch.toLowerCase());
            
            if (!room) {
                setError('Room not found');
                setRoomData(null);
            } else {
                const now = new Date();
                const activeBooking = bookings.find(b => 
                    String(b.room_id) === String(room.room_id) && 
                    new Date(b.start_time) <= now && 
                    new Date(b.end_time) >= now && 
                    b.status !== 'cancelled'
                );
                setRoomData({
                    ...room,
                    isBooked: !!activeBooking,
                    bookingDetails: activeBooking
                });
            }
        } catch (err) {
            setError('Scan failed: Server error');
        } finally {
            setLoading(false);
        }
    };

    const handleManualScan = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (scanId) fetchRoom(scanId);
    };

    const handleQuickBook = async (e) => {
        e.stopPropagation();
        setIsBookingLoading(true);
        setBookingMessage(null);
        try {
            const now = new Date();
            const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
            const res = await apiClient.post('/api/bookings', {
                room_id: roomData.room_id,
                employee_id: user?.id || 1,
                start_time: now.toISOString(),
                end_time: nextHour.toISOString(),
                purpose: bookingPurpose
            });
            if (res.data) {
                setBookingMessage({ type: 'success', text: 'Space booked successfully!' });
                setRoomData(prev => ({ ...prev, isBooked: true, bookingDetails: { purpose: bookingPurpose } }));
            }
        } catch (err) {
            setBookingMessage({ type: 'error', text: err.response?.data?.error || 'Failed to book space.' });
        } finally {
            setIsBookingLoading(false);
        }
    };
    
    return (
         <div className="flex flex-col h-full overflow-hidden relative">
             {isScanning ? (
                 <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black rounded-xl overflow-hidden animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                     <div id="widget-qr-reader" className="w-full h-full max-h-[220px]" />
                     <button onClick={(e) => { e.stopPropagation(); setIsScanning(false); }} className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/80"><X size={16}/></button>
                 </div>
             ) : roomData ? (
                 <div className="flex-1 flex flex-col justify-center animate-in fade-in zoom-in-95 h-full w-full min-h-0">
                     <div className={`flex justify-between items-start ${is1x1 ? 'mb-1' : 'mb-2'} w-full min-w-0`}>
                        <h4 className={`font-bold ${is1x1 ? 'text-[10px] sm:text-xs' : 'text-sm sm:text-lg'} truncate flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>{roomData.room_name || roomData.room_code}</h4>
                        <span className={`text-[7px] sm:text-[9px] ${is1x1 ? 'px-1 py-0.5' : 'px-1.5 py-0.5'} rounded font-bold uppercase tracking-wider shrink-0 ml-2 flex items-center ${roomData.isBooked ? 'bg-rose-500/20 text-rose-500' : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'}`}>{roomData.isBooked ? 'Booked' : 'Available'}</span>
                     </div>
                     <div className={`space-y-0.5 ${is1x1 ? 'p-1 rounded' : 'p-1.5 sm:p-2 rounded-lg'} border w-full min-w-0 transition-colors ${isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-slate-50 border-slate-100'}`}>
                         <p className={`${is1x1 ? 'text-[8px] sm:text-[9px]' : 'text-[9px] sm:text-xs'} flex justify-between min-w-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}><strong className={`truncate mr-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Code:</strong> <span className="truncate">{roomData.room_code}</span></p>
                         <p className={`${is1x1 ? 'text-[8px] sm:text-[9px]' : 'text-[9px] sm:text-xs'} flex justify-between min-w-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}><strong className={`truncate mr-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Capacity:</strong> <span className="truncate">{roomData.capacity} pax</span></p>
                         {roomData.isBooked && (
                             <p className={`${is1x1 ? 'text-[8px]' : 'text-[9px] sm:text-xs mt-1 pt-1'} border-t truncate w-full ${isDark ? 'border-slate-700 text-rose-300' : 'border-slate-200 text-rose-700'}`}>
                                 <strong className={is1x1 ? 'inline' : 'block mb-0.5'}>Rsv:</strong> {roomData.bookingDetails?.purpose || 'Meeting'}
                             </p>
                         )}
                     </div>

                     {!roomData.isBooked && (
                         <div className={`${is1x1 ? 'mt-1' : 'mt-2'} flex flex-col gap-1 w-full min-h-0`}>
                             <input 
                                 type="text"
                                 value={bookingPurpose}
                                 onChange={e => setBookingPurpose(e.target.value)}
                                 onClick={e => e.stopPropagation()}
                                 placeholder="Purpose"
                                 className={`w-full ${is1x1 ? 'text-[9px] p-1 rounded-sm' : 'text-[10px] sm:text-xs p-1.5 sm:p-2 rounded'} border focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400'}`}
                             />
                             <button 
                                 onClick={handleQuickBook}
                                 disabled={isBookingLoading}
                                 className={`w-full ${is1x1 ? 'py-1 text-[8px] rounded-sm' : 'py-1.5 sm:py-2 rounded text-[10px]'} font-bold uppercase tracking-wider transition-all duration-200 active:scale-95 flex items-center justify-center ${isDark ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-sm'} disabled:opacity-50`}
                             >
                                 {isBookingLoading ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : null}
                                 {isBookingLoading ? 'Wait...' : 'Book'}
                             </button>
                         </div>
                     )}

                     {bookingMessage && (
                         <div className={`mt-1 p-1 rounded text-[8px] sm:text-[9px] text-center font-bold animate-in fade-in truncate ${bookingMessage.type === 'success' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'}`}>
                             {bookingMessage.text}
                         </div>
                     )}

                     <button onClick={(e) => { e.stopPropagation(); setRoomData(null); setScanId(''); setBookingMessage(null); }} className={`${is1x1 ? 'mt-1 py-1 text-[8px] rounded-sm' : 'mt-2 py-1.5 sm:py-2 rounded-lg text-[10px]'} w-full font-bold uppercase tracking-wider transition-all duration-200 active:scale-95 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>Scan Another</button>
                 </div>
             ) : (
                 <div className="flex flex-col items-center justify-center h-full w-full group min-h-0 animate-in fade-in">
                    <button onClick={(e) => { e.stopPropagation(); setIsScanning(true); }} className={`relative cursor-pointer focus:outline-none outline-none group mt-auto ${is1x1 ? 'mb-1 sm:mb-2' : 'mb-2 sm:mb-4'}`}>
                        <div className={`rounded-full border-2 border-dashed transition-all duration-300 ease-out group-hover:scale-110 group-hover:border-solid ${is1x1 ? 'p-2 sm:p-3' : 'p-3 sm:p-4'} ${isDark ? 'border-indigo-500/50 bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/30 group-hover:border-indigo-500' : 'border-indigo-300 bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 group-hover:border-indigo-400 shadow-sm'}`}>
                            <QrCode className={`${is1x1 ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6 sm:w-9 sm:h-9'}`} />
                        </div>
                        {loading && <div className="absolute top-0 left-0 w-full h-0.5 bg-indigo-500 shadow-[0_0_8px_#6366f1] animate-[cubeUp_1.5s_ease-in-out_infinite]" />}
                    </button>
                    
                    <form onSubmit={handleManualScan} onClick={e => e.stopPropagation()} className="w-full mt-auto flex flex-col min-h-0">
                        <input 
                            type="text" 
                            placeholder="Room ID/Code..." 
                            value={scanId}
                            onChange={e => setScanId(e.target.value)}
                            className={`w-full text-center border-b outline-none bg-transparent transition-colors ${is1x1 ? 'text-[9px] sm:text-[10px] pb-0.5 mb-0.5' : 'text-[10px] sm:text-xs pb-1 mb-1 sm:mb-2'} ${isDark ? 'border-slate-700 text-white focus:border-indigo-500 placeholder-slate-600' : 'border-slate-300 text-slate-800 focus:border-indigo-600 placeholder-slate-400'}`} 
                        />
                        <div className={`${is1x1 ? 'h-2 mb-0.5' : 'h-3 sm:h-4 mb-1'} flex items-center justify-center`}>
                            {error && <span className={`text-[8px] sm:text-[10px] text-rose-500 block text-center animate-in fade-in truncate`}>{error}</span>}
                        </div>
                        <button type="submit" disabled={loading || !scanId} className={`w-full rounded-lg font-bold shadow-sm uppercase tracking-wider transition-all duration-200 active:scale-95 ${is1x1 ? 'py-1 text-[8px] sm:text-[9px]' : 'py-1.5 sm:py-2 text-[10px] sm:text-xs'} ${isDark ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/40' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'} disabled:opacity-50 disabled:active:scale-100`}>
                            {loading ? 'Lookup...' : 'Lookup'}
                        </button>
                    </form>
                 </div>
             )}
         </div>
    );
};

const ActiveDeptsWidget = ({ isDark, widgetData }) => {
    const [orgs, setOrgs] = useState([]);
    const [buildings, setBuildings] = useState([]);
    const [floors, setFloors] = useState([]);
    const [depts, setDepts] = useState('-');

    const [selOrg, setSelOrg] = useState('');
    const [selBldg, setSelBldg] = useState('');
    const [selFlr, setSelFlr] = useState('');

    const cols = widgetData?.cols || 1;
    const rows = widgetData?.rows || 1;
    const is1x1 = cols === 1 && rows === 1;

    useEffect(() => {
        apiClient.get('/api/organizations').then(res => {
            const data = res.data || [];
            setOrgs(data);
            if (data.length > 0) setSelOrg(data[0].organisation_id);
        }).catch(() => {});
    }, []);

    useEffect(() => {
        if (selOrg) {
            apiClient.get(`/api/buildings?orgId=${selOrg}`).then(res => {
                const data = res.data || [];
                setBuildings(data);
                if (data.length > 0) setSelBldg(data[0].building_id);
                else { setSelBldg(''); setFloors([]); setDepts(0); }
            }).catch(() => {});
        } else {
            setBuildings([]); setSelBldg('');
        }
    }, [selOrg]);

    useEffect(() => {
        if (selBldg) {
            apiClient.get(`/api/floors/building/${selBldg}`).then(res => {
                const data = res.data || [];
                setFloors(data);
                if (data.length > 0) setSelFlr(data[0].id || data[0].floor_id);
                else { setSelFlr(''); setDepts(0); }
            }).catch(() => {});
        } else {
            setFloors([]); setSelFlr('');
        }
    }, [selBldg]);

    useEffect(() => {
        if (selFlr) {
            apiClient.get(`/api/departments?floorId=${selFlr}`).then(res => {
                setDepts(res.data?.length || 0);
            }).catch(() => setDepts(0));
        } else {
            setDepts(0);
        }
    }, [selFlr]);

    return (
        <div className="flex flex-col h-full w-full justify-between overflow-hidden animate-in fade-in duration-500">
            <div className={`flex flex-col ${is1x1 ? 'gap-1 mb-1' : 'gap-1.5 sm:gap-2 mb-2 sm:mb-3'} shrink-0 w-full`}>
                <div className={`flex ${is1x1 ? 'gap-1' : 'gap-1.5 sm:gap-2'} w-full`}>
                    <select onClick={e => e.stopPropagation()} value={selOrg} onChange={e => setSelOrg(e.target.value)} className={`flex-1 min-w-0 w-1/2 text-[9px] sm:text-[10px] transition-colors ${is1x1 ? 'p-0.5 rounded-sm' : 'p-1 sm:p-1.5 rounded-md'} border outline-none cursor-pointer truncate ${isDark ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-400'}`}>
                        {orgs.length === 0 ? <option value="">No Orgs</option> : orgs.map(o => <option key={o.organisation_id} value={o.organisation_id}>{o.organisation_name}</option>)}
                    </select>
                    <select onClick={e => e.stopPropagation()} value={selBldg} onChange={e => setSelBldg(e.target.value)} className={`flex-1 min-w-0 w-1/2 text-[9px] sm:text-[10px] transition-colors ${is1x1 ? 'p-0.5 rounded-sm' : 'p-1 sm:p-1.5 rounded-md'} border outline-none cursor-pointer truncate ${isDark ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-400'}`}>
                         {buildings.length === 0 ? <option value="">No Bldgs</option> : buildings.map(b => <option key={b.building_id} value={b.building_id}>{b.building_name}</option>)}
                    </select>
                </div>
                <select onClick={e => e.stopPropagation()} value={selFlr} onChange={e => setSelFlr(e.target.value)} className={`w-full min-w-0 text-[9px] sm:text-[10px] transition-colors ${is1x1 ? 'p-0.5 rounded-sm' : 'p-1 sm:p-1.5 rounded-md'} border outline-none cursor-pointer truncate ${isDark ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-400'}`}>
                     {floors.length === 0 ? <option value="">No Floors</option> : floors.map(f => <option key={f.id || f.floor_id} value={f.id || f.floor_id}>{f.name || f.short_name}</option>)}
                </select>
            </div>
            <div className={`flex items-center justify-between rounded-xl border mt-auto w-full flex-1 min-h-0 transition-all duration-300 hover:scale-[1.02] hover:shadow-md ${is1x1 ? 'p-1.5' : 'p-2.5 sm:p-4'} ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'}`}>
                <div className="min-w-0 flex-1 mr-1 flex flex-col justify-center">
                    <p className={`font-bold uppercase tracking-wider truncate ${is1x1 ? 'text-[8px] sm:text-[9px]' : 'text-[9px] sm:text-[10px]'} ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Active Departments</p>
                    {!is1x1 && <p className={`text-[8px] sm:text-[9px] mt-0.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Deployed filtering</p>}
                </div>
                <h2 className={`${is1x1 ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl lg:text-4xl'} font-black shrink-0 ${isDark ? 'text-white' : 'text-slate-900'}`}>{depts}</h2>
            </div>
        </div>
    );
};

const AssetSummaryWidget = ({ isDark, widgetData }) => {
    const [data, setData] = useState({ total: '-', active: '-', maint: '-', inactive: '-', types: '-', assigned: '-' });
    
    const cols = widgetData?.cols || 2;
    const rows = widgetData?.rows || 1;
    const is1x1 = cols === 1 && rows === 1;

    useEffect(() => {
        apiClient.get('/api/assets/dashboard').then(res => {
            const assets = res.data?.assets || [];
            const types = new Set(assets.map(a => a.asset_type)).size;
            const active = assets.filter(a => a.status === 'active').length;
            const maint = assets.filter(a => a.status === 'under_maintenance').length;
            const inactive = assets.filter(a => ['inactive', 'disposed'].includes(a.status)).length;
            const assigned = assets.filter(a => a.assigned_employee_id).length;
            
            setData({ 
                total: assets.length.toLocaleString(), 
                active: active.toLocaleString(), 
                maint: maint.toLocaleString(), 
                inactive: inactive.toLocaleString(), 
                types: types.toLocaleString(), 
                assigned: assigned.toLocaleString() 
            });
        }).catch(() => {});
    }, []);

    const statBlocks = [
        { l: 'Total', v: data.total, c: 'bg-blue-600 border-blue-500 text-white shadow-blue-500/20 hover:bg-blue-500' }, 
        { l: 'Active', v: data.active, c: 'bg-emerald-500 border-emerald-400 text-white shadow-emerald-500/20 hover:bg-emerald-400' }, 
        { l: 'Maint.', v: data.maint, c: 'bg-amber-500 border-amber-400 text-white shadow-amber-500/20 hover:bg-amber-400' },
        { l: 'Inactive', v: data.inactive, c: 'bg-rose-500 border-rose-400 text-white shadow-rose-500/20 hover:bg-rose-400' }, 
        { l: 'Types', v: data.types, c: 'bg-purple-500 border-purple-400 text-white shadow-purple-500/20 hover:bg-purple-400' }, 
        { l: 'Assigned', v: data.assigned, c: 'bg-cyan-500 border-cyan-400 text-white shadow-cyan-500/20 hover:bg-cyan-400' }
    ];

    const gridClass = cols === 1 
        ? (rows === 1 ? 'grid-cols-3 grid-rows-2' : 'grid-cols-2') 
        : (cols === 2 ? 'grid-cols-3' : 'grid-cols-6');

    return (
        <div className={`grid ${gridClass} gap-1 sm:gap-1.5 h-full w-full min-h-0 animate-in fade-in duration-500`}>
            {statBlocks.map(s => (
                <div key={s.l} className={`p-0.5 sm:p-1 rounded-xl flex flex-col justify-center items-center text-center border shadow-sm transition-all duration-200 hover:scale-[1.03] hover:shadow-md cursor-default ${s.c} h-full min-h-0`}>
                    <span className={`${is1x1 ? 'text-[10px] sm:text-xs' : 'text-sm sm:text-lg lg:text-xl'} font-black leading-none`}>{s.v}</span>
                    <span className={`${is1x1 ? 'text-[6px] sm:text-[7px]' : 'text-[8px] sm:text-[9px]'} font-bold uppercase mt-0.5 tracking-wider text-white/90 leading-tight truncate w-full px-0.5`}>{s.l}</span>
                </div>
            ))}
        </div>
    );
};

const UtilityTrendWidget = ({ isDark, widgetData }) => {
    const [records, setRecords] = useState([]);
    const [metric, setMetric] = useState('electricity_kwh');

    const cols = widgetData?.cols || 2;
    const rows = widgetData?.rows || 2;
    const is1x1 = cols === 1 && rows === 1;

    useEffect(() => {
        apiClient.get('/api/utility-consumption/dashboard').then(res => {
            setRecords(res.data?.consumption || []);
        }).catch(() => {});
    }, []);

    const { chartData, percentChange } = useMemo(() => {
        const byMonth = {};
        records.forEach(r => {
            const m = r.month ? r.month.substring(0, 7) : 'Unknown';
            if (!byMonth[m]) byMonth[m] = { month: m, val: 0 };
            byMonth[m].val += Number(r[metric] || 0);
        });
        
        const sorted = Object.values(byMonth)
            .sort((a, b) => a.month.localeCompare(b.month))
            .slice(-8);
        
        let pct = 0;
        if (sorted.length >= 2) {
            const last = sorted[sorted.length - 1].val;
            const prev = sorted[sorted.length - 2].val;
            if (prev > 0) pct = ((last - prev) / prev) * 100;
        }
        
        return { chartData: sorted, percentChange: pct.toFixed(1) };
    }, [records, metric]);

    const maxVal = Math.max(...chartData.map(d => d.val), 1);

    return (
        <div className="flex flex-col h-full w-full justify-between overflow-hidden animate-in fade-in duration-500">
            <div className={`flex justify-between items-center shrink-0 ${is1x1 ? 'mb-1 gap-1' : 'mb-2 gap-2'} w-full min-w-0`}>
                <select onClick={e => e.stopPropagation()} value={metric} onChange={e => setMetric(e.target.value)} className={`text-[9px] sm:text-[10px] font-bold rounded-lg border transition-colors outline-none cursor-pointer flex-1 min-w-0 truncate ${is1x1 ? 'p-0.5' : 'p-1 sm:p-1.5'} ${isDark ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-400'}`}>
                    <option value="electricity_kwh">Electricity (kWh)</option>
                    <option value="water_kl">Water (kL)</option>
                    <option value="gas_m3">Gas (m³)</option>
                </select>
                <span className={`text-[8px] sm:text-[10px] font-black rounded-md uppercase tracking-wider shrink-0 ${is1x1 ? 'px-1 py-0.5' : 'px-1.5 sm:px-2 py-1'} ${percentChange > 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'}`}>
                    {percentChange > 0 ? '+' : ''}{percentChange}% {!is1x1 && <span className="hidden sm:inline">vs last</span>}
                </span>
            </div>
            
            <div className={`flex-1 w-full flex items-end justify-between gap-0.5 sm:gap-1 ${is1x1 ? 'mt-1' : 'mt-2 sm:mt-4'} min-h-0`}>
                {chartData.length === 0 ? (
                    <div className="text-[10px] sm:text-xs text-slate-500 w-full text-center pb-2 self-center">Awaiting Utility Telemetry...</div>
                ) : (
                    chartData.map((d, i) => (
                        <div 
                            key={i} 
                            title={`${d.month}: ${d.val.toLocaleString()}`} 
                            className={`w-full rounded-t-md transition-all duration-700 hover:brightness-125 hover:scale-105 origin-bottom ${i === chartData.length - 1 ? 'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.4)]' : (isDark ? 'bg-slate-700' : 'bg-slate-200')}`} 
                            style={{ height: `${Math.max((d.val / maxVal) * 100, 8)}%` }} 
                        />
                    ))
                )}
            </div>
        </div>
    );
};

const WidgetRenderer = ({ id, isDark, onExpand, user, widgetData }) => {
    switch (id) {
        case 'org-stats': return <OrgStatsWidget isDark={isDark} widgetData={widgetData} />;
        case 'quick-messages': return <QuickMessagesWidget isDark={isDark} user={user} widgetData={widgetData} onNavigate={onExpand} />;
        case 'qr-scanner': return <QrScannerWidget isDark={isDark} user={user} widgetData={widgetData} />;
        case 'active-depts': return <ActiveDeptsWidget isDark={isDark} widgetData={widgetData} />;
        case 'asset-summary': return <AssetSummaryWidget isDark={isDark} widgetData={widgetData} />;
        case 'utility-trend': return <UtilityTrendWidget isDark={isDark} widgetData={widgetData} />;
        case 'org-galaxy':
            return (
                <div 
                    onClick={(e) => { e.stopPropagation(); onExpand(); }}
                    className={`h-full w-full flex flex-col items-center justify-center group relative overflow-hidden rounded-xl border transition-all duration-300 cursor-pointer ${isDark ? 'border-slate-700 hover:border-indigo-500 hover:shadow-indigo-900/30' : 'border-slate-200 hover:border-indigo-400 hover:shadow-indigo-200/50'} shadow-sm hover:shadow-lg`}
                >
                    <div className="absolute inset-0 pointer-events-none opacity-40 group-hover:opacity-70 transition-opacity duration-500 blur-[2px] group-hover:blur-none" style={{ transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%', height: '200%' }}>
                        <OrganizationGalaxy user={user} isDark={isDark} onBack={()=>{}} />
                    </div>
                    <div className={`absolute inset-0 opacity-80 group-hover:opacity-60 transition-opacity bg-gradient-to-t ${isDark ? 'from-[#0B121E] via-[#0B121E]/60 to-transparent' : 'from-white via-white/80 to-transparent'}`} />
                    
                    <div className="relative z-10 flex flex-col items-center p-2 sm:p-4 w-full">
                        <Database className={`w-6 h-6 sm:w-9 sm:h-9 mb-2 sm:mb-3 transition-transform duration-500 group-hover:scale-110 drop-shadow-lg ${isDark ? 'text-indigo-400 group-hover:text-indigo-300' : 'text-indigo-600 group-hover:text-indigo-700'}`} />
                        <span className={`text-xs sm:text-sm font-bold drop-shadow-md text-center truncate w-full transition-colors ${isDark ? 'text-white' : 'text-slate-800'}`}>Interactive Galaxy</span>
                        <span className={`text-[8px] sm:text-[9px] mt-1.5 sm:mt-2 tracking-widest uppercase px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border backdrop-blur-md transition-colors ${isDark ? 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10' : 'text-indigo-600 border-indigo-200 bg-white/80'}`}>Click to Expand</span>
                    </div>
                </div>
            );
        default:
            return <div className="p-4 text-center text-xs">Widget Unassigned</div>;
    }
};

const AdvancedWidgetDashboard = ({ user, isDark, onNavigate }) => {
    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [openResizeMenuId, setOpenResizeMenuId] = useState(null);
    const [widgetToRemove, setWidgetToRemove] = useState(null);
    const [dragOverWidgetId, setDragOverWidgetId] = useState(null);
    const [draggedWidgetId, setDraggedWidgetId] = useState(null);
    
    const allowedWidgets = useMemo(() => {
        return AVAILABLE_WIDGETS.filter(w => w.roles.includes(user.roleCode));
    }, [user.roleCode]);

    const [pinnedWidgets, setPinnedWidgets] = useState(() => {
        try {
            const saved = localStorage.getItem(`smart_bms_widgets_v3_${user?.id}`);
            if (saved) return JSON.parse(saved);
        } catch(e){}
        return allowedWidgets.slice(0, 5).map(w => ({ id: w.id, cols: w.defaultCols, rows: w.defaultRows }));
    });

    useEffect(() => {
        if (user?.id) {
            localStorage.setItem(`smart_bms_widgets_v3_${user.id}`, JSON.stringify(pinnedWidgets));
        }
    }, [pinnedWidgets, user]);

    const togglePin = (wId) => {
        setPinnedWidgets(prev => {
            if (prev.find(w => w.id === wId)) return prev.filter(w => w.id !== wId);
            const def = allowedWidgets.find(w => w.id === wId);
            return [...prev, { id: wId, cols: def.defaultCols, rows: def.defaultRows }];
        });
    };

    const handleRemoveRequest = (e, wId) => {
        if (e) e.stopPropagation();
        setWidgetToRemove(wId);
    };

    const confirmRemove = () => {
        if (widgetToRemove) {
            setPinnedWidgets(prev => prev.filter(w => w.id !== widgetToRemove));
            setWidgetToRemove(null);
        }
    };

    const cancelRemove = () => {
        setWidgetToRemove(null);
    };

    const updateWidgetSize = (wId, dimension, change) => {
        setPinnedWidgets(prev => prev.map(w => {
            if (w.id === wId) {
                const def = allowedWidgets.find(aw => aw.id === wId);
                let newValue = w[dimension] + change;
                if (dimension === 'cols') {
                    newValue = Math.max(def.minCols, Math.min(newValue, def.maxCols));
                } else if (dimension === 'rows') {
                    newValue = Math.max(def.minRows, Math.min(newValue, def.maxRows));
                }
                return { ...w, [dimension]: newValue };
            }
            return w;
        }));
    };

    const handleDragStart = (e, id) => {
        setDraggedWidgetId(id);
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => {
            const el = document.getElementById(`widget-${id}`);
            if(el) el.classList.add('opacity-40', 'scale-[0.98]');
        }, 0);
    };
    
    const handleDragEnd = (e) => {
        setDraggedWidgetId(null);
        setDragOverWidgetId(null);
        setTimeout(() => {
            if(e.target) e.target.classList.remove('opacity-40', 'scale-[0.98]');
        }, 0);
    };
    
    const handleDragOver = (e, targetId) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverWidgetId !== targetId) {
            setDragOverWidgetId(targetId);
        }
    };

    const handleDragLeave = () => {
        setDragOverWidgetId(null);
    };
    
    const handleDrop = (e, targetId) => {
        e.preventDefault();
        setDragOverWidgetId(null);
        if (!draggedWidgetId || draggedWidgetId === targetId) return;
        
        setPinnedWidgets(prev => {
            const newArr = [...prev];
            const fromIdx = newArr.findIndex(w => w.id === draggedWidgetId);
            const toIdx = newArr.findIndex(w => w.id === targetId);
            const [movedItem] = newArr.splice(fromIdx, 1);
            newArr.splice(toIdx, 0, movedItem);
            return newArr;
        });
    };

    const categories = ['All', ...new Set(allowedWidgets.map(w => w.category))];

    return (
        <div className="mb-6 sm:mb-8 relative z-0 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
            {openResizeMenuId && (
                <div className="fixed inset-0 z-40" onClick={() => setOpenResizeMenuId(null)} />
            )}

            <div className="flex flex-row items-center justify-between mb-3 sm:mb-4 px-1 gap-2 sm:gap-0">
                <div className="min-w-0 flex-1">
                    <h3 className={`text-base sm:text-xl font-bold tracking-tight truncate ${isDark ? 'text-white' : 'text-slate-800'}`}>My Workspace</h3>
                    <p className={`text-[10px] sm:text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Personalized telemetry widgets</p>
                </div>
                <button 
                    onClick={() => setIsPanelOpen(true)}
                    className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all active:scale-95 shadow-sm flex items-center shrink-0 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700' : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200'}`}
                >
                    <Plus size={14} className="mr-1 sm:mr-2" /> Pin Widgets
                </button>
            </div>

            {pinnedWidgets.length === 0 ? (
                <div className={`w-full py-12 rounded-2xl border border-dashed flex flex-col items-center justify-center text-center animate-in zoom-in-95 ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-white border-slate-300'}`}>
                    <LayoutDashboard size={32} className={`mb-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    <p className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Your dashboard is empty</p>
                    <button onClick={() => setIsPanelOpen(true)} className="mt-3 text-sm text-blue-500 font-bold hover:text-blue-400 transition-colors hover:underline">Pin widgets to get started</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 grid-flow-row-dense items-start">
                    {pinnedWidgets.map((w) => {
                        const wDef = allowedWidgets.find(aw => aw.id === w.id);
                        if (!wDef) return null;
                        
                        const colSpanClasses = {
                            1: 'col-span-1',
                            2: 'col-span-1 sm:col-span-2',
                            3: 'col-span-1 sm:col-span-2 lg:col-span-3',
                            4: 'col-span-1 sm:col-span-2 lg:col-span-4',
                        };
                        const spanClass = colSpanClasses[w.cols] || colSpanClasses[1];
                        
                        let rowClass = 'row-span-1 h-[180px]';
                        if (w.rows === 4) rowClass = 'row-span-4 h-[756px] sm:h-[792px]';
                        else if (w.rows === 3) rowClass = 'row-span-3 h-[564px] sm:h-[588px]';
                        else if (w.rows === 2) rowClass = 'row-span-2 h-[372px] sm:h-[384px]';

                        const isDragOver = dragOverWidgetId === w.id;

                        return (
                            <div 
                                id={`widget-${w.id}`}
                                key={w.id} 
                                draggable
                                onDragStart={(e) => handleDragStart(e, w.id)}
                                onDragEnd={handleDragEnd}
                                onDragOver={(e) => handleDragOver(e, w.id)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, w.id)}
                                onClick={() => onNavigate && onNavigate(wDef.targetFeature)}
                                className={`rounded-[1.25rem] sm:rounded-2xl border transition-all duration-300 ease-out flex flex-col group shadow-sm hover:shadow-xl hover:-translate-y-1 relative min-w-0 ${openResizeMenuId === w.id ? 'z-50 scale-[1.02] shadow-2xl ring-2 ring-indigo-500/50' : 'z-10 cursor-pointer'} ${isDragOver ? 'ring-4 ring-indigo-500 scale-[1.02] z-40 opacity-90' : ''} ${isDark ? 'bg-[#0B121E] border-slate-800/80 hover:border-indigo-500/50' : 'bg-white border-slate-200 hover:border-indigo-300'} ${spanClass} ${rowClass}`}
                            >
                                <div className={`p-2.5 sm:p-3 rounded-t-[1.25rem] sm:rounded-t-2xl border-b flex justify-between items-center transition-colors relative z-50 w-full min-w-0 ${isDark ? 'border-slate-800 bg-slate-900/40 group-hover:bg-slate-800/40' : 'border-slate-100 bg-slate-50 group-hover:bg-slate-100'}`}>
                                    <div className="flex items-center gap-1.5 sm:gap-2 px-1 min-w-0 flex-1">
                                        <div className={`p-1 -ml-1 rounded cursor-grab active:cursor-grabbing hover:bg-slate-500/20 transition-colors ${isDark ? 'text-slate-500 hover:text-indigo-400' : 'text-slate-400 hover:text-indigo-600'}`}>
                                            <GripHorizontal size={14} />
                                        </div>
                                        <span 
                                            className={`font-semibold text-[10px] sm:text-xs tracking-wide uppercase hover:text-indigo-500 cursor-pointer transition-colors truncate w-full flex-1 ${isDark ? 'text-slate-300 hover:text-indigo-400' : 'text-slate-700'}`}
                                            onClick={(e) => { e.stopPropagation(); if (onNavigate) onNavigate(wDef.targetFeature); }}
                                            title="Open Feature"
                                        >
                                            {wDef.name}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-0.5 sm:gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0 ml-1">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); setOpenResizeMenuId(openResizeMenuId === w.id ? null : w.id); }} 
                                            className={`p-1 sm:p-1.5 rounded transition-colors ${openResizeMenuId === w.id ? 'bg-indigo-500 text-white shadow-lg' : (isDark ? 'text-slate-500 hover:bg-slate-800 hover:text-white' : 'text-slate-400 hover:bg-slate-200 hover:text-slate-900')}`} 
                                            title="Resize Widget Options"
                                        >
                                            <MoveHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        </button>
                                        <button onClick={(e) => handleRemoveRequest(e, w.id)} className={`p-1 sm:p-1.5 rounded transition-colors ${isDark ? 'text-slate-500 hover:bg-slate-800 hover:text-red-400' : 'text-slate-400 hover:bg-slate-200 hover:text-red-600'}`} title="Unpin widget">
                                            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        </button>
                                    </div>

                                    {openResizeMenuId === w.id && (
                                        <div 
                                            className={`absolute right-0 top-10 sm:top-12 p-3 sm:p-4 rounded-xl sm:rounded-2xl border shadow-2xl z-[100] w-[200px] sm:w-56 animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-300 cursor-default backdrop-blur-xl ${isDark ? 'bg-slate-800/95 border-slate-700/80 shadow-black/50' : 'bg-white/95 border-slate-200/80 shadow-slate-300/50'}`} 
                                            onClick={e => e.stopPropagation()}
                                        >
                                            <div className="mb-3 sm:mb-4 text-[9px] sm:text-[10px] font-extrabold text-indigo-500 uppercase tracking-widest flex items-center gap-1.5 sm:gap-2">
                                                <Layers size={12} /> Dimension Controls
                                            </div>
                                            
                                            <div className="flex items-center justify-between mb-3 sm:mb-4">
                                                <span className={`text-[10px] sm:text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Width Scale</span>
                                                <div className={`flex items-center rounded-lg p-0.5 sm:p-1 shadow-inner border ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                                    <button onClick={(e) => { e.stopPropagation(); updateWidgetSize(w.id, 'cols', -1); }} disabled={w.cols <= wDef.minCols} className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md text-sm font-bold transition-all active:scale-90 ${isDark ? 'hover:bg-slate-700 disabled:opacity-30 text-white' : 'hover:bg-white hover:shadow-sm disabled:opacity-30 text-slate-800'}`}>-</button>
                                                    <span className={`w-5 sm:w-6 text-center text-[10px] sm:text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{w.cols}</span>
                                                    <button onClick={(e) => { e.stopPropagation(); updateWidgetSize(w.id, 'cols', 1); }} disabled={w.cols >= wDef.maxCols} className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md text-sm font-bold transition-all active:scale-90 ${isDark ? 'hover:bg-slate-700 disabled:opacity-30 text-white' : 'hover:bg-white hover:shadow-sm disabled:opacity-30 text-slate-800'}`}>+</button>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <span className={`text-[10px] sm:text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Height Scale</span>
                                                <div className={`flex items-center rounded-lg p-0.5 sm:p-1 shadow-inner border ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                                    <button onClick={(e) => { e.stopPropagation(); updateWidgetSize(w.id, 'rows', -1); }} disabled={w.rows <= wDef.minRows} className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md text-sm font-bold transition-all active:scale-90 ${isDark ? 'hover:bg-slate-700 disabled:opacity-30 text-white' : 'hover:bg-white hover:shadow-sm disabled:opacity-30 text-slate-800'}`}>-</button>
                                                    <span className={`w-5 sm:w-6 text-center text-[10px] sm:text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{w.rows}</span>
                                                    <button onClick={(e) => { e.stopPropagation(); updateWidgetSize(w.id, 'rows', 1); }} disabled={w.rows >= wDef.maxRows} className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md text-sm font-bold transition-all active:scale-90 ${isDark ? 'hover:bg-slate-700 disabled:opacity-30 text-white' : 'hover:bg-white hover:shadow-sm disabled:opacity-30 text-slate-800'}`}>+</button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 relative p-2 sm:p-4 bg-transparent overflow-hidden rounded-b-[1.25rem] sm:rounded-b-2xl z-0 w-full flex flex-col min-h-0">
                                    <WidgetRenderer id={w.id} isDark={isDark} onExpand={() => onNavigate && onNavigate(wDef.targetFeature)} user={user} widgetData={w} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {isPanelOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in" onClick={() => setIsPanelOpen(false)}>
                    <div 
                        className={`w-full max-w-4xl h-[85vh] sm:h-[80vh] max-h-[700px] flex flex-col sm:flex-row overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] shadow-2xl animate-in zoom-in-95 border ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={`w-full sm:w-1/3 md:w-1/4 flex flex-row sm:flex-col border-b sm:border-b-0 sm:border-r shrink-0 overflow-x-auto sm:overflow-x-visible ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/50 border-slate-200'}`}>
                            <div className="p-3 sm:p-6 pb-3 sm:pb-4 border-b border-transparent shrink-0 hidden sm:block">
                                <h2 className={`text-base sm:text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Pin Widgets</h2>
                            </div>
                            <div className="flex-row flex sm:flex-col sm:flex-1 overflow-x-auto sm:overflow-y-auto p-2 sm:p-4 space-x-2 sm:space-x-0 sm:space-y-1 scrollbar-hide">
                                {categories.map(cat => (
                                    <button 
                                        key={cat}
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`shrink-0 sm:w-full flex items-center px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl text-[10px] sm:text-sm font-semibold transition-all active:scale-95 ${
                                            selectedCategory === cat 
                                                ? (isDark ? 'bg-blue-600 text-white shadow-md' : 'bg-blue-500 text-white shadow-md')
                                                : (isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-200 text-slate-800')
                                        }`}
                                    >
                                        {cat === 'All' ? <LayoutDashboard size={14} className="mr-2 sm:mr-3 opacity-70" /> : <Layers size={14} className="mr-2 sm:mr-3 opacity-70" />}
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className={`flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-[#0B121E]' : 'bg-white'}`}>
                            <div className="p-3 sm:p-6 flex justify-between items-center border-b border-transparent shrink-0">
                                <h3 className={`text-base sm:text-xl font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    {selectedCategory === 'All' ? 'All Available Widgets' : selectedCategory}
                                </h3>
                                <button onClick={() => setIsPanelOpen(false)} className={`p-1.5 sm:p-2 rounded-full transition-colors shrink-0 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-500'}`}>
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-3 sm:p-6 pt-0">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                    {allowedWidgets
                                        .filter(w => selectedCategory === 'All' || w.category === selectedCategory)
                                        .map(w => {
                                            const isPinned = pinnedWidgets.some(pw => pw.id === w.id);
                                            return (
                                                <div key={w.id} className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex flex-col justify-between hover:scale-[1.02] hover:shadow-md ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                                    <div className="flex items-start gap-2.5 sm:gap-3 mb-3 sm:mb-4">
                                                        <div className={`p-2 sm:p-3 rounded-lg sm:rounded-xl shrink-0 ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-white text-indigo-600 shadow-sm'}`}>
                                                            <w.icon size={18} />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h4 className={`text-xs sm:text-base font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{w.name}</h4>
                                                            <p className={`text-[9px] sm:text-xs mt-0.5 sm:mt-1 font-semibold uppercase tracking-wider truncate ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{w.category}</p>
                                                        </div>
                                                    </div>
                                                    <button 
                                                        onClick={() => {
                                                            if (isPinned) handleRemoveRequest(null, w.id);
                                                            else togglePin(w.id);
                                                        }}
                                                        className={`w-full py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-sm font-bold transition-all active:scale-95 ${
                                                            isPinned 
                                                                ? (isDark ? 'bg-slate-800 text-slate-300 hover:bg-rose-900/30 hover:text-rose-400 border border-slate-700' : 'bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-600 border border-slate-300')
                                                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-900/20'
                                                        }`}
                                                    >
                                                        {isPinned ? 'Unpin from Board' : 'Pin to Board'}
                                                    </button>
                                                </div>
                                            );
                                        })
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {widgetToRemove && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={cancelRemove}>
                    <div className={`p-6 rounded-3xl shadow-2xl max-w-sm w-full animate-in zoom-in-95 border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`} onClick={e => e.stopPropagation()}>
                        <div className="flex flex-col items-center text-center mb-6">
                            <div className="h-12 w-12 rounded-full bg-rose-500/10 flex items-center justify-center mb-4">
                                <AlertTriangle className="h-6 w-6 text-rose-500" />
                            </div>
                            <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Remove Widget?</h3>
                            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Are you sure you want to unpin this widget from your dashboard? You can always add it back later from the widget panel.
                            </p>
                        </div>
                        <div className="flex gap-3 justify-center w-full">
                            <button onClick={cancelRemove} className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}>
                                Cancel
                            </button>
                            <button onClick={confirmRemove} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/30 transition-all active:scale-95">
                                Remove
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const MessagingSystem = ({ user, onBack, isDark, onUnreadCountChange }) => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(() => window.messagingTargetUser || null);
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [isSending, setIsSending] = useState(false);
    const [isMobileChatOpen, setIsMobileChatOpen] = useState(() => !!window.messagingTargetUser);

    const editorRef = useRef(null);
    const chatEndRef = useRef(null);
    const activeChatUserRef = useRef(null);
    const pollingRef = useRef(null);
    const highWaterRef = useRef(0);
    const loadingChatRef = useRef(false);

    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const currentUserId = user?.id || user?.employeeId || user?.employee_id || user?.userId;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

    useEffect(() => {
        activeChatUserRef.current = activeChatUser;
    }, [activeChatUser]);

    const bumpToTop = useCallback((memberId) => {
        setOrgMembers(prev => {
            const idx = prev.findIndex(m => String(m.id) === String(memberId));
            if (idx <= 0) return prev;
            const copy = [...prev];
            const [member] = copy.splice(idx, 1);
            return [member, ...copy];
        });
    }, []);

    const fetchMembers = useCallback(async () => {
        setIsLoading(true);
        setDirectoryError(null);
    const setActiveModule = useCallback((mod) => {
        setActiveModuleId(mod?.id || null);
        if (mod?.id === 'workforce') {
            const lastTab = localStorage.getItem('last_workforce_tab') || 'Employee Management';
            setActiveFeature(lastTab);
        } else if (mod?.id === 'operations') {
            setActiveFeature('Ticket Management System');
        } else if (mod?.id === 'knowledge') {
            setActiveFeature('Knowledge Base');
        } else if (mod?.id !== 'analytics') {
            setActiveFeature(null);
        }
    }, []);

    const [activeFeature, setActiveFeature]             = useState(() => {
        if (allowedModules[0]?.id === 'operations') return 'Ticket Management System';
        if (allowedModules[0]?.id === 'knowledge') return 'Knowledge Base';
        if (allowedModules[0]?.id === 'workforce') return localStorage.getItem('last_workforce_tab') || 'Employee Management';
        return null;
    });
    
    const [targetOrgIdForBuilding, setTargetOrgIdForBuilding] = useState(null);
    const [showNotifications, setShowNotifications]     = useState(false);
    const [unreadNotifCount, setUnreadNotifCount]       = useState(0);
    const [unreadMsgCount, setUnreadMsgCount]           = useState(0);
    const [isMobileMenuOpen, setIsMobileMenuOpen]       = useState(false);
    
    const [searchQuery, setSearchQuery]                 = useState('');
    const [searchResults, setSearchResults]             = useState([]);
    const [showSearchResults, setShowSearchResults]     = useState(false);
    const [isMobileSearchOpen, setIsMobileSearchOpen]   = useState(false);

    const notifPollRef = useRef(null);

    const pollNotifCount = useCallback(async () => {
        try {
            const res = await fetch(`${apiUrl}/api/messages/members`, {
                headers: {
                    'x-user-id': String(currentUserId || 6),
                    'x-org-id': String(currentOrgId || 1)
                }
            });
            if (res.ok) {
                const data = await res.json();
                let members = Array.isArray(data) ? data : [];
                
                const pendingTarget = window.messagingTargetUser || activeChatUserRef.current;
                if (pendingTarget) {
                    const targetId = String(pendingTarget.id || pendingTarget.employee_id);
                    const target = members.find(m => String(m.id) === targetId) || pendingTarget;
                    if (!target.name) target.name = `${target.first_name || ''} ${target.last_name || ''}`.trim() || 'User';
                    
                    const targetIdx = members.findIndex(m => String(m.id) === targetId);
                    if (targetIdx > 0) {
                        members.splice(targetIdx, 1);
                        members.unshift(target);
                    } else if (targetIdx === -1) {
                        members.unshift(target);
                    }
                    
                    setOrgMembers(members);
                    setActiveChatUser(target);
                } else {
                    setOrgMembers(members);
                    if (!activeChatUserRef.current && members.length > 0) {
                        setActiveChatUser(members[0]);
                    }
                }
            } else {
                setDirectoryError(`Server error (${res.status}). Please retry.`);
            }
        } catch {
            setDirectoryError('Cannot reach server. Please retry.');
        } finally {
            setIsLoading(false);
        }
    }, [currentUserId, currentOrgId, apiUrl]);

    useEffect(() => { fetchMembers(); }, [fetchMembers]);
    
    useEffect(() => {
        const timer = setTimeout(() => {
            window.messagingTargetUser = null;
        }, 500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!activeChatUser) return;

        loadingChatRef.current = true;
        highWaterRef.current = 0;
        setChatHistory([]);

        const load = async () => {
            try {
                const res = await fetch(
                    `${apiUrl}/api/messages?chatWith=${activeChatUser.id}`,
                    { headers: { 'x-user-id': String(currentUserId || 6) } }
                );
                if (res.ok) {
                    const data = await res.json();
                    const msgs = Array.isArray(data) ? data : [];
                    setChatHistory(msgs);
                    const ids = msgs.map(m => Number(m.message_id)).filter(Boolean);
                    highWaterRef.current = ids.length ? Math.max(...ids) : 0;
                    setUnreadCounts(prev => ({ ...prev, [activeChatUser.id]: 0 }));
                    fetch(`${apiUrl}/api/messages/read`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-user-id': String(currentUserId || 6)
                        },
                        body: JSON.stringify({ senderId: activeChatUser.id })
                    }).catch(() => {});
                }
            } catch { /* silent */ }
            finally { loadingChatRef.current = false; }
        };
        load();
    }, [activeChatUser?.id]);

    const poll = useCallback(async () => {
        if (loadingChatRef.current) return; 
        const chatUser = activeChatUserRef.current;
        if (!chatUser) return;
        try {
            const res = await fetch(
                `${apiUrl}/api/messages?chatWith=${chatUser.id}`,
                { headers: { 'x-user-id': String(currentUserId || 6) } }
    const renderFeature = () => {
        if (activeModule?.id === 'workforce' && !activeFeature) {
            const lastTab = localStorage.getItem('last_workforce_tab') || 'Employee Management';
            return <WorkforceManagementView initialFeature={lastTab} user={effectiveUser} onBack={() => { setActiveModuleId('analytics'); setActiveFeature(null); }} isDark={isDark} onUpdateUser={onUpdateUser} />;
        }
        switch (activeFeature) {
            case 'Organization Management':          return <OrganizationManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onNavigateToBuilding={handleNavigateToBuilding} />;
            case 'Building Management':              return <BuildingManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} targetOrgId={targetOrgIdForBuilding} />;
            case 'Employee Management':
            case 'Role-Based Access Control (RBAC)':
            case 'Attendance Management':
            case 'Leave Management':
            case 'Payroll Management':               return <WorkforceManagementView initialFeature={activeFeature || localStorage.getItem('last_workforce_tab') || 'Employee Management'} user={effectiveUser} onBack={() => { setActiveModuleId('analytics'); setActiveFeature(null); }} isDark={isDark} onUpdateUser={onUpdateUser} />;
            case 'Smart Parking Management':         return <SmartParkingManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Parking Utilization Analytics':    return <ParkingUtilizationAnalytics onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Messaging System':                 return <MessagingSystem user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onUnreadCountChange={setUnreadMsgCount} />;
            case 'Notification Center':              return <NotificationCenter user={effectiveUser} isDark={isDark} onClose={handleBackFromFeature} onUnreadCountChange={setUnreadNotifCount} fullPage={true} />;
            case 'Knowledge Base':                   return <KnowledgeBase user={effectiveUser} isDark={isDark} />;
            case 'Asset Management':                 return <AssetManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Organization Galaxy':              return <OrganizationGalaxy user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onMessageUser={(targetUser) => { window.messagingTargetUser = targetUser; setActiveFeature('Messaging System'); }} />;
            case 'Utility Consumption Monitoring':   return <UtilityConsumptionMonitoring user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Ticket Management System':         return <TicketManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            default: return (
                <div className="text-center py-20 animate-in fade-in duration-500">
                    <Wrench className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeFeature}</h3>
                    <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This feature is currently under development.</p>
                    <button onClick={handleBackFromFeature} className="mt-4 text-blue-500 hover:underline font-semibold">Go Back</button>
                </div>
            );
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;

            const newMsgs = data.filter(
                m => Number(m.message_id) > highWaterRef.current
            );
            if (newMsgs.length === 0) return;

            const maxId = Math.max(...newMsgs.map(m => Number(m.message_id)));
            highWaterRef.current = maxId;

            setChatHistory(prev => {
                const real = prev.filter(m => typeof m.message_id === 'number');
                const existingIds = new Set(real.map(m => m.message_id));
                const toAdd = newMsgs.filter(m => !existingIds.has(m.message_id));
                return toAdd.length ? [...real, ...toAdd] : prev;
            });

            const last = newMsgs[newMsgs.length - 1];
            if (String(last.sender_id) !== String(currentUserId)) {
                bumpToTop(last.sender_id);
            }
        } catch { /* silent */ }
    }, [currentUserId, apiUrl, bumpToTop]);

    const fetchUnread = useCallback(async () => {
        try {
            const res = await fetch(`${apiUrl}/api/messages/unread`, {
                headers: { 'x-user-id': String(currentUserId || 6) }
            });
            if (!res.ok) return;
            const data = await res.json();
            const counts = {};
            data.forEach(item => { counts[item.sender_id] = parseInt(item.count); });
            if (activeChatUserRef.current) counts[activeChatUserRef.current.id] = 0;
            setUnreadCounts(counts);
            const total = Object.values(counts).reduce((sum, c) => sum + c, 0);
            onUnreadCountChange?.(total);
        } catch { /* silent */ }
    }, [currentUserId, apiUrl]);

    useEffect(() => {
        if (orgMembers.length === 0) return;
        fetchUnread();
        pollingRef.current = setInterval(() => {
            poll();
            fetchUnread();
        }, 2500);
        return () => clearInterval(pollingRef.current);
    }, [orgMembers.length, poll, fetchUnread]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    const handleSend = async () => {
        if (!editorRef.current || !activeChatUser || isSending) return;
        const content = editorRef.current.innerHTML;
        if (!editorRef.current.textContent?.trim()) return;

        setIsSending(true);
        const optimisticId = `opt_${Date.now()}`;
        const optimistic = {
            message_id: optimisticId,
            sender_id: currentUserId,
            receiver_id: activeChatUser.id,
            content,
            timestamp: new Date().toISOString()
        };

        setChatHistory(prev => [...prev, optimistic]);
        editorRef.current.innerHTML = '';
        bumpToTop(activeChatUser.id);

        try {
            const res = await fetch(`${apiUrl}/api/messages/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    senderId: currentUserId,
                    recipientId: activeChatUser.id,
                    content
                })
            });
            if (res.ok) {
                const sent = await res.json();
                if (sent?.message_id) {
                    highWaterRef.current = Math.max(highWaterRef.current, Number(sent.message_id));
                    setChatHistory(prev =>
                        prev.map(m => m.message_id === optimisticId
                            ? { ...sent, message_id: Number(sent.message_id) }
                            : m
                        )
                    );
                }
            } else {
                setChatHistory(prev => prev.filter(m => m.message_id !== optimisticId));
            }
        } catch (err) {
            setChatHistory(prev => prev.filter(m => m.message_id !== optimisticId));
        } finally {
            setIsSending(false);
        }
    };

    const handleInput = () => {
        const sel = window.getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const txt = range.startContainer.textContent || '';
        const pos = range.startOffset;
        const at = txt.lastIndexOf('@', pos - 1);
        setShowMentionDropdown(at !== -1 && !txt.substring(at, pos).includes(' '));
    };

    const handleSelectMention = (name) => {
        editorRef.current?.focus();
        const sel = window.getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const node = range.startContainer;
        const pos = range.startOffset;
        const txt = node.textContent || '';
        const at = txt.lastIndexOf('@', pos - 1);
        if (at !== -1) {
            range.setStart(node, at);
            range.setEnd(node, pos);
            range.deleteContents();
            const span = document.createElement('span');
            span.className = 'text-blue-600 font-semibold';
            span.contentEditable = 'false';
            span.textContent = `@${name} `;
            range.insertNode(span);
            range.setStartAfter(span);
            range.setEndAfter(span);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        setShowMentionDropdown(false);
    };
                        {activeFeature || activeModule?.id === 'workforce' ? renderFeature() : (
                            <div className="space-y-4 sm:space-y-6 w-full min-w-0">
                                <div className={`flex items-center gap-3 sm:gap-4 pb-2 border-b w-full min-w-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                    <div className={`p-2.5 sm:p-3 rounded-2xl ${activeModule.color} text-white shadow-lg shrink-0`}>
                                        <activeModule.icon className="h-6 w-6 sm:h-8 sm:w-8" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h3 className={`text-lg sm:text-2xl font-extrabold tracking-tight truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeModule.title}</h3>
                                        <p className={`text-xs sm:text-sm mt-0.5 sm:mt-1 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                            Select a module below to manage your operations
                                        </p>
                                    </div>
                                </div>

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
                <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                    <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
                </button>
                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Messaging System</h2>
            </div>

            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border animate-in fade-in ${isDark ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                    <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{directoryError}</div>
                    <button onClick={fetchMembers} className="flex items-center gap-1 font-medium hover:underline shrink-0">
                        <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </button>
                </div>
            )}

            <div className={`rounded-xl border h-[650px] flex overflow-hidden shadow-sm transition-all duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                
                {/* ── SIDEBAR ── */}
                <div className={`${isMobileChatOpen ? 'hidden md:flex' : 'flex'} w-full md:w-1/3 lg:w-1/4 border-r flex-col ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                        Conversations
                    </div>
                    <div className="overflow-y-auto flex-1 p-2 space-y-1">
                        {isLoading && (
                            <div className="flex justify-center mt-10">
                                <div className="h-6 w-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                            </div>
                        )}
                        {!isLoading && orgMembers.map(member => {
                            const isActive = activeChatUser?.id === member.id;
                            const badge = unreadCounts[member.id] || 0;
                            const avatarColor = getAvatarColor(member.name);
                            return (
                                <div key={member.id} onClick={() => { setActiveChatUser(member); setIsMobileChatOpen(true); }}
                                     className={`p-3 rounded-xl cursor-pointer flex items-center justify-between transition-all duration-200 ${
                                         isActive
                                             ? 'bg-blue-600 text-white shadow-md scale-[1.02]'
                                             : (isDark ? 'text-slate-300 hover:bg-slate-800/60 hover:scale-[1.01]' : 'text-slate-700 hover:bg-slate-100 hover:scale-[1.01]')
                                     }`}>
                                    <div className="flex items-center min-w-0 gap-3">
                                        <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 font-bold transition-transform group-hover:scale-110 ${isActive ? 'bg-white/20 text-white' : avatarColor.bg + ' ' + avatarColor.text}`}>
                                            {member.name.charAt(0)}
                                        </div>
                                        <div className="truncate flex flex-col text-left">
                                            <span className={`text-sm truncate ${badge > 0 && !isActive ? 'font-black' : 'font-medium'}`}>
                                                {member.name}
                                            </span>
                                            <span className={`text-[10px] sm:text-xs truncate ${isActive ? 'text-blue-200' : 'text-slate-400'}`}>
                                                {member.department ? `${member.role} • ${member.department}` : (member.role || 'Employee')}
                                            </span>
                                        </div>
                                    </div>
                                    {badge > 0 && !isActive && (
                                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center shrink-0 animate-in zoom-in">
                                            {badge > 9 ? '9+' : badge}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ── CHAT AREA ── */}
                <div className={`${!isMobileChatOpen ? 'hidden md:flex' : 'flex'} flex-1 flex-col relative`}>
                    {/* Header */}
                    <div className={`p-3 sm:p-4 border-b font-bold flex items-center justify-between ${isDark ? 'border-slate-800 text-white bg-slate-900' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        <div className="flex items-center">
                            <button onClick={() => setIsMobileChatOpen(false)} className={`md:hidden mr-2 p-1.5 rounded-lg transition-colors active:scale-90 ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            {(() => {
                                const headerColor = activeChatUser ? getAvatarColor(activeChatUser.name) : { bg: isDark ? 'bg-slate-800' : 'bg-slate-200', text: isDark ? 'text-slate-400' : 'text-slate-500' };
                                return (
                                    <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 font-bold shadow-sm ${headerColor.bg} ${headerColor.text}`}>
                                        {activeChatUser ? activeChatUser.name.charAt(0) : <User className="h-4 w-4" />}
                                    </div>
                                );
                            })()}
                            {activeChatUser ? activeChatUser.name : 'Select a conversation'}
                        </div>
                        {activeChatUser && (
                            <span className="flex items-center gap-1.5 text-xs font-normal text-green-500">
                                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" /> Live
                            </span>
                        )}
                    </div>

                    {/* Messages */}
                    <div className={`flex-1 p-5 space-y-4 overflow-y-auto ${isDark ? 'bg-slate-950/30' : 'bg-slate-50/50'}`}>
                        {!activeChatUser && !isLoading && (
                            <div className="h-full flex items-center justify-center text-slate-400 animate-in fade-in">
                                Select a conversation to start messaging.
                            </div>
                        )}
                        {activeChatUser && chatHistory.length === 0 && (
                            <div className="text-center text-sm text-slate-400 mt-10 animate-in fade-in">No messages yet. Say hi! 👋</div>
                        )}
                        {chatHistory.map((msg, idx) => {
                            const isMe = String(msg.sender_id) === String(currentUserId);
                            return (
                                <div key={String(msg.message_id) || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 fade-in duration-300`}>
                                    <div className={`px-4 py-2.5 rounded-2xl max-w-[75%] shadow-sm text-sm ${
                                        isMe
                                            ? 'bg-blue-600 text-white rounded-tr-sm'
                                            : isDark ? 'bg-slate-800 text-slate-200 rounded-tl-sm' : 'bg-white border text-slate-800 rounded-tl-sm'
                                    }`} dangerouslySetInnerHTML={{ __html: msg.content || msg.message_text }} />
                                </div>
                            );
                        })}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Mention Dropdown */}
                    {showMentionDropdown && orgMembers.length > 0 && (
                        <div className={`absolute bottom-[110px] left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 animate-in fade-in zoom-in-95 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                            {orgMembers.map(m => (
                                <button key={m.id} type="button" onClick={() => handleSelectMention(m.name)}
                                        className={`w-full text-left px-4 py-2 text-sm font-medium transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                                    {m.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Emoji Picker */}
                    {showEmojiPicker && (
                        <div className={`absolute bottom-[110px] left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 animate-in fade-in zoom-in-95 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                            {quickEmojis.map(e => (
                                <button key={e} type="button"
                                        onClick={() => { editorRef.current?.focus(); document.execCommand('insertText', false, e); setShowEmojiPicker(false); }}
                                        className="text-xl p-1 hover:scale-110 transition-transform rounded">
                                    {e}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Input */}
                    {activeChatUser && (
                        <div className={`p-4 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-white border-t border-slate-200'}`}>
                            <div className={`border rounded-2xl p-3 flex flex-col justify-between min-h-[100px] shadow-sm transition-all duration-300 ${isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-slate-50 border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 text-slate-900'}`}>
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    onInput={handleInput}
                                    placeholder={`Message ${activeChatUser.name.split(' ')[0]}...`}
                                    className={`w-full bg-transparent focus:outline-none text-sm min-h-[40px] pb-2 overflow-y-auto max-h-[80px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words ${isDark ? 'text-white' : 'text-slate-900'}`}
                                    style={{ whiteSpace: 'pre-wrap' }}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                                />
                                <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <button type="button"
                                                onMouseDown={e => { e.preventDefault(); document.execCommand('bold', false, null); editorRef.current?.focus(); }}
                                                className={`p-1.5 rounded transition-colors active:scale-90 ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <Bold className="h-4 w-4" />
                                        </button>
                                        <button type="button"
                                                onClick={() => setShowEmojiPicker(p => !p)}
                                                className={`p-1.5 rounded transition-colors active:scale-90 ${showEmojiPicker ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <Smile className="h-4 w-4" />
                                        </button>
                                        <button type="button"
                                                onMouseDown={e => { e.preventDefault(); editorRef.current?.focus(); document.execCommand('insertText', false, '@'); setShowMentionDropdown(true); }}
                                                className={`p-1.5 rounded transition-colors active:scale-90 ${showMentionDropdown ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <AtSign className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <button type="button" onClick={handleSend} disabled={isSending}
                                            className={`text-white p-2.5 rounded-full shadow-md transition-all duration-200 active:scale-90 ${isSending ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg'}`}>
                                        <Send className="h-4 w-4 fill-current translate-x-px" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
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
        if (isTerminatedUser) {
            return FEATURE_MODULES.map(m => {
                if (m.id === 'workforce') {
                    return {
                        ...m,
                        features: m.features.filter(f => f.name === 'Employee Management')
                    };
                }
                return { ...m, features: [] };
            }).filter(m => m.features.length > 0);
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

    const [activeFeature, setActiveFeature]             = useState(() => {
        if (allowedModules[0]?.id === 'operations') return 'Ticket Management System';
        if (allowedModules[0]?.id === 'knowledge') return 'Knowledge Base';
        return null;
    });
    
    const [targetOrgIdForBuilding, setTargetOrgIdForBuilding] = useState(null);
    const [showNotifications, setShowNotifications]     = useState(false);
    const [unreadNotifCount, setUnreadNotifCount]       = useState(0);
    const [unreadMsgCount, setUnreadMsgCount]           = useState(0);
    const [isMobileMenuOpen, setIsMobileMenuOpen]       = useState(false);
    
    const [searchQuery, setSearchQuery]                 = useState('');
    const [searchResults, setSearchResults]             = useState([]);
    const [showSearchResults, setShowSearchResults]     = useState(false);
    const [isMobileSearchOpen, setIsMobileSearchOpen]   = useState(false);

    const notifPollRef = useRef(null);

    const pollNotifCount = useCallback(async () => {
        try {
            const res = await fetch(`${API}/api/notifications`, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': String(user?.id || ''),
                    'x-org-id':  String(user?.orgId || 1),
                }
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;
            const unread = data.filter(n => !n.is_read).length;
            setUnreadNotifCount(unread);
        } catch { /* silent */ }
    }, [user]);

    useEffect(() => {
        pollNotifCount();
        notifPollRef.current = setInterval(pollNotifCount, 2500);
        return () => clearInterval(notifPollRef.current);
    }, [pollNotifCount]);

    const handleSearch = (query) => {
        setSearchQuery(query);
        setShowSearchResults(true);
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }
        const lowerQuery = query.toLowerCase();
        const results = [];
        
        allowedModules.forEach(mod => {
            mod.features.forEach(feat => {
                let isMatch = feat.name.toLowerCase().includes(lowerQuery);
                const keywords = SEARCH_KEYWORDS[feat.name];
                if (keywords && keywords.some(kw => kw.toLowerCase().includes(lowerQuery))) {
                    isMatch = true;
                }
                if (isMatch) {
                    results.push({
                        feature: feat.name,
                        moduleId: mod.id,
                        moduleTitle: mod.title,
                        icon: mod.icon
                    });
                }
            });
        });
        setSearchResults(results);
    };

    const handleSearchSelect = (res) => {
        const mod = allowedModules.find(m => m.id === res.moduleId);
        if (mod) {
            setActiveModule(mod);
            setActiveFeature(res.feature);
            setTargetOrgIdForBuilding(null); 
            setIsMobileMenuOpen(false);
        }
        setSearchQuery('');
        setShowSearchResults(false);
        setIsMobileSearchOpen(false);
    };

    const handleModuleChange = (module) => { 
        setActiveModule(module); 
        if (module.id === 'operations') {
            setActiveFeature('Ticket Management System');
        } else if (module.id === 'knowledge') {
            setActiveFeature('Knowledge Base');
        } else if (module.id === 'workforce') {
            const lastTab = localStorage.getItem('last_workforce_tab') || 'Employee Management';
            setActiveFeature(lastTab);
        } else if (module.id === 'communication') {
            setActiveFeature('Messaging System'); 
        } else {
            setActiveFeature(null); 
        }
        setTargetOrgIdForBuilding(null); 
        setIsMobileMenuOpen(false);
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
            case 'Payroll Management':               return <WorkforceManagementView initialFeature={activeFeature} user={effectiveUser} onBack={() => { setActiveModuleId('analytics'); setActiveFeature(null); }} isDark={isDark} onUpdateUser={onUpdateUser} />;
            case 'Smart Parking Management':         return <SmartParkingManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Parking Utilization Analytics':    return <ParkingUtilizationAnalytics onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Messaging System':                 return <MessagingSystem user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onUnreadCountChange={setUnreadMsgCount} />;
            case 'Notification Center':              return <NotificationCenter user={effectiveUser} isDark={isDark} onClose={handleBackFromFeature} onUnreadCountChange={setUnreadNotifCount} fullPage={true} />;
            case 'Knowledge Base':                   return <KnowledgeBase user={effectiveUser} isDark={isDark} />;
            case 'Asset Management':                 return <AssetManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Organization Galaxy':              return <OrganizationGalaxy user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} onMessageUser={(targetUser) => { window.messagingTargetUser = targetUser; setActiveFeature('Messaging System'); }} />;
            case 'Utility Consumption Monitoring':   return <UtilityConsumptionMonitoring user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            case 'Ticket Management System':         return <TicketManagement user={effectiveUser} onBack={handleBackFromFeature} isDark={isDark} />;
            default: return (
                <div className="text-center py-20 animate-in fade-in duration-500 zoom-in-95">
                    <Wrench className={`mx-auto h-12 w-12 mb-4 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeFeature}</h3>
                    <p className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This feature is currently under development.</p>
                    <button onClick={handleBackFromFeature} className="mt-4 text-blue-500 hover:text-blue-400 hover:underline font-semibold transition-colors">Go Back</button>
                </div>
            );
        }
    };

    if (!activeModule) return (
        <div className={`min-h-screen flex items-center justify-center transition-colors ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="text-center px-4 animate-in zoom-in-95 duration-500">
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
            
            {isMobileMenuOpen && (
                <div 
                    className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm transition-opacity animate-in fade-in"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            <aside className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-64 md:w-64 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] border-r ${isTerminatedUser ? 'bg-gradient-to-b from-rose-950 via-slate-950 to-black border-rose-600/60 text-white' : (isDark ? 'bg-[#0f172a] border-slate-800 text-white' : 'bg-slate-900 border-slate-900 text-white shadow-2xl md:shadow-none')}`}>
                <div className={`h-16 flex items-center justify-between px-6 border-b shrink-0 transition-colors ${isTerminatedUser ? 'border-rose-600/60 bg-rose-950/40' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <div className="flex items-center">
                        <Building2 className={`h-6 w-6 mr-3 ${isTerminatedUser ? 'text-rose-500' : 'text-blue-400'}`} />
                        <span className="text-xl font-bold tracking-wide">Smart BMS</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden p-1 text-slate-400 hover:text-white transition-colors active:scale-90">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className={`p-4 border-b transition-colors ${isTerminatedUser ? 'border-rose-600/60 bg-rose-950/20' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <div className="flex items-center space-x-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-bold uppercase shrink-0 shadow-inner transition-transform hover:scale-105 cursor-default ${isTerminatedUser ? 'bg-rose-600 border border-rose-400 shadow-rose-600/50' : 'bg-blue-500'}`}>{effectiveUser.name?.charAt(0) || 'U'}</div>
                        <div className="overflow-hidden min-w-0">
                            <p className="text-sm font-medium truncate flex items-center gap-1.5">{effectiveUser.name}</p>
                            <p className={`text-xs truncate font-semibold transition-colors ${isTerminatedUser ? 'text-rose-400' : 'text-slate-400'}`}>
                                {isTerminatedUser ? 'TERMINATED EMPLOYEE' : effectiveUser.roleName}
                            </p>
                        </div>
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-hide">
                    <p className={`px-3 text-xs font-semibold uppercase tracking-wider mb-3 transition-colors ${isTerminatedUser ? 'text-rose-400' : 'text-slate-500'}`}>Authorized Modules</p>
                    {allowedModules.map(module => {
                        const Icon = module.icon;
                        const isActive = activeModule.id === module.id;
                        return (
                            <button key={module.id} onClick={() => handleModuleChange(module)} className={`w-full flex items-center px-3 py-3 text-sm font-medium rounded-xl transition-all duration-200 group ${isActive ? (isTerminatedUser ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/40 font-bold' : 'bg-blue-600 text-white shadow-lg shadow-blue-900/20') : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
                                <Icon className={`mr-3 h-5 w-5 shrink-0 transition-all duration-200 ${isActive ? 'text-white' : 'text-slate-400 group-hover:scale-110 group-hover:text-blue-400'}`} />
                                <span className="truncate flex-1 text-left transition-transform duration-200 group-hover:translate-x-1">{module.title}</span>
                            </button>
                        );
                    })}
                </nav>
                <div className={`p-4 border-t transition-colors ${isTerminatedUser ? 'border-rose-600/60' : (isDark ? 'border-slate-800' : 'border-slate-800')}`}>
                    <button onClick={onLogout} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 group ${isTerminatedUser ? 'text-rose-300 hover:text-white hover:bg-rose-900/60' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
                        <LogOut className={`mr-3 h-5 w-5 shrink-0 transition-transform duration-200 group-hover:-translate-x-1 ${isTerminatedUser ? 'text-rose-400' : 'text-slate-400'}`} /> Sign out
                    </button>
                </div>
            </aside>

            {/* Main Application Area */}
            <main className="flex-1 flex flex-col h-screen w-full overflow-hidden min-w-0 relative">
                {isTerminatedUser && (
                    <div className="bg-gradient-to-r from-rose-700 via-red-800 to-rose-950 border-b-2 border-rose-500 px-4 sm:px-6 py-3 text-white shadow-xl flex items-center justify-between z-50 shrink-0 animate-in slide-in-from-top duration-500">
                        <div className="flex items-center gap-2.5 text-[10px] sm:text-xs md:text-sm font-extrabold tracking-wide min-w-0">
                            <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-rose-200 shrink-0 animate-pulse" />
                            <span className="truncate">SECURITY LOCKDOWN: EMPLOYEE STATUS TERMINATED / REVOKED.</span>
                        </div>
                        <span className="bg-rose-950/90 text-rose-300 border border-rose-500/60 px-3 py-1 rounded-full text-[9px] sm:text-[10px] font-mono font-black uppercase tracking-widest hidden lg:inline-flex items-center gap-1.5 shrink-0">
                            <ShieldOff className="h-3 w-3 text-rose-400" /> ACCESS REVOKED
                        </span>
                    </div>
                )}
                
                <header className={`h-16 border-b flex items-center justify-between px-3 sm:px-6 shrink-0 transition-colors duration-300 z-[60] w-full min-w-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                        {isMobileSearchOpen ? (
                            <div className="flex items-center w-full animate-in fade-in slide-in-from-right-4 duration-300">
                                <button onClick={() => { setIsMobileSearchOpen(false); setSearchQuery(''); }} className={`p-1.5 mr-2 rounded-lg transition-colors active:scale-90 shrink-0 ${isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}>
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <input 
                                        autoFocus
                                        type="text" 
                                        value={searchQuery}
                                        onChange={e => handleSearch(e.target.value)}
                                        placeholder="Search module or feature..." 
                                        className={`w-full pl-9 pr-4 py-1.5 border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} 
                                    />
                                    {showSearchResults && searchQuery.trim() && (
                                        <div className={`absolute top-full left-0 right-0 mt-2 max-h-[60vh] overflow-y-auto rounded-xl shadow-2xl border flex flex-col z-[100] animate-in fade-in zoom-in-95 ${isDark ? 'bg-slate-800 border-slate-700 shadow-black/50' : 'bg-white border-slate-200 shadow-slate-200/50'}`}>
                                            {searchResults.length > 0 ? (
                                                searchResults.map((res, i) => {
                                                    const Icon = res.icon || LayoutDashboard;
                                                    return (
                                                        <button key={`${res.feature}-${i}`} onClick={() => handleSearchSelect(res)} className={`flex items-center text-left px-3 py-2.5 transition-colors ${isDark ? 'hover:bg-slate-700/50 text-slate-200' : 'hover:bg-slate-50 text-slate-700'}`}>
                                                            <Icon size={16} className={`mr-3 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="text-sm font-semibold truncate">{res.feature}</span>
                                                                <span className="text-[10px] uppercase tracking-wider opacity-70 truncate">{res.moduleTitle}</span>
                                                            </div>
                                                        </button>
                                                    );
                                                })
                                            ) : (
                                                <div className={`px-4 py-4 text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No features found</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                <button onClick={() => setIsMobileMenuOpen(true)} className={`md:hidden p-1.5 sm:p-2 -ml-1 sm:-ml-2 rounded-lg transition-colors active:scale-90 shrink-0 ${isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
                                    <Menu className="h-5 w-5" />
                                </button>
                                <h1 className={`text-sm sm:text-lg md:text-xl font-semibold flex items-center min-w-0 flex-1 truncate transition-colors ${isDark ? 'text-white' : 'text-slate-800'}`}>
                                    <LayoutDashboard className={`hidden sm:block mr-2 h-5 w-5 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                    <span className="truncate">
                                        {!activeFeature
                                            ? `Welcome, ${effectiveUser.name}`
                                            : activeFeature}
                                    </span>
                                </h1>
                            </>
                        )}
                    </div>
                    
                    {!isMobileSearchOpen && (
                        <div className="flex items-center space-x-1 sm:space-x-4 shrink-0 relative">
                            <button onClick={toggleTheme} className={`p-2 rounded-full transition-all active:scale-90 focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200'}`} aria-label="Toggle Dark Mode">
                                {isDark ? <Sun size={16} className="sm:w-[18px] sm:h-[18px]" /> : <Moon size={16} className="sm:w-[18px] sm:h-[18px]" />}
                            </button>
                            
                            <button onClick={() => setIsMobileSearchOpen(true)} className={`md:hidden p-2 rounded-full transition-colors active:scale-90 ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
                                <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                            </button>
                            
                            <div className="relative hidden md:block">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input 
                                    type="text" 
                                    value={searchQuery}
                                    onChange={e => handleSearch(e.target.value)}
                                    onFocus={() => setShowSearchResults(true)}
                                    placeholder="Search..." 
                                    className={`pl-9 pr-4 py-1.5 border rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-48 lg:w-64 transition-colors relative z-[70] ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} 
                                />
                                {showSearchResults && searchQuery.trim() && (
                                    <>
                                        <div className="fixed inset-0 z-[65]" onClick={() => setShowSearchResults(false)} />
                                        <div className={`absolute top-full right-0 mt-2 w-72 max-h-80 overflow-y-auto rounded-xl shadow-2xl border flex flex-col z-[100] animate-in fade-in zoom-in-95 ${isDark ? 'bg-slate-800 border-slate-700 shadow-black/50' : 'bg-white border-slate-200 shadow-slate-200/50'}`}>
                                            {searchResults.length > 0 ? (
                                                searchResults.map((res, i) => {
                                                    const Icon = res.icon || LayoutDashboard;
                                                    return (
                                                        <button key={`${res.feature}-${i}`} onClick={() => handleSearchSelect(res)} className={`flex items-center text-left px-4 py-3 transition-colors ${isDark ? 'hover:bg-slate-700/50 text-slate-200' : 'hover:bg-slate-50 text-slate-700'}`}>
                                                            <Icon size={16} className={`mr-3 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="text-sm font-semibold truncate">{res.feature}</span>
                                                                <span className="text-[10px] uppercase tracking-wider opacity-70 truncate">{res.moduleTitle}</span>
                                                            </div>
                                                        </button>
                                                    );
                                                })
                                            ) : (
                                                <div className={`px-4 py-6 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No features found</div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="relative">
                                <button
                                    onClick={() => setShowNotifications(prev => !prev)}
                                    className={`relative p-2 rounded-full transition-colors active:scale-90 ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                                >
                                    <Bell className="h-5 w-5 sm:h-5 sm:w-5" />
                                    {totalUnread > 0 && (
                                        <span className="absolute top-0 right-0 h-3.5 w-3.5 sm:h-4 sm:w-4 bg-red-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900 animate-pulse">
                                            {totalUnread > 9 ? '9+' : totalUnread}
                                        </span>
                                    )}
                                </button>

                                {showNotifications && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                                        <div className="absolute right-0 top-12 z-50 w-[85vw] sm:w-[400px] animate-in fade-in slide-in-from-top-4">
                                            <NotificationCenter
                                                user={effectiveUser}
                                                isDark={isDark}
                                                onClose={() => setShowNotifications(false)}
                                                onUnreadCountChange={setUnreadNotifCount}
                                                onOpenMessaging={() => { setShowNotifications(false); setActiveFeature('Messaging System'); }}
                                            />
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </header>

                <div className="flex-1 overflow-auto p-3 sm:p-6 lg:p-8 w-full min-w-0 z-0 relative">
                    <div key={`${activeModule?.id}-${activeFeature}`} className="max-w-[1400px] mx-auto w-full min-w-0 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">

                        {!activeFeature && activeModule.id === 'analytics' && (
                            <AdvancedWidgetDashboard 
                                user={effectiveUser} 
                                isDark={isDark} 
                                onNavigate={(featureName) => setActiveFeature(featureName)} 
                            />
                        )}

                        {activeFeature ? renderFeature() : (
                            activeModule.id !== 'analytics' && (
                                <div className="space-y-4 sm:space-y-6 w-full min-w-0 animate-in fade-in zoom-in-95 duration-500">
                                    <div className={`flex items-center gap-3 sm:gap-4 pb-2 border-b w-full min-w-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                                        <div className={`p-2.5 sm:p-3 rounded-2xl ${activeModule?.color || 'bg-blue-500'} text-white shadow-lg shrink-0`}>
                                            {activeModule?.icon ? <activeModule.icon className="h-6 w-6 sm:h-8 sm:w-8" /> : <LayoutDashboard className="h-6 w-6 sm:h-8 sm:w-8" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className={`text-lg sm:text-2xl font-extrabold tracking-tight truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeModule?.title}</h3>
                                            <p className={`text-xs sm:text-sm mt-0.5 sm:mt-1 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                Select a module below to manage your operations
                                            </p>
                                        </div>
                                    </div>

                                    {activeModule?.id === 'facility' ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                            {activeModule.features.map((feature, idx) => {
                                                const info = getFeatureDisplayInfo(feature.name, effectiveUser.roleCode);
                                                const cardStyles = [
                                                    'from-blue-600 to-indigo-600',
                                                    'from-emerald-500 to-teal-600',
                                                    'from-orange-500 to-red-500',
                                                    'from-purple-500 to-pink-600'
                                                ];
                                                const bgGradient = cardStyles[idx % cardStyles.length];
                                                const featureImgMap = {
                                                    'Organization Management': orgSvg,
                                                    'Building Management': bldgSvg,
                                                    'Asset Management': assetSvg,
                                                    'Utility Consumption Monitoring': utilSvg
                                                };
                                                const featureImg = featureImgMap[feature.name] || bldgSvg;

                                                return (
                                                    <div 
                                                        key={idx} 
                                                        onClick={() => setActiveFeature(feature.name)}
                                                        className={`group relative overflow-hidden rounded-[1.5rem] sm:rounded-3xl cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl flex flex-row items-stretch ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200 shadow-xl shadow-slate-200/50'}`}
                                                    >
                                                        <div className={`absolute top-0 right-0 -mt-8 -mr-8 sm:-mt-12 sm:-mr-12 w-32 h-32 sm:w-48 sm:h-48 rounded-full bg-gradient-to-br ${bgGradient} opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all duration-700 blur-2xl sm:blur-3xl`}></div>
                                                        
                                                        <div className="p-4 sm:p-8 flex flex-col justify-between relative z-10 flex-1 min-w-0">
                                                            <div>
                                                                <h4 className={`text-base sm:text-xl font-bold mb-1.5 sm:mb-2 leading-tight truncate transition-colors ${isDark ? 'text-white group-hover:text-blue-400' : 'text-slate-900 group-hover:text-blue-600'}`}>
                                                                    {info.title}
                                                                </h4>
                                                                <p className={`text-[10px] sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-none transition-colors ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                                    {info.desc}
                                                                </p>
                                                            </div>
                                                            
                                                            <div className="mt-3 sm:mt-8 flex items-center text-[10px] sm:text-sm font-semibold text-blue-500 opacity-90 group-hover:opacity-100 transition-all duration-300 transform group-hover:translate-x-2">
                                                                Launch Module <ChevronRight size={14} className="ml-1 sm:w-4 sm:h-4" />
                                                            </div>
                                                        </div>

                                                        <div className="w-[80px] sm:w-[160px] shrink-0 flex items-center justify-center relative z-10 p-3 sm:p-6 bg-gradient-to-bl from-slate-100 to-transparent dark:from-slate-800/50 dark:to-transparent">
                                                            <img src={featureImg} alt={info.title} className="w-full h-auto drop-shadow-xl group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500" />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className={`rounded-[1.25rem] sm:rounded-2xl shadow-sm border overflow-hidden transition-colors duration-300 w-full ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
                                            <ul className={`grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-[1px] bg-slate-200 dark:bg-slate-800`}>
                                                {activeModule.features.map((feature, idx) => {
                                                    const info = getFeatureDisplayInfo(feature.name, effectiveUser.roleCode);
                                                    return (
                                                        <li key={idx} onClick={() => setActiveFeature(feature.name)} className={`px-4 sm:px-6 py-3.5 sm:py-4 flex items-center group cursor-pointer transition-colors w-full min-w-0 ${isDark ? 'bg-slate-900 hover:bg-slate-800/80' : 'bg-white hover:bg-slate-50'}`}>
                                                            <div className="flex-shrink-0 mr-3 sm:mr-4 hidden sm:block">
                                                                <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-bold text-xs ${isDark ? 'bg-blue-900/30 border-blue-800/50 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>{idx + 1}</div>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className={`text-xs sm:text-sm font-semibold truncate transition-colors ${isDark ? 'text-slate-200 group-hover:text-white' : 'text-slate-900 group-hover:text-blue-700'}`}>{info.title}</p>
                                                                <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate hidden sm:block">{info.desc}</p>
                                                            </div>
                                                            <ChevronRight className={`h-4 w-4 sm:h-5 sm:w-5 ml-2 shrink-0 transition-transform ${isDark ? 'text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1' : 'text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1'}`} />
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )
                        )}
                    </div>
                </div>
                
                {/* Global AI Assistant Floating Side Panel (Visible only on Dashboard) */}
                {!activeFeature && activeModule?.id === 'analytics' && (
                    <SmartBMSAssistant user={effectiveUser} isDark={isDark} />
                )}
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
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[90%] sm:w-auto bg-red-500 text-white px-4 sm:px-6 py-3 rounded-2xl shadow-2xl flex items-center justify-center space-x-3 border-2 border-red-400 animate-in slide-in-from-top-4 duration-500">
                    <AlertTriangle className="h-5 w-5 animate-pulse shrink-0" />
                    <span className="font-semibold text-xs sm:text-sm text-center">Session expiring in less than 5 minutes. Please save your work!</span>
                </div>
            )}
            <div key={user ? 'dashboard' : 'login'} className="animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-700 h-full w-full">
                {!user
                    ? <LoginScreen onLogin={handleLogin} isDark={isDark} toggleTheme={toggleTheme} />
                    : <Dashboard user={user} onLogout={handleLogout} isDark={isDark} toggleTheme={toggleTheme} />
                }
            </div>
        </div>
    );
}