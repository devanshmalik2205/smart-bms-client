import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
    Bell, X, CheckCheck, Send, ChevronDown, AlertCircle, Info, Wrench, Users, Megaphone, Maximize2,
    Laptop, Smartphone, Monitor, Server, Keyboard, Mouse, Printer, Camera, Car, CreditCard, Bus, Key, Home, Watch, Box, Cpu,
    Lock, Globe, CheckCircle2
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const SENDER_ROLES = ['PA', 'SA', 'CEO', 'BM', 'DM', 'MM', 'HR', 'IT', 'MS'];

const TYPE_CONFIG = {
    general:      { label: 'General',      icon: Info,        color: 'bg-blue-500',   light: 'bg-blue-50 text-blue-700',     dark: 'bg-blue-900/30 text-blue-300' },
    hr:           { label: 'HR',           icon: Users,       color: 'bg-purple-500', light: 'bg-purple-50 text-purple-700', dark: 'bg-purple-900/30 text-purple-300' },
    it:           { label: 'IT',           icon: AlertCircle, color: 'bg-indigo-500', light: 'bg-indigo-50 text-indigo-700', dark: 'bg-indigo-900/30 text-indigo-300' },
    maintenance:  { label: 'Maintenance',  icon: Wrench,      color: 'bg-orange-500', light: 'bg-orange-50 text-orange-700', dark: 'bg-orange-900/30 text-orange-300' },
    announcement: { label: 'Announcement', icon: Megaphone,   color: 'bg-teal-500',   light: 'bg-teal-50 text-teal-700',    dark: 'bg-teal-900/30 text-teal-300' },
};

const timeAgo = (dateStr) => {
    const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
    if (diff < 60)    return `${diff}s ago`;
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
};

const getAssetIcon = (type) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('laptop')) return Laptop;
    if (t.includes('phone') || t.includes('mobile')) return Smartphone;
    if (t.includes('desktop') || t.includes('monitor')) return Monitor;
    if (t.includes('server')) return Server;
    if (t.includes('keyboard')) return Keyboard;
    if (t.includes('mouse')) return Mouse;
    if (t.includes('printer')) return Printer;
    if (t.includes('camera') || t.includes('cctv')) return Camera;
    if (t.includes('car')) return Car;
    if (t.includes('id card') || t.includes('card')) return CreditCard;
    if (t.includes('bus')) return Bus;
    if (t.includes('key')) return Key;
    if (t.includes('house')) return Home;
    if (t.includes('watch')) return Watch;
    if (t.includes('cpu')) return Cpu;
    return Box;
};

function ComposePanel({ isDark, onSend }) {
    const [title, setTitle]     = useState('');
    const [content, setContent] = useState('');
    const [type, setType]       = useState('general');
    const [error, setError]     = useState('');
    const [sending, setSending] = useState(false);

    const handleSend = async () => {
        if (!title.trim() || !content.trim()) { setError('Title and message are required.'); return; }
        setSending(true);
        setError('');
        const result = await onSend({ title, content, type });
        if (result?.error) { setError(result.error); setSending(false); }
        else { setTitle(''); setContent(''); setType('general'); setSending(false); }
    };

    return (
        <div className={`border-t p-4 space-y-3 ${isDark ? 'border-slate-800 bg-[#0f172a]' : 'border-slate-200 bg-slate-50'}`}>
            <p className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>New Alert Broadcast</p>
            {error && <p className="text-xs text-red-500 font-bold">{error}</p>}
            <input
                type="text" placeholder="Subject" value={title} onChange={e => setTitle(e.target.value)}
                className={`w-full text-sm font-bold rounded-xl px-4 py-2.5 border focus:outline-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-600 focus:border-blue-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'}`}
            />
            <textarea
                rows={3} placeholder="Compose payload..." value={content} onChange={e => setContent(e.target.value)}
                className={`w-full text-sm font-medium rounded-xl px-4 py-2.5 border focus:outline-none resize-none transition-colors ${isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-600 focus:border-blue-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'}`}
            />
            <div className="flex gap-3">
                <div className="relative flex-1">
                    <select
                        value={type} onChange={e => setType(e.target.value)}
                        className={`w-full font-bold appearance-none text-sm rounded-xl px-4 py-2.5 border focus:outline-none transition-colors pr-10 cursor-pointer ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-slate-300 text-slate-900 focus:border-blue-500'}`}
                    >
                        {Object.entries(TYPE_CONFIG).map(([key, val]) => (<option key={key} value={key}>{val.label}</option>))}
                    </select>
                    <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                </div>
                <button onClick={handleSend} disabled={sending} className="flex items-center justify-center px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-black disabled:opacity-60 transition-all active:scale-95 shadow-md shadow-blue-500/20">
                    <Send className="h-4 w-4 mr-2" />
                    {sending ? 'TX...' : 'Transmit'}
                </button>
            </div>
        </div>
    );
}

