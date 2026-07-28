import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
    Bell, X, CheckCheck, Send, ChevronDown, AlertCircle, Info, Wrench, Users, Megaphone, Maximize2,
    Laptop, Smartphone, Monitor, Server, Keyboard, Mouse, Printer, Camera, Car, CreditCard, Bus, Key, Home, Watch, Box, Cpu
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const SENDER_ROLES = ['PA', 'SA', 'CEO', 'BM', 'DM', 'MM', 'HR', 'IT', 'MS'];

const TYPE_CONFIG = {
    general:      { label: 'General',      icon: Info,        color: 'bg-blue-500',   light: 'bg-blue-50 text-blue-700',     dark: 'bg-blue-900/30 text-blue-300' },
    hr:           { label: 'HR',           icon: Users,       color: 'bg-purple-500', light: 'bg-purple-50 text-purple-700', dark: 'bg-purple-900/30 text-purple-300' },
    it:           { label: 'IT',           icon: AlertCircle, color: 'bg-red-500',    light: 'bg-red-50 text-red-700',       dark: 'bg-red-900/30 text-red-300' },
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

// ── Sub-components defined OUTSIDE to avoid remount on re-render ──────────────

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
        <div className={`border-t p-4 space-y-3 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>New Notification</p>
            {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
            <input
                type="text" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)}
                className={`w-full text-sm rounded-lg px-3 py-2 border focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'}`}
            />
            <textarea
                rows={3} placeholder="Write your message..." value={content} onChange={e => setContent(e.target.value)}
                className={`w-full text-sm rounded-lg px-3 py-2 border focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'}`}
            />
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <select
                        value={type} onChange={e => setType(e.target.value)}
                        className={`w-full appearance-none text-sm rounded-lg px-3 py-2 border focus:outline-none focus:ring-2 focus:ring-blue-500 pr-8 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                    >
                        {Object.entries(TYPE_CONFIG).map(([key, val]) => (<option key={key} value={key}>{val.label}</option>))}
                    </select>
                    <ChevronDown className={`absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                </div>
                <button onClick={handleSend} disabled={sending} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60 transition-colors">
                    <Send className="h-4 w-4" />
                    {sending ? 'Sending...' : 'Send'}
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
            className={`px-4 py-3.5 flex gap-3 transition-colors cursor-pointer border-b last:border-b-0 ${isDark ? 'border-slate-800' : 'border-slate-100'} ${!n.is_read ? isDark ? 'bg-blue-950/20 hover:bg-blue-950/30' : 'bg-blue-50/60 hover:bg-blue-50' : isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}`}
        >
            <div className={`mt-0.5 h-8 w-8 rounded-full ${cfg.color} flex items-center justify-center shrink-0 shadow-sm`}>
                <Icon className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold leading-tight truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{n.title}</p>
                    <span className={`text-[11px] shrink-0 mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{timeAgo(n.created_at)}</span>
                </div>
                <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{textContent}</p>
                
                {/* Embedded UI for Booking Approvals */}
                {parsedContent?.action === 'booking_request' && (
                    <div className="mt-2.5 flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); onBookingAction(parsedContent.booking_id, 'confirmed', n.notification_id); }} className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded-lg shadow-sm transition-all active:scale-95">Approve Access</button>
                        <button onClick={(e) => { e.stopPropagation(); onBookingAction(parsedContent.booking_id, 'cancelled', n.notification_id); }} className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-500 text-[10px] font-bold rounded-lg transition-all active:scale-95">Decline</button>
                    </div>
                )}

                {/* Embedded UI for Employee Asset Assignment */}
                {parsedContent?.action === 'asset_assigned' && (
                    <div className={`mt-3 p-3 rounded-xl border flex items-center gap-3 transition-colors ${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'}`}>
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${isDark ? 'bg-indigo-500/20' : 'bg-indigo-200/50'}`}>
                            {(() => {
                                const AssetIcon = getAssetIcon(parsedContent.asset_type);
                                return <AssetIcon className={`h-5 w-5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />;
                            })()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className={`text-xs font-bold truncate ${isDark ? 'text-indigo-100' : 'text-indigo-900'}`}>
                                {parsedContent.asset_name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className={`text-[9px] uppercase tracking-wider font-bold ${isDark ? 'text-indigo-400/80' : 'text-indigo-600/80'}`}>
                                    {parsedContent.asset_type}
                                </span>
                                <span className="text-[8px] bg-indigo-500 shadow-sm text-white px-1.5 py-0.5 rounded-full font-bold tracking-widest">ALLOCATED</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Embedded UI for Admin Asset Alert */}
                {parsedContent?.action === 'admin_asset_alert' && (
                    <div className={`mt-2.5 p-3 rounded-xl border flex items-start gap-2.5 ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-slate-100 border-slate-200/80'}`}>
                        <Info className={`h-4 w-4 shrink-0 mt-0.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                        <div className="flex-1 min-w-0">
                            <p className={`text-[11px] font-medium leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                <span className="font-bold">{parsedContent.asset_name}</span> ({parsedContent.asset_type}) was officially logged out to Employee <span className={`font-mono font-bold px-1 py-0.5 rounded ${isDark ? 'bg-slate-900' : 'bg-white'}`}>#{parsedContent.emp_id}</span>
                            </p>
                        </div>
                    </div>
                )}
                
                <div className="flex items-center gap-2 mt-2">
                    <span className={`text-[9px] font-black tracking-widest px-1.5 py-0.5 rounded-md uppercase ${isDark ? cfg.dark : cfg.light}`}>{cfg.label}</span>
                    {n.sender_name && <span className={`text-[10px] font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>· {n.sender_name}</span>}
                    {!n.is_read && <span className="ml-auto h-2 w-2 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />}
                </div>
            </div>
        </div>
    );
}

function FilterBar({ filter, setFilter, unreadCount, isDark }) {
    return (
        <div className={`flex items-center gap-1 px-3 py-2 overflow-x-auto border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            {[
                { key: 'all',    label: 'All' },
                { key: 'unread', label: `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
                ...Object.entries(TYPE_CONFIG).map(([key, v]) => ({ key, label: v.label }))
            ].map(({ key, label }) => (
                <button key={key} onClick={() => setFilter(key)}
                        className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${filter === key ? 'bg-blue-600 text-white shadow-sm' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
                    {label}
                </button>
            ))}
        </div>
    );
}

function EmptyState({ filter, isDark }) {
    return (
        <div className="py-16 flex flex-col items-center">
            <Bell className={`h-12 w-12 mb-4 ${isDark ? 'text-slate-700' : 'text-slate-300'}`} />
            <p className={`text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
            </p>
            <p className={`text-xs mt-1 font-medium ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                {filter === 'unread' ? 'No unread notifications.' : 'Notifications from HR, IT & others will appear here.'}
            </p>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────────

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

    // ── INITIAL LOAD ─────────────────────────────────────────────────────────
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

    // ── POLL ─────────────────────────────────────────────────────────────────
    const pollNewNotifications = useCallback(async () => {
        try {
            const res  = await fetch(`${API}/api/notifications`, { headers });
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;

            const newItems = data.filter(
                n => Number(n.notification_id) > highWaterRef.current
            );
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
        } catch { /* silent */ }
    }, []);

    useEffect(() => {
        fetchAllNotifications();
        pollingRef.current = setInterval(pollNewNotifications, 2500);
        return () => clearInterval(pollingRef.current);
    }, [fetchAllNotifications, pollNewNotifications]);

    // Click-outside to close dropdown
    useEffect(() => {
        if (fullPage) return;
        const handler = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) onClose?.();
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [fullPage, onClose]);

    const markRead = async (notificationId) => {
        setNotifications(prev => {
            const updated = prev.map(n => n.notification_id === notificationId ? { ...n, is_read: true } : n);
            onUnreadCountChange?.(updated.filter(n => !n.is_read).length);
            return updated;
        });
        try {
            await fetch(`${API}/api/notifications/read/${notificationId}`, { method: 'PATCH', headers });
        } catch {}
    };

    const markAllRead = async () => {
        setNotifications(prev => {
            const updated = prev.map(n => ({ ...n, is_read: true }));
            onUnreadCountChange?.(0);
            return updated;
        });
        try {
            await fetch(`${API}/api/notifications/read-all`, { method: 'PATCH', headers });
        } catch {}
    };

    const handleSend = async (form) => {
        try {
            const res = await fetch(`${API}/api/notifications/send`, {
                method: 'POST', headers,
                body: JSON.stringify(form),
            });
            if (!res.ok) {
                const err = await res.json();
                return { error: err.error || 'Failed to send.' };
            }
            setShowCompose(false);
            await pollNewNotifications();
            return {};
        } catch {
            return { error: 'Network error. Please try again.' };
        }
    };

    const handleBookingAction = async (bookingId, status, notifId) => {
        try {
            const res = await fetch(`${API}/api/bookings/${bookingId}/status`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ status })
            });
            
            if (res.ok) {
                setNotifications(prev => prev.map(n => {
                    try {
                        const parsed = JSON.parse(n.content);
                        if (parsed && parsed.booking_id === bookingId) {
                            return { ...n, content: JSON.stringify({ text: `Request successfully ${status === 'confirmed' ? 'Approved' : 'Declined'}.`, action: 'resolved' }) };
                        }
                    } catch(e) {}
                    return n;
                }));
                markRead(notifId);
            } else if (res.status === 409) {
                setNotifications(prev => prev.map(n => {
                    try {
                        const parsed = JSON.parse(n.content);
                        if (parsed && parsed.booking_id === bookingId) {
                            return { ...n, content: JSON.stringify({ text: `This request was already processed by another admin.`, action: 'resolved' }) };
                        }
                    } catch(e) {}
                    return n;
                }));
                markRead(notifId);
                alert("This request has already been processed by another administrator.");
            } else {
                const data = await res.json().catch(()=>{});
                alert(data.error || "Failed to process booking action");
            }
        } catch(e) {
            alert(e.message);
        }
    };

    const handleExpand = () => {
        onClose?.();
        onExpand?.();
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;
    const filtered    = filter === 'unread'
        ? notifications.filter(n => !n.is_read)
        : filter === 'all'
            ? notifications
            : notifications.filter(n => n.type === filter);

    if (fullPage) {
        return (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                <div className={`rounded-3xl border p-6 ${isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                                <Bell className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <h2 className={`text-xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Notification Centre</h2>
                                <p className={`text-sm font-medium mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                                    <span className="ml-2 text-xs text-green-500 font-bold uppercase tracking-widest"><span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse"></span>Live</span>
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {unreadCount > 0 && (
                                <button onClick={markAllRead} className={`flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-xl transition-colors ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>
                                    <CheckCheck className="h-4 w-4" /> Mark all read
                                </button>
                            )}
                            {canSend && (
                                <button onClick={() => setShowCompose(p => !p)} className="flex items-center gap-1.5 text-sm font-bold px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 transition-all active:scale-95">
                                    <Send className="h-4 w-4" />
                                    {showCompose ? 'Cancel' : 'Send Alert'}
                                </button>
                            )}
                        </div>
                    </div>
                    {showCompose && canSend && <div className="mt-6"><ComposePanel isDark={isDark} onSend={handleSend} /></div>}
                </div>

                <div className={`rounded-3xl border overflow-hidden shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white'}`}>
                    <FilterBar filter={filter} setFilter={setFilter} unreadCount={unreadCount} isDark={isDark} />
                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center">
                            <div className="h-8 w-8 rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-3" />
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Polling...</span>
                        </div>
                    ) : filtered.length === 0 ? (
                        <EmptyState filter={filter} isDark={isDark} />
                    ) : (
                        <div>{filtered.map(n => <NotifCard key={n.notification_id} n={n} isDark={isDark} onMarkRead={markRead} onBookingAction={handleBookingAction} />)}</div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div ref={containerRef}
             className={`w-96 rounded-3xl shadow-2xl border overflow-hidden flex flex-col ${isDark ? 'bg-slate-900 border-slate-800 shadow-black/80' : 'bg-white border-slate-200 shadow-slate-300/60'}`}
             style={{ maxHeight: '560px' }}
        >
            <div className={`flex items-center justify-between px-5 py-4 border-b shrink-0 ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50'}`}>
                <div className="flex items-center gap-2">
                    <Bell className={`h-4 w-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                    <span className={`text-sm font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Notifications</span>
                    {unreadCount > 0 && (
                        <span className="h-5 min-w-5 px-1.5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{unreadCount}</span>
                    )}
                    <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1 ml-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse inline-block" /> Live
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                        <button onClick={markAllRead} title="Mark all as read"
                                className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}>
                            <CheckCheck className="h-4 w-4" />
                        </button>
                    )}
                    {canSend && (
                        <button onClick={() => setShowCompose(p => !p)} title="Send notification"
                                className={`p-1.5 rounded-lg transition-colors ${showCompose ? 'bg-blue-600 text-white' : isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}>
                            <Send className="h-4 w-4" />
                        </button>
                    )}
                    <button onClick={handleExpand} title="Open full view"
                            className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}>
                        <Maximize2 className="h-4 w-4" />
                    </button>
                    <button onClick={onClose}
                            className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}>
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <FilterBar filter={filter} setFilter={setFilter} unreadCount={unreadCount} isDark={isDark} />

            <div className="flex-1 overflow-y-auto scrollbar-thin">
                {loading ? (
                    <div className="py-16 flex flex-col items-center justify-center">
                        <div className="h-6 w-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-2" />
                    </div>
                ) : filtered.length === 0 ? (
                    <EmptyState filter={filter} isDark={isDark} />
                ) : (
                    filtered.map(n => <NotifCard key={n.notification_id} n={n} isDark={isDark} onMarkRead={markRead} onBookingAction={handleBookingAction} />)
                )}
            </div>

            {showCompose && canSend && <ComposePanel isDark={isDark} onSend={handleSend} />}
        </div>
    );
}