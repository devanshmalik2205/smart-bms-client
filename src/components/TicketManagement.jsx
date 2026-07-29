import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { 
    Plus, X, Sparkles, MoreHorizontal, Loader2, Send, 
    Bot, Users as UsersIcon, ShieldAlert, Laptop, Lock, Globe, CheckCircle2
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((new Date() - date) / 1000);
    if (diffInSeconds < 60) return 'just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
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

    const canAssign = ['SA', 'CEO', 'PA', 'IT', 'MM', 'SM'].includes(user?.roleCode);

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
                    return updatedTickets.find(t => t.ticket_id === prev.ticket_id) || prev;
                });
            }
            if (aRes.ok) setAvailability(await aRes.json());

            if (activeTicketRef.current) {
                const cRes = await fetch(`${API}/api/tickets/${activeTicketRef.current.ticket_id}/comments`, { headers: getHeaders() });
                if (cRes.ok) setComments(await cRes.json());
            }
        } catch (err) {}
    }, [getHeaders]);

    useEffect(() => {
        fetchInitialData();
        pollRef.current = setInterval(fetchLiveUpdates, 3000); 
        return () => clearInterval(pollRef.current);
    }, [fetchInitialData, fetchLiveUpdates]);

    useEffect(() => {
        activeTicketRef.current = selectedTicket;
    }, [selectedTicket]);

    const filteredTickets = useMemo(() => {
        if (queueFilter === 'All') return tickets;
        return tickets.filter(t => t.category === queueFilter || (!t.category && queueFilter === 'Maintenance'));
    }, [tickets, queueFilter]);

    const columns = [
        { id: 'open', title: 'Awaiting Action', tickets: filteredTickets.filter(t => t.status === 'open') },
        { id: 'in_progress', title: 'Active Operations', tickets: filteredTickets.filter(t => t.status === 'in_progress') },
        { id: 'resolved', title: 'Resolved Matrix', tickets: filteredTickets.filter(t => t.status === 'resolved') }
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
                if (updates.status === 'resolved' && selectedTicket.asset_id) {
                    try {
                        await fetch(`${API}/api/assets/${selectedTicket.asset_id}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', ...getHeaders() },
                            body: JSON.stringify({ status: 'active' })
                        });
                    } catch (e) {}
                }
                await fetchLiveUpdates(); 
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
                if (formData.asset_id && formData.category === 'Maintenance') {
                    try {
                        await fetch(`${API}/api/assets/${formData.asset_id}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', ...getHeaders() },
                            body: JSON.stringify({ status: 'under_maintenance' })
                        });
                    } catch (e) {}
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
        if (p === 'critical' || p === 'high') return isDark ? 'bg-red-900/30 text-red-400 border-red-800/50' : 'bg-red-50 text-red-600 border-red-200';
        if (p === 'medium') return isDark ? 'bg-orange-900/30 text-orange-400 border-orange-800/50' : 'bg-orange-50 text-orange-600 border-orange-200';
        return isDark ? 'bg-blue-900/30 text-blue-400 border-blue-800/50' : 'bg-blue-50 text-blue-600 border-blue-200';
    };

    if (loading) return (
        <div className={`w-full h-[500px] flex items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
    );

    return (
        <div className="flex h-[calc(100vh-8rem)] relative overflow-hidden font-sans">
            <div className={`flex-1 flex flex-col min-w-0 ${isDark ? 'bg-[#0b1120]' : 'bg-slate-50'}`}>
                {/* Header */}
                <div className={`px-4 sm:px-6 py-5 shrink-0 flex flex-col border-b ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex justify-between items-start md:items-center mb-6 flex-col md:flex-row gap-4">
                        <div>
                            <h1 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Maintenance Matrix</h1>
                            <p className={`text-sm mt-1 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Real-time facility diagnostics, routing, and operations.</p>
                        </div>
                        
                        <div className="flex items-center gap-2 sm:gap-3 relative w-full md:w-auto">
                            <button 
                                onClick={() => setShowAvailability(!showAvailability)} 
                                className={`flex-1 md:flex-none justify-center flex items-center px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors shadow-sm ${isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                            >
                                <UsersIcon className="w-4 h-4 sm:mr-2 text-blue-500" /> <span className="hidden sm:inline">Support Teams</span>
                            </button>
                            
                            {/* Availability Popup */}
                            {showAvailability && (
                                <div className={`absolute top-full mt-2 left-0 md:left-auto md:right-0 z-50 w-[calc(100vw-2rem)] md:w-72 p-5 rounded-2xl shadow-2xl border ${isDark ? 'bg-[#0f172a] border-slate-700' : 'bg-white border-slate-200'}`}>
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className={`font-black text-sm flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            <ShieldAlert className={`w-4 h-4 mr-2 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} /> Team Availability
                                        </h3>
                                        <button onClick={() => setShowAvailability(false)} className={`p-1 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}><X className="w-4 h-4 text-slate-400" /></button>
                                    </div>
                                    <div className="space-y-5 w-full">
                                        {availability.map(team => {
                                            const activeNum = parseInt(team.active) || 0;
                                            const totalNum = parseInt(team.total) || 1;
                                            const p = Math.min((activeNum / totalNum) * 100, 100);
                                            let color = 'bg-blue-600';
                                            if (team.team.includes('Maint')) color = 'bg-amber-500';
                                            if (team.team.includes('Secur')) color = 'bg-emerald-500';

                                            return (
                                                <div key={team.team} className="w-full">
                                                    <div className="flex justify-between items-end mb-2">
                                                        <span className={`font-bold text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{team.team}</span>
                                                        <span className={`font-mono text-[10px] tracking-widest font-black ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{activeNum}/{totalNum} READY</span>
                                                    </div>
                                                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                                        <div className={`h-full rounded-full transition-all duration-1000 ${color}`} style={{ width: `${p}%` }} />
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            <button onClick={() => setShowAddModal(true)} className="flex-1 md:flex-none justify-center flex items-center px-4 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-all active:scale-95">
                                <Plus className="w-4 h-4 mr-2" /> Log Issue
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 overflow-x-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        <style>{`.scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
                        <div className={`flex items-center gap-2 font-black shrink-0 ${isDark ? 'text-slate-200' : 'text-[#0a192f]'}`}>
                            <Bot className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                            Classification Filter
                        </div>
                        <div className="flex gap-2">
                            {['All', 'IT Support', 'Maintenance', 'Security'].map(filter => (
                                <button 
                                    key={filter} onClick={() => setQueueFilter(filter)}
                                    className={`px-4 py-1.5 whitespace-nowrap rounded-full text-sm font-bold transition-all border shrink-0 ${queueFilter === filter ? (isDark ? 'bg-blue-900/40 text-blue-400 border-blue-500/50 shadow-inner' : 'bg-blue-50 text-blue-700 border-blue-600 shadow-sm') : (isDark ? 'bg-slate-800/50 text-slate-400 border-slate-700 hover:border-slate-500' : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400 hover:bg-slate-50')}`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Kanban Board */}
                <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 sm:px-6 pb-6 pt-6 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
                    <div className="flex h-full gap-4 sm:gap-6 w-max">
                        {columns.map(col => (
                            <div key={col.id} className={`w-[85vw] sm:w-[360px] flex flex-col rounded-3xl p-4 border shadow-sm shrink-0 ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'}`}>
                                <div className="flex justify-between items-center mb-4 px-2">
                                    <div className="flex items-center gap-2">
                                        <h3 className={`text-sm font-black tracking-wider uppercase ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{col.title}</h3>
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>{col.tickets.length}</span>
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
                                    {col.tickets.map(ticket => (
                                        <div 
                                            key={ticket.ticket_id} onClick={() => handleTicketClick(ticket)}
                                            className={`relative p-5 rounded-2xl border cursor-pointer group transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${isDark ? 'bg-[#1e293b] border-slate-700 hover:border-slate-500 hover:shadow-black/50' : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-blue-900/5'}`}
                                        >
                                            {/* Priority Color Bar */}
                                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl ${ticket.priority === 'critical' || ticket.priority === 'high' ? 'bg-red-500' : ticket.priority === 'medium' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                                            
                                            <div className="flex justify-between items-start mb-3 gap-2">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full flex items-center gap-1 ${ticket.ticket_type === 'private' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'}`}>
                                                        {ticket.ticket_type === 'private' ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                                                        {ticket.ticket_type}
                                                    </span>
                                                    <span className={`text-xs font-mono font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                        {formatTicketId(ticket.ticket_id)}
                                                    </span>
                                                </div>
                                                <span className={`text-[9px] uppercase tracking-widest font-black px-2 py-1 rounded-md border shrink-0 ${getPriorityStyles(ticket.priority)}`}>
                                                    {ticket.priority}
                                                </span>
                                            </div>
                                            
                                            <h4 className={`font-bold text-[15px] mb-3 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                {ticket.title}
                                            </h4>
                                            
                                            <div className="flex justify-between items-end mt-4">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border-2 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-100 border-white text-slate-600 shadow-sm'}`}>
                                                        {ticket.reporter_first ? ticket.reporter_first.charAt(0) : 'U'}
                                                    </div>
                                                    {ticket.assigned_employee_id && (
                                                        <div className={`-ml-4 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black border-2 bg-blue-600 border-white text-white shadow-sm dark:border-slate-800`}>
                                                            {ticket.assignee_first ? ticket.assignee_first.charAt(0) : 'A'}
                                                        </div>
                                                    )}
                                                </div>
                                                <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                    {formatTimeAgo(ticket.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                    {col.tickets.length === 0 && (
                                        <div className={`text-center py-8 text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Queue Empty</div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Dynamic Ticket Details Panel */}
            {selectedTicket && (
                <div className={`w-full max-w-md shrink-0 border-l flex flex-col absolute md:relative right-0 top-0 h-full shadow-2xl transition-transform z-20 ${isDark ? 'bg-[#0f172a] border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className={`px-6 py-4 border-b flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded flex items-center gap-1.5 ${selectedTicket.ticket_type === 'private' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400'}`}>
                                {selectedTicket.ticket_type === 'private' ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                                {selectedTicket.ticket_type} TICKET
                            </span>
                            <span className={`font-mono text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {formatTicketId(selectedTicket.ticket_id)}
                            </span>
                        </div>
                        <button onClick={() => setSelectedTicket(null)} className={`p-1.5 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}><X className="w-5 h-5" /></button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-8">
                        <div>
                            <h2 className={`text-2xl font-black mb-3 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedTicket.title}</h2>
                            <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{selectedTicket.description}</p>
                            
                            {selectedTicket.asset_name && (
                                <div className={`mt-5 p-3.5 rounded-xl border flex items-center gap-3 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                                    <Laptop className={`w-5 h-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                                    <div>
                                        <p className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Affected Asset</p>
                                        <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{selectedTicket.asset_name}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div>
                            <h4 className={`text-[10px] font-black uppercase tracking-widest mb-3 flex items-center gap-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                <UsersIcon className="w-3.5 h-3.5" /> Personnel Routing
                            </h4>
                            
                            {canAssign ? (
                                <div className="space-y-3">
                                    <select 
                                        value={selectedTicket.assigned_employee_id || ''}
                                        onChange={(e) => handleUpdateTicket({ assigned_employee_id: e.target.value })}
                                        className={`w-full p-3.5 rounded-xl border text-sm font-bold appearance-none cursor-pointer outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500 hover:border-slate-600' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-blue-500 hover:border-slate-400'}`}
                                    >
                                        <option value="">-- Unassigned (Select Technician) --</option>
                                        {employees.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name} ({emp.designation || 'Staff'})</option>)}
                                    </select>
                                    <p className={`text-[10px] leading-relaxed font-semibold ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                                        Assigning a technician will notify all involved parties securely based on ticket privacy rules.
                                    </p>
                                </div>
                            ) : (
                                <div className={`w-full p-4 rounded-xl border text-sm font-bold flex items-center gap-3 ${isDark ? 'bg-slate-900/50 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${selectedTicket.assigned_employee_id ? 'bg-blue-600' : 'bg-slate-400'}`}>
                                        {selectedTicket.assigned_employee_id ? selectedTicket.assignee_first?.charAt(0) : '?'}
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-black text-slate-500">Current Assignee</p>
                                        {selectedTicket.assigned_employee_id ? `${selectedTicket.assignee_first} ${selectedTicket.assignee_last}` : 'Awaiting Administrator Routing'}
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-2 mt-4">
                                {selectedTicket.status === 'open' && canAssign && (
                                    <button onClick={() => handleUpdateTicket({ status: 'in_progress' })} className="flex-1 py-3 rounded-xl border-2 border-blue-600 bg-blue-600 text-white text-sm font-black hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-500/20">Initiate Work</button>
                                )}
                                {selectedTicket.status === 'in_progress' && canAssign && (
                                    <button onClick={() => handleUpdateTicket({ status: 'resolved' })} className="flex-1 py-3 rounded-xl border-2 border-emerald-500 bg-emerald-500 text-white text-sm font-black hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                                    </button>
                                )}
                            </div>
                        </div>

                        <div>
                            <h4 className={`text-[10px] font-black uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>System Log & Notes</h4>
                            <div className="space-y-4">
                                {comments.map((comment) => (
                                    <div key={comment.comment_id} className="flex gap-3">
                                        {!comment.is_system && (
                                            <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold mt-1 shadow-sm ${isDark ? 'bg-slate-700 text-white' : 'bg-blue-600 text-white'}`}>
                                                {comment.first_name ? comment.first_name.charAt(0) : 'S'}
                                            </div>
                                        )}
                                        <div className={`flex-1 ${comment.is_system ? 'flex justify-center' : ''}`}>
                                            {comment.is_system ? (
                                                <span className={`text-[10px] font-bold uppercase tracking-widest py-1.5 px-4 rounded-full border text-center inline-block ${isDark ? 'bg-slate-900/80 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'}`}>{comment.comment}</span>
                                            ) : (
                                                <div className={`p-4 rounded-2xl rounded-tl-none border shadow-sm ${isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'}`}>
                                                    <div className="flex justify-between items-baseline mb-1">
                                                        <span className={`text-xs font-black ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{comment.first_name} {comment.last_name}</span>
                                                        <span className={`text-[9px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{new Date(comment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                                    </div>
                                                    <p className={`text-[13px] leading-relaxed mt-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{comment.comment}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {comments.length === 0 && <p className={`text-xs font-medium italic text-center ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>No logs recorded.</p>}
                            </div>
                        </div>
                    </div>
                    
                    <div className={`p-5 border-t bg-slate-50/50 dark:bg-slate-900/50 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                        <form onSubmit={handleAddComment} className="relative flex items-center">
                            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Append to log..." className={`w-full py-3.5 pl-4 pr-12 rounded-xl text-sm font-medium outline-none border shadow-inner transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-slate-300 text-slate-900 focus:border-blue-500'}`} />
                            <button type="submit" disabled={isSubmittingComment || !newComment.trim()} className={`absolute right-2 p-2 rounded-lg transition-colors ${!newComment.trim() ? 'opacity-50' : 'hover:bg-blue-100 dark:hover:bg-blue-900/50'} ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                                {isSubmittingComment ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Create Ticket Modal using React Portal to escape parent stacking contexts */}
            {showAddModal && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
                    <div className={`w-full max-w-2xl max-h-[95vh] overflow-y-auto p-6 md:p-8 rounded-[2rem] shadow-2xl relative border ${isDark ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                        <button onClick={() => setShowAddModal(false)} className={`absolute top-4 right-4 md:top-6 md:right-6 p-2 rounded-full transition-colors z-10 ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}><X className="w-5 h-5" /></button>
                        
                        <h2 className="text-2xl font-black mb-1 pr-8">Generate Ticket</h2>
                        <p className={`text-sm mb-6 md:mb-8 font-medium pr-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Register a new facility anomaly, asset malfunction, or routing request.</p>

                        <form onSubmit={handleCreateTicket} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">Issue Nomenclature</label>
                                    <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-bold transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="e.g. Server Rack 4 Overheating" />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">Security Clearance</label>
                                    <select value={formData.ticket_type} onChange={e => setFormData({...formData, ticket_type: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-bold cursor-pointer transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`}>
                                        <option value="public">Public (Visible to Facility)</option>
                                        <option value="private">Private (Restricted to Admins/You)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">System Category</label>
                                    <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-bold cursor-pointer transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`}>
                                        <option value="Maintenance">Facility / Environmental</option>
                                        <option value="IT Support">Hardware / Network</option>
                                        <option value="Security">Access / Breach</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">Severity Level</label>
                                    <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-bold cursor-pointer transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`}>
                                        <option value="low">Low (Routine)</option>
                                        <option value="medium">Medium (Impairing)</option>
                                        <option value="high">High (Blocking Ops)</option>
                                        <option value="critical">Critical (Emergency)</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">Asset Binding (Optional)</label>
                                    <select value={formData.asset_id} onChange={e => setFormData({...formData, asset_id: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-bold cursor-pointer transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`}>
                                        <option value="">-- No Hardware Linked --</option>
                                        {assets.map(a => <option key={a.asset_id} value={a.asset_id}>{a.asset_name} ({a.serial_number})</option>)}
                                    </select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest opacity-70">Diagnostic Description</label>
                                    <textarea required rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className={`w-full p-3.5 rounded-xl border outline-none font-medium resize-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 focus:border-blue-500' : 'bg-slate-50 border-slate-300 focus:border-blue-500'}`} placeholder="Detail the parameters of the anomaly..." />
                                </div>
                            </div>

                            <button type="submit" disabled={isCreatingTicket} className={`w-full py-4 mt-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center transition-all ${isCreatingTicket ? 'bg-slate-500 cursor-not-allowed text-white' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 active:scale-[0.98]'}`}>
                                {isCreatingTicket ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Inject Ticket Into System'}
                            </button>
                        </form>
                    </div>
                </div>,
                document.body
            )}

        </div>
    );
}