function NotifCard({ n, isDark, onMarkRead, onBookingAction }) {
    const cfg  = TYPE_CONFIG[n.type] || TYPE_CONFIG.general;
    const Icon = cfg.icon;
    
    let parsedContent = null;
    let textContent = n.content;
    try {
        const parsed = JSON.parse(n.content);
        if (parsed && typeof parsed === 'object' && parsed.text) {
            parsedContent = parsed;
            textContent = parsed.text;
        }
    } catch(e) {}
    
    return (
        <div
            onClick={() => !n.is_read && onMarkRead(n.notification_id)}
            className={`px-5 py-4 flex gap-4 transition-colors cursor-pointer border-b last:border-b-0 ${isDark ? 'border-slate-800' : 'border-slate-100'} ${!n.is_read ? isDark ? 'bg-blue-950/20 hover:bg-blue-950/40' : 'bg-blue-50/60 hover:bg-blue-50' : isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}`}
        >
            <div className={`mt-1 h-9 w-9 rounded-xl ${cfg.color} flex items-center justify-center shrink-0 shadow-sm`}>
                <Icon className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="flex-1 min-w-0 break-words">
                <div className="flex items-start justify-between gap-2 mb-1">
                    <p className={`text-sm font-black leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{n.title}</p>
                    <span className={`text-[10px] font-bold shrink-0 mt-0.5 uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{timeAgo(n.created_at)}</span>
                </div>
                
                {/* Standard Text Fallback if not an Embedded Action */}
                {!parsedContent?.action && (
                    <p className={`text-[13px] leading-relaxed font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{textContent}</p>
                )}

                {/* Embedded UI: Ticket Lifecycle Actions */}
                {parsedContent?.action?.startsWith('ticket_') && (
                    <div className={`mt-2.5 p-3.5 rounded-2xl border flex flex-col gap-2.5 transition-colors shadow-sm ${isDark ? 'bg-slate-900/60 border-slate-700/80' : 'bg-white border-slate-200'}`}>
                        <div className="flex items-center justify-between">
                            <span className={`text-[11px] font-black font-mono px-2 py-0.5 rounded flex items-center gap-1.5 ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-700'}`}>
                                TKT-{String(parsedContent.ticket_id).padStart(4, '0')}
                            </span>
                            <span className={`text-[9px] font-black tracking-widest uppercase flex items-center gap-1.5 px-2 py-1 rounded-md border ${parsedContent.ticket_type === 'private' ? 'text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/30 dark:border-amber-800/50' : 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/30 dark:border-emerald-800/50'}`}>
                                {parsedContent.ticket_type === 'private' ? <Lock className="w-2.5 h-2.5"/> : <Globe className="w-2.5 h-2.5"/>}
                                {parsedContent.ticket_type}
                            </span>
                        </div>
                        <p className={`text-[13px] font-medium leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {parsedContent.text}
                        </p>
                        
                        {/* Dynamic Footer based on sub-action */}
                        {parsedContent.action === 'ticket_assigned' && parsedContent.assignee_name && (
                            <div className="flex items-center gap-2 pt-1 border-t dark:border-slate-800 border-slate-100">
                                <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[9px] text-white font-black shadow-sm shrink-0">
                                    {parsedContent.assignee_name.charAt(0)}
                                </div>
                                <span className={`text-[10px] uppercase tracking-widest font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Technician: {parsedContent.assignee_name}</span>
                            </div>
                        )}
                        {parsedContent.action === 'ticket_resolved' && (
                            <div className="flex items-center gap-1.5 pt-1">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span className="text-[10px] uppercase tracking-widest font-black text-emerald-500">Operation Concluded</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Embedded UI for Booking Approvals */}
                {parsedContent?.action === 'booking_request' && (
                    <div className={`mt-3 p-3.5 rounded-2xl border transition-colors shadow-sm ${isDark ? 'bg-slate-900/60 border-slate-700/80' : 'bg-white border-slate-200'}`}>
                        <p className={`text-[13px] font-medium mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{textContent}</p>
                        <div className="flex gap-2">
                            <button onClick={(e) => { e.stopPropagation(); onBookingAction(parsedContent.booking_id, 'confirmed', n.notification_id); }} className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow-sm shadow-emerald-500/20 transition-all active:scale-95">Approve Request</button>
                            <button onClick={(e) => { e.stopPropagation(); onBookingAction(parsedContent.booking_id, 'cancelled', n.notification_id); }} className="flex-1 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-500 text-xs font-black rounded-xl transition-all active:scale-95">Decline</button>
                        </div>
                    </div>
                )}

                {/* Embedded UI for Asset Management */}
                {parsedContent?.action === 'asset_assigned' && (
                    <div className={`mt-3 p-3.5 rounded-2xl border flex items-center gap-3.5 transition-colors shadow-sm ${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'}`}>
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${isDark ? 'bg-indigo-500/20' : 'bg-white'}`}>
                            {(() => { const AssetIcon = getAssetIcon(parsedContent.asset_type); return <AssetIcon className={`h-5 w-5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />; })()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className={`text-[13px] font-black truncate ${isDark ? 'text-indigo-100' : 'text-indigo-900'}`}>{parsedContent.asset_name}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className={`text-[10px] uppercase tracking-widest font-black ${isDark ? 'text-indigo-400/80' : 'text-indigo-600/80'}`}>{parsedContent.asset_type}</span>
                                <span className="text-[9px] bg-indigo-500 shadow-sm text-white px-1.5 py-0.5 rounded flex items-center font-black tracking-widest"><CheckCheck className="w-3 h-3 mr-1"/> LOGGED</span>
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <span className={`text-[10px] font-black tracking-widest px-2 py-0.5 rounded-md uppercase border ${isDark ? cfg.dark + ' border-current/20' : cfg.light + ' border-current/20'}`}>{cfg.label}</span>
                    {n.sender_name && <span className={`text-[10px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>· SRC: {n.sender_name}</span>}
                    {!n.is_read && <span className="ml-auto h-2 w-2 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />}
                </div>
            </div>
        </div>
    );
}

function FilterBar({ filter, setFilter, unreadCount, isDark }) {
    return (
        <div className={`flex items-center gap-2 px-4 py-3 overflow-x-auto border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <style>{`.no-scrollbar::-webkit-scrollbar { display: none; }`}</style>
            <div className="flex items-center gap-2 no-scrollbar w-max min-w-full">
                {[
                    { key: 'all',    label: 'All Streams' },
                    { key: 'unread', label: `Pending${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
                    ...Object.entries(TYPE_CONFIG).map(([key, v]) => ({ key, label: v.label }))
                ].map(({ key, label }) => (
                    <button key={key} onClick={() => setFilter(key)}
                            className={`shrink-0 whitespace-nowrap text-xs font-black tracking-wide px-3.5 py-2 rounded-xl transition-all ${filter === key ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}

export default function NotificationCenter({ user, isDark, onClose, onUnreadCountChange, onExpand, fullPage = false }) {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading]             = useState(true);
    const [filter, setFilter]               = useState('all');
    const [showCompose, setShowCompose]     = useState(false);
    const containerRef  = useRef(null);
    const pollingRef    = useRef(null);
    const highWaterRef  = useRef(0);

    const canSend = SENDER_ROLES.includes(user?.roleCode);

    const headers = {
        'Content-Type': 'application/json',
        'x-user-id': String(user?.id || ''),
        'x-org-id':  String(user?.orgId || 1),
        'x-user-role': String(user?.roleCode || 'EMP')
    };

    const fetchAllNotifications = useCallback(async () => {
        try {
            const res  = await fetch(`${API}/api/notifications`, { headers });
            if (!res.ok) throw new Error();
            const data = await res.json();
            setNotifications(data);
            const ids = data.map(n => Number(n.notification_id)).filter(Boolean);
            highWaterRef.current = ids.length ? Math.max(...ids) : 0;
            onUnreadCountChange?.(data.filter(n => !n.is_read).length);
        } catch { /* silent */ }
        finally { setLoading(false); }
    }, []);

    const pollNewNotifications = useCallback(async () => {
        try {
            const res  = await fetch(`${API}/api/notifications`, { headers });
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;
            const newItems = data.filter(n => Number(n.notification_id) > highWaterRef.current);
            if (newItems.length === 0) return;
            const maxId = Math.max(...newItems.map(n => Number(n.notification_id)));
            highWaterRef.current = maxId;

            setNotifications(prev => {
                const existingIds = new Set(prev.map(n => n.notification_id));
                const toAdd = newItems.filter(n => !existingIds.has(n.notification_id));
                if (!toAdd.length) return prev;
                const updated = [...toAdd, ...prev];
                onUnreadCountChange?.(updated.filter(n => !n.is_read).length);
                return updated;
            });
        } catch {}
    }, []);

    useEffect(() => {
        fetchAllNotifications();
        pollingRef.current = setInterval(pollNewNotifications, 2500);
        return () => clearInterval(pollingRef.current);
    }, [fetchAllNotifications, pollNewNotifications]);

    useEffect(() => {
        if (fullPage) return;
        const handler = (e) => { if (containerRef.current && !containerRef.current.contains(e.target)) onClose?.(); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [fullPage, onClose]);

    const markRead = async (notificationId) => {
        setNotifications(prev => {
            const updated = prev.map(n => n.notification_id === notificationId ? { ...n, is_read: true } : n);
            onUnreadCountChange?.(updated.filter(n => !n.is_read).length);
            return updated;
        });
        try { await fetch(`${API}/api/notifications/read/${notificationId}`, { method: 'PATCH', headers }); } catch {}
    };

    const markAllRead = async () => {
        setNotifications(prev => {
            const updated = prev.map(n => ({ ...n, is_read: true }));
            onUnreadCountChange?.(0);
            return updated;
        });
        try { await fetch(`${API}/api/notifications/read-all`, { method: 'PATCH', headers }); } catch {}
    };

    const handleSend = async (form) => {
        try {
            const res = await fetch(`${API}/api/notifications/send`, { method: 'POST', headers, body: JSON.stringify(form) });
            if (!res.ok) { const err = await res.json(); return { error: err.error || 'Transmission failed.' }; }
            setShowCompose(false);
            await pollNewNotifications();
            return {};
        } catch { return { error: 'Network latency detected.' }; }
    };

    const handleBookingAction = async (bookingId, status, notifId) => {
        try {
            const res = await fetch(`${API}/api/bookings/${bookingId}/status`, { method: 'PATCH', headers, body: JSON.stringify({ status }) });
            if (res.ok) {
                setNotifications(prev => prev.map(n => {
                    try {
                        const parsed = JSON.parse(n.content);
                        if (parsed && parsed.booking_id === bookingId) {
                            return { ...n, content: JSON.stringify({ text: `Protocol successfully ${status === 'confirmed' ? 'Authorized' : 'Overridden'}.`, action: 'resolved' }) };
                        }
                    } catch(e) {}
                    return n;
                }));
                markRead(notifId);
            } else if (res.status === 409) {
                alert("Protocol overridden by another administrator.");
                markRead(notifId);
            }
        } catch(e) {}
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;
    const filtered    = filter === 'unread' ? notifications.filter(n => !n.is_read) : filter === 'all' ? notifications : notifications.filter(n => n.type === filter);

    if (fullPage) {
        return (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                <div className={`rounded-[2rem] border p-8 shadow-sm ${isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-4">
                            {/* Click on Bell to clear unread counts */}
                            <div onClick={markAllRead} className="h-12 w-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 cursor-pointer active:scale-95 transition-transform" title="Acknowledge all pending">
                                <Bell className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h2 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Telemetry & Alerts</h2>
                                <p className={`text-sm font-bold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {unreadCount > 0 ? `${unreadCount} unacknowledged streams` : 'All signals clear'}
                                    <span className="ml-3 text-[10px] text-emerald-500 font-black uppercase tracking-widest"><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>Active Link</span>
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            {unreadCount > 0 && (
                                <button onClick={markAllRead} className={`flex items-center gap-2 text-sm font-black px-5 py-2.5 rounded-xl transition-all ${isDark ? 'text-slate-300 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                                    <CheckCheck className="h-4 w-4" /> Acknowledge All
                                </button>
                            )}
                            {canSend && (
                                <button onClick={() => setShowCompose(p => !p)} className="flex items-center gap-2 text-sm font-black px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 transition-all active:scale-95">
                                    <Send className="h-4 w-4" /> {showCompose ? 'Abort' : 'Broadcast'}
                                </button>
                            )}
                        </div>
                    </div>
                    {showCompose && canSend && <div className="mt-8"><ComposePanel isDark={isDark} onSend={handleSend} /></div>}
                </div>

                <div className={`rounded-[2rem] border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-[#0f172a]' : 'border-slate-200 bg-white'}`}>
                    <FilterBar filter={filter} setFilter={setFilter} unreadCount={unreadCount} isDark={isDark} />
                    {loading ? (
                        <div className="py-24 flex flex-col items-center justify-center">
                            <div className="h-10 w-10 rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-4" />
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Establishing Link...</span>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="py-24 flex flex-col items-center px-4 text-center">
                            <div className={`p-6 rounded-full mb-4 ${isDark ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                                <Bell className={`h-12 w-12 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
                            </div>
                            <p className={`text-sm font-black ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Zero Active Streams</p>
                            <p className={`text-[11px] mt-1.5 font-bold uppercase tracking-widest ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Awaiting System Input.</p>
                        </div>
                    ) : (
                        <div>{filtered.map(n => <NotifCard key={n.notification_id} n={n} isDark={isDark} onMarkRead={markRead} onBookingAction={handleBookingAction} />)}</div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div ref={containerRef} className={`w-[calc(100vw-2rem)] sm:w-[420px] max-w-full rounded-3xl shadow-2xl border overflow-hidden flex flex-col ${isDark ? 'bg-[#0f172a] border-slate-700 shadow-black/80' : 'bg-white border-slate-200 shadow-slate-300/80'}`} style={{ maxHeight: '600px' }}>
            <div className={`flex items-center justify-between px-5 py-4 border-b shrink-0 ${isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-100 bg-slate-50/80'}`}>
                <div className="flex items-center gap-3">
                    {/* Click on Bell to clear unread counts */}
                    <div onClick={markAllRead} className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-md shadow-blue-500/20 cursor-pointer active:scale-95 transition-transform" title="Acknowledge all pending">
                        <Bell className={`h-4 w-4 text-white`} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className={`text-sm font-black tracking-tight leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>System Alerts</span>
                            {unreadCount > 0 && <span className="px-1.5 py-0.5 bg-blue-600 text-white text-[9px] font-black rounded-md leading-none">{unreadCount} PENDING</span>}
                        </div>
                        <span className="text-[9px] text-emerald-500 font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_5px_rgba(16,185,129,0.8)]" /> Live Link
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {unreadCount > 0 && <button onClick={markAllRead} title="Acknowledge all" className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}><CheckCheck className="h-4.5 w-4.5" /></button>}
                    {canSend && <button onClick={() => setShowCompose(p => !p)} title="Broadcast" className={`p-1.5 rounded-lg transition-colors ${showCompose ? 'bg-blue-600 text-white' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}><Send className="h-4.5 w-4.5" /></button>}
                    <button onClick={() => {onClose?.(); onExpand?.();}} title="Expand Matrix" className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}><Maximize2 className="h-4.5 w-4.5" /></button>
                    <button onClick={onClose} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}><X className="h-5 w-5" /></button>
                </div>
            </div>

            <FilterBar filter={filter} setFilter={setFilter} unreadCount={unreadCount} isDark={isDark} />

            <div className="flex-1 overflow-y-auto scrollbar-thin">
                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center">
                        <div className="h-8 w-8 rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-3" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-20 flex flex-col items-center px-4 text-center">
                        <Bell className={`h-12 w-12 mb-4 opacity-20 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                        <p className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Zero Streams</p>
                    </div>
                ) : (
                    filtered.map(n => <NotifCard key={n.notification_id} n={n} isDark={isDark} onMarkRead={markRead} onBookingAction={handleBookingAction} />)
                )}
            </div>
            {showCompose && canSend && <ComposePanel isDark={isDark} onSend={handleSend} />}
        </div>
    );
}