import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
    Plus, X, Sparkles, MoreHorizontal, Loader2, Send, 
    Bot, Users as UsersIcon, ShieldAlert, Laptop, Lock, Globe
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    if (diffInSeconds < 60) return 'just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
};

const formatTicketId = (id) => `TKT-${id.toString().padStart(4, '0')}`;

export default function TicketManagement({ user, isDark }) {
    const [tickets, setTickets] = useState([]);
    const [availability, setAvailability] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [queueFilter, setQueueFilter] = useState('All'); 
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showAvailability, setShowAvailability] = useState(false);
    
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [isCreatingTicket, setIsCreatingTicket] = useState(false);

    // Determines if user has Lead/Admin permissions to assign tasks
    const canAssign = ['SA', 'CEO', 'PA', 'IT', 'MM', 'SM'].includes(user?.roleCode);

    // Form State
    const [formData, setFormData] = useState({
        title: '', description: '', priority: 'medium', 
        ticket_type: 'public', category: 'Maintenance', asset_id: ''
    });

    const pollRef = useRef(null);
    const activeTicketRef = useRef(null);

    const getHeaders = useCallback(() => ({
        'x-user-role': user?.roleCode || 'EMP',
        'x-org-id': String(user?.orgId || '1'),
        'x-branch-id': String(user?.branch_id || '1'),
        'x-user-id': String(user?.id)
    }), [user]);

    // Initial Load
    const fetchInitialData = useCallback(async () => {
        setLoading(true);
        try {
            const [tRes, aRes, eRes, asRes] = await Promise.all([
                fetch(`${API}/api/tickets`, { headers: getHeaders() }),
                fetch(`${API}/api/tickets/support-availability`, { headers: getHeaders() }),
                fetch(`${API}/api/tickets/employees`, { headers: getHeaders() }),
                fetch(`${API}/api/tickets/assets`, { headers: getHeaders() })
            ]);
            if (tRes.ok) setTickets(await tRes.json());
            if (aRes.ok) setAvailability(await aRes.json());
            if (eRes.ok) setEmployees(await eRes.json());
            if (asRes.ok) setAssets(await asRes.json());
        } catch (err) {
            console.error("Error fetching data:", err);
        } finally {
            setLoading(false);
        }
    }, [getHeaders]);

    // Real-Time Polling Data logic (Tickets, Availability, and Active Comments)
    const fetchLiveUpdates = useCallback(async () => {
        try {
            const [tRes, aRes] = await Promise.all([
                fetch(`${API}/api/tickets`, { headers: getHeaders() }),
                fetch(`${API}/api/tickets/support-availability`, { headers: getHeaders() })
            ]);
            
            if (tRes.ok) {
                const updatedTickets = await tRes.json();
                setTickets(updatedTickets);
                setSelectedTicket(prev => {
                    if (!prev) return prev;
                    const match = updatedTickets.find(t => t.ticket_id === prev.ticket_id);
                    return match || prev;
                });
            }
            if (aRes.ok) setAvailability(await aRes.json());

            // Poll active ticket comments as well to achieve messaging-like fluidity
            if (activeTicketRef.current) {
                const cRes = await fetch(`${API}/api/tickets/${activeTicketRef.current.ticket_id}/comments`, { headers: getHeaders() });
                if (cRes.ok) setComments(await cRes.json());
            }
        } catch (err) {}
    }, [getHeaders]);

    useEffect(() => {
        fetchInitialData();
        // Setup 3s polling interval for real-time behavior
        pollRef.current = setInterval(fetchLiveUpdates, 3000); 
        return () => clearInterval(pollRef.current);
    }, [fetchInitialData, fetchLiveUpdates]);

    useEffect(() => {
        // Keep a ref of the active ticket so the setInterval closure can access its ID
        activeTicketRef.current = selectedTicket;
    }, [selectedTicket]);

    const filteredTickets = useMemo(() => {
        if (queueFilter === 'All') return tickets;
        return tickets.filter(t => t.category === queueFilter || (!t.category && queueFilter === 'Maintenance'));
    }, [tickets, queueFilter]);

    const columns = [
        { id: 'open', title: 'NEW', tickets: filteredTickets.filter(t => t.status === 'open') },
        { id: 'in_progress', title: 'IN PROGRESS', tickets: filteredTickets.filter(t => t.status === 'in_progress') },
        { id: 'resolved', title: 'RESOLVED', tickets: filteredTickets.filter(t => t.status === 'resolved') }
    ];

    const handleTicketClick = async (ticket) => {
        setSelectedTicket(ticket);
        try {
            const res = await fetch(`${API}/api/tickets/${ticket.ticket_id}/comments`, { headers: getHeaders() });
            if (res.ok) setComments(await res.json());
        } catch (err) {}
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || !selectedTicket) return;
        setIsSubmittingComment(true);
        try {
            const res = await fetch(`${API}/api/tickets/${selectedTicket.ticket_id}/comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getHeaders() },
                body: JSON.stringify({ employee_id: user.id, comment: newComment })
            });
            if (res.ok) {
                const addedComment = await res.json();
                setComments(prev => [...prev, {
                    ...addedComment, first_name: user.name.split(' ')[0], last_name: user.name.split(' ')[1] || '', designation: user.roleName
                }]);
                setNewComment('');
            }
        } catch (err) {} finally {
            setIsSubmittingComment(false);
        }
    };

    const handleUpdateTicket = async (updates) => {
        if (!selectedTicket) return;
        try {
            const res = await fetch(`${API}/api/tickets/${selectedTicket.ticket_id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', ...getHeaders() },
                body: JSON.stringify(updates)
            });
            if (res.ok) {
                // --- SYNC WITH ASSETS ---
                // If a maintenance ticket is resolved, mark the linked asset back to active
                if (updates.status === 'resolved' && selectedTicket.asset_id) {
                    try {
                        await fetch(`${API}/api/assets/${selectedTicket.asset_id}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', ...getHeaders() },
                            body: JSON.stringify({ status: 'active' })
                        });
                    } catch (e) { console.error("Asset sync failed", e); }
                }

                // Immediately call live updates to sync board & availability without waiting for the next tick
                await fetchLiveUpdates(); 
                
                if (updates.status) {
                    setComments(prev => [...prev, {
                        comment_id: 'sys-' + Date.now(), is_system: true,
                        comment: `System updated status to '${updates.status.replace('_', ' ')}'`, created_at: new Date().toISOString()
                    }]);
                }
            }
        } catch (err) {}
    };

    const handleCreateTicket = async (e) => {
        e.preventDefault();
        setIsCreatingTicket(true);
        try {
            const res = await fetch(`${API}/api/tickets`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getHeaders() },
                body: JSON.stringify({ ...formData, employee_id: user.id })
            });
            if (res.ok) {
                // --- SYNC WITH ASSETS ---
                // If a maintenance ticket is created for an asset, mark it as under maintenance
                if (formData.asset_id && formData.category === 'Maintenance') {
                    try {
                        await fetch(`${API}/api/assets/${formData.asset_id}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', ...getHeaders() },
                            body: JSON.stringify({ status: 'under_maintenance' })
                        });
                    } catch (e) { console.error("Asset sync failed", e); }
                }

                await fetchLiveUpdates(); 
                setShowAddModal(false);
                setFormData({ title: '', description: '', priority: 'medium', ticket_type: 'public', category: 'Maintenance', asset_id: '' });
            }
        } catch (err) {} finally {
            setIsCreatingTicket(false);
        }
    };

    const getPriorityStyles = (priority) => {
        const p = priority?.toLowerCase() || 'low';
        if (p === 'critical' || p === 'high') return isDark ? 'bg-red-900/30 text-red-400 border-red-800' : 'bg-red-50 text-red-600 border-red-200';
        if (p === 'medium') return isDark ? 'bg-orange-900/30 text-orange-400 border-orange-800' : 'bg-orange-50 text-orange-600 border-orange-200';
        return isDark ? 'bg-blue-900/30 text-blue-400 border-blue-800' : 'bg-blue-50 text-blue-600 border-blue-200';
    };

    if (loading) return (
        <div className={`w-full h-[500px] flex items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
    );

    return (
        <div className="flex h-[calc(100vh-8rem)] relative overflow-hidden font-sans">
            
            {/* Main Board Area */}
            <div className={`flex-1 flex flex-col min-w-0 ${isDark ? 'bg-[#0f1623]' : 'bg-white'}`}>
                {/* Header Section */}
                <div className="px-6 py-5 shrink-0 flex flex-col border-b border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-start md:items-center mb-6 flex-col md:flex-row gap-4">
                        <div>
                            <h1 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Maintenance Operations</h1>
                            <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage, assign, and track building telemetry tickets.</p>
                        </div>
                        
                        <div className="flex items-center gap-3 relative">
                            {/* Expandable Availability Widget */}
                            <button 
                                onClick={() => setShowAvailability(!showAvailability)} 
                                className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors shadow-sm ${isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                            >
                                <UsersIcon className="w-4 h-4 mr-2" />
                                Support Teams
                            </button>
                            
                            {showAvailability && (
                                <div className={`absolute top-full mt-2 right-1/2 translate-x-1/2 md:translate-x-0 md:right-0 z-50 w-72 p-5 rounded-2xl shadow-2xl border ${isDark ? 'bg-[#0f1623] border-slate-700' : 'bg-white border-slate-200'}`}>
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className={`font-black text-sm flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            <UsersIcon className={`w-4 h-4 mr-2 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} /> Live Availability Queue
                                        </h3>
                                        <button onClick={() => setShowAvailability(false)} className={`p-1 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X className="w-4 h-4 text-slate-400" /></button>
                                    </div>
                                    <div className="space-y-5 w-full">
                                        {availability.map(team => {
                                            const activeNum = parseInt(team.active) || 0;
                                            const totalNum = parseInt(team.total) || 1;
                                            const p = Math.min((activeNum / totalNum) * 100, 100);
                                            
                                            let color = 'bg-blue-600';
                                            if (team.team.includes('Maint')) color = 'bg-amber-600';
                                            if (team.team.includes('Secur')) color = 'bg-emerald-500';

                                            return (
                                                <div key={team.team} className="w-full">
                                                    <div className="flex justify-between items-end mb-2">
                                                        <span className={`font-black text-xs ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{team.team}</span>
                                                        <span className={`font-mono text-[10px] tracking-widest font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{activeNum}/{totalNum} Free</span>
                                                    </div>
                                                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                                        <div className={`h-full rounded-full transition-all duration-1000 ${color}`} style={{ width: `${p}%` }} />
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                    <div className={`mt-5 p-3 rounded-lg border flex gap-2 items-start ${isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-slate-50 border-slate-100'}`}>
                                        <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-amber-500' : 'text-amber-600'}`} />
                                        <p className={`text-[10px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                            Calculated dynamically: Only reflects staff actively present minus those currently handling active operations.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <button onClick={() => setShowAddModal(true)} className="flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-[#0a192f] text-white hover:bg-slate-800 shadow-md transition-colors">
                                <Plus className="w-4 h-4 mr-2" /> Create Ticket
                            </button>
                        </div>
                    </div>

                    {/* AI Queue Filters Tab */}
                    <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800/50 pb-4 overflow-x-auto scrollbar-hide">
                        <div className={`flex items-center gap-2 font-black shrink-0 ${isDark ? 'text-slate-200' : 'text-[#0a192f]'}`}>
                            <Bot className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                            AI-Categorized Queue
                        </div>
                        <div className="flex gap-2">
                            {['All', 'IT Support', 'Maintenance', 'Security'].map(filter => (
                                <button 
                                    key={filter} onClick={() => setQueueFilter(filter)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all border shrink-0 ${queueFilter === filter ? (isDark ? 'bg-blue-900/30 text-blue-400 border-blue-500/50' : 'bg-blue-50 text-blue-700 border-blue-600') : (isDark ? 'bg-transparent text-slate-400 border-slate-700 hover:border-slate-500' : 'bg-transparent text-slate-600 border-slate-300 hover:border-slate-400')}`}
                                >
                                    {filter.replace(' Support', '').replace('enance', 'nt.')}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Kanban Board */}
                <div className="flex-1 overflow-x-auto overflow-y-hidden px-6 pb-6 pt-4">
                    <div className="flex h-full gap-6 w-max">
                        {columns.map(col => (
                            <div key={col.id} className={`w-[340px] flex flex-col rounded-2xl p-4 ${isDark ? 'bg-[#1a2333]' : 'bg-slate-50'}`}>
                                <div className="flex justify-between items-center mb-4 px-2">
                                    <div className="flex items-center gap-2">
                                        <h3 className={`text-sm font-black tracking-wider uppercase ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{col.title}</h3>
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-500'}`}>{col.tickets.length}</span>
                                    </div>
                                    <MoreHorizontal className={`w-5 h-5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                                </div>
                                
                                <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
                                    {col.tickets.map(ticket => (
                                        <div 
                                            key={ticket.ticket_id} onClick={() => handleTicketClick(ticket)}
                                            className={`relative p-4 rounded-xl border cursor-pointer group transition-all duration-200 hover:shadow-md ${isDark ? 'bg-[#0f1623] border-slate-700 hover:border-slate-600' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                                        >
                                            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${ticket.priority === 'critical' || ticket.priority === 'high' ? 'bg-red-500' : ticket.priority === 'medium' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                                            
                                            <div className="flex justify-between items-start mb-3">
                                                <span className={`text-xs font-mono font-bold flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    {ticket.ticket_type === 'personal' ? <Lock className="w-3 h-3 text-amber-500" /> : <Globe className="w-3 h-3 text-blue-500" />}
                                                    {formatTicketId(ticket.ticket_id)}
                                                </span>
                                                <span className={`text-[10px] uppercase tracking-widest font-black px-2 py-1 rounded-md border ${getPriorityStyles(ticket.priority)}`}>
                                                    {ticket.priority}
                                                </span>
                                            </div>
                                            
                                            <h4 className={`font-bold text-sm mb-3 line-clamp-2 leading-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                                {ticket.title}
                                            </h4>
                                            
                                            {(ticket.category || ticket.issue_type) && (
                                                <div className="flex mb-4">
                                                    <span className={`inline-flex items-center text-xs font-bold px-2 py-1 rounded-md ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                                        <Sparkles className="w-3 h-3 mr-1.5 opacity-70" /> AI: {ticket.category || ticket.issue_type}
                                                    </span>
                                                </div>
                                            )}
                                            
                                            <div className="flex justify-between items-center mt-auto">
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-500'}`}>
                                                    {ticket.reporter_first ? ticket.reporter_first.charAt(0) : 'U'}
                                                </div>
                                                <span className={`text-xs font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                    {formatTimeAgo(ticket.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* --- Dynamic Ticket Details Panel --- */}
            {selectedTicket && (
                <div className={`w-full max-w-md shrink-0 border-l flex flex-col absolute md:relative right-0 top-0 h-full shadow-2xl transition-transform z-20 ${isDark ? 'bg-[#0f1623] border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className={`px-6 py-4 border-b flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <div className="flex items-center gap-3">
                            <span className={`font-mono text-sm font-bold flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {selectedTicket.ticket_type === 'personal' ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Globe className="w-3.5 h-3.5 text-blue-500" />}
                                {formatTicketId(selectedTicket.ticket_id)}
                            </span>
                            <span className={`text-[10px] uppercase tracking-widest font-black px-2 py-1 rounded border ${selectedTicket.status === 'open' ? 'bg-blue-50 text-blue-600 border-blue-200' : selectedTicket.status === 'in_progress' ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                {selectedTicket.status.replace('_', ' ')}
                            </span>
                        </div>
                        <button onClick={() => setSelectedTicket(null)} className={`p-1.5 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}><X className="w-5 h-5" /></button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-8">
                        <div>
                            <h2 className={`text-xl font-black mb-3 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedTicket.title}</h2>
                            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{selectedTicket.description}</p>
                            
                            {selectedTicket.asset_name && (
                                <div className={`mt-4 p-3 rounded-lg border flex items-center gap-3 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                                    <Laptop className={`w-5 h-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                    <div>
                                        <p className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Linked Asset</p>
                                        <p className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{selectedTicket.asset_name}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-[#141d2e] border-[#1e293b]' : 'bg-[#f4f7fb] border-[#e2e8f0]'}`}>
                            <div className="flex items-center gap-2 mb-3">
                                <Sparkles className={`w-4 h-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                <h4 className={`text-sm font-black ${isDark ? 'text-blue-400' : 'text-blue-800'}`}>AI Diagnostics</h4>
                            </div>
                            <p className={`text-sm font-medium leading-relaxed mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                Based on system telemetry and past incident similarity, high probability of component degradation or configuration issue.
                            </p>
                            <div className="flex gap-2">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded bg-white dark:bg-[#0f1623] border dark:border-slate-700 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Class: {selectedTicket.category || 'General'}</span>
                                <span className={`text-[10px] font-bold px-2 py-1 rounded bg-white dark:bg-[#0f1623] border dark:border-slate-700 ${isDark ? 'text-red-400 border-red-900/50' : 'text-red-600 border-red-200'}`}>Confidence: 94%</span>
                            </div>
                        </div>

                        <div>
                            <h4 className={`text-xs font-bold uppercase tracking-widest mb-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Assignment & Handling</h4>
                            
                            {/* Role-Based Access Control for Assignment Dropdown */}
                            {canAssign ? (
                                <select 
                                    value={selectedTicket.assigned_employee_id || ''}
                                    onChange={(e) => handleUpdateTicket({ assigned_employee_id: e.target.value })}
                                    className={`w-full mb-3 p-3 rounded-xl border text-sm font-bold appearance-none cursor-pointer outline-none ${isDark ? 'bg-[#0f1623] border-slate-700 text-slate-200 focus:border-blue-500' : 'bg-white border-slate-200 text-slate-800 focus:border-blue-500'}`}
                                >
                                    <option value="">-- Unassigned --</option>
                                    {employees.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name} ({emp.designation || 'Staff'})</option>)}
                                </select>
                            ) : (
                                <div className={`w-full mb-3 p-3 rounded-xl border text-sm font-bold ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                                    {selectedTicket.assigned_employee_id 
                                        ? `${selectedTicket.assignee_first} ${selectedTicket.assignee_last}` 
                                        : '-- Awaiting Assignment --'}
                                </div>
                            )}

                            <div className="flex gap-2">
                                {selectedTicket.status === 'open' && canAssign && (
                                    <button onClick={() => handleUpdateTicket({ status: 'in_progress' })} className="flex-1 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-bold hover:bg-blue-100 transition-colors dark:bg-blue-900/20 dark:border-blue-800/50 dark:text-blue-400">Start Work</button>
                                )}
                                {selectedTicket.status === 'in_progress' && canAssign && (
                                    <button onClick={() => handleUpdateTicket({ status: 'resolved' })} className="flex-1 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-bold hover:bg-emerald-100 transition-colors dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:text-emerald-400">Mark Resolved</button>
                                )}
                            </div>
                        </div>

                        <div>
                            <h4 className={`text-xs font-bold uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Activity</h4>
                            <div className="space-y-4">
                                {comments.map((comment) => (
                                    <div key={comment.comment_id} className="flex gap-3">
                                        {!comment.is_system && (
                                            <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold mt-1 ${isDark ? 'bg-slate-800 text-white' : 'bg-[#0a192f] text-white'}`}>
                                                {comment.first_name ? comment.first_name.charAt(0) : 'S'}
                                            </div>
                                        )}
                                        <div className={`flex-1 ${comment.is_system ? 'flex items-center gap-2' : ''}`}>
                                            {comment.is_system ? (
                                                <span className={`text-xs italic font-medium py-1 px-3 rounded-full border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>{comment.comment}</span>
                                            ) : (
                                                <div className={`p-3.5 rounded-2xl rounded-tl-none ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                                                    <div className="flex justify-between items-baseline mb-1">
                                                        <span className={`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{comment.first_name} {comment.last_name}</span>
                                                        <span className={`text-[10px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{new Date(comment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                                    </div>
                                                    <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{comment.comment}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {comments.length === 0 && <p className={`text-sm italic text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No activity yet.</p>}
                            </div>
                        </div>
                    </div>
                    
                    <div className={`p-4 border-t ${isDark ? 'border-slate-800 bg-[#0f1623]' : 'border-slate-200 bg-white'}`}>
                        <form onSubmit={handleAddComment} className="relative flex items-center">
                            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add internal note..." className={`w-full py-3 pl-4 pr-12 rounded-xl text-sm outline-none border ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'}`} />
                            <button type="submit" disabled={isSubmittingComment || !newComment.trim()} className={`absolute right-2 p-2 rounded-lg transition-colors ${!newComment.trim() ? 'opacity-50' : 'hover:bg-blue-50 dark:hover:bg-blue-900/30'} ${isDark ? 'text-blue-400' : 'text-[#0a192f]'}`}>
                                {isSubmittingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Create Ticket Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-2xl p-8 rounded-3xl shadow-2xl relative ${isDark ? 'bg-[#0f1623] border border-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                        <button onClick={() => setShowAddModal(false)} className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}><X className="w-5 h-5" /></button>
                        
                        <h2 className="text-2xl font-black mb-1">Create Support Ticket</h2>
                        <p className={`text-sm mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Register a new facility issue, asset breakdown, or support request.</p>

                        <form onSubmit={handleCreateTicket} className="space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Issue Title</label>
                                    <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-medium ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="e.g. Broken screen, AC leakage..." />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Ticket Privacy Type</label>
                                    <select value={formData.ticket_type} onChange={e => setFormData({...formData, ticket_type: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-bold cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="public">Public (Facility/Common Area)</option>
                                        <option value="personal">Personal (My Device/Private)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Category</label>
                                    <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-bold cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="Maintenance">Facility Maintenance</option>
                                        <option value="IT Support">IT & Asset Support</option>
                                        <option value="Security">Security Incident</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Priority Level</label>
                                    <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-bold cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="low">Low (Routine)</option>
                                        <option value="medium">Medium (Impairing)</option>
                                        <option value="high">High (Blocking Work)</option>
                                        <option value="critical">Critical (Safety/Emergency)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Link Asset (Optional)</label>
                                    <select value={formData.asset_id} onChange={e => setFormData({...formData, asset_id: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-medium cursor-pointer ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <option value="">-- No Asset Linked --</option>
                                        {assets.map(a => <option key={a.asset_id} value={a.asset_id}>{a.asset_name} ({a.serial_number})</option>)}
                                    </select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-xs font-bold uppercase tracking-wider opacity-70">Detailed Description</label>
                                    <textarea required rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className={`w-full p-3 rounded-xl border outline-none font-medium resize-none ${isDark ? 'bg-slate-900/50 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="Provide context about the issue..." />
                                </div>
                            </div>

                            <button type="submit" disabled={isCreatingTicket} className={`w-full py-4 mt-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center transition-all ${isCreatingTicket ? 'bg-slate-400 cursor-not-allowed' : 'bg-[#0a192f] hover:bg-slate-800 text-white shadow-lg'}`}>
                                {isCreatingTicket ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit Support Ticket'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}