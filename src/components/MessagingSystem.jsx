
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronRight, Bold, Smile, AtSign, Send, User, AlertCircle, RefreshCw } from 'lucide-react';

export default function MessagingSystem({ user, onBack, isDark, onUnreadCountChange }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(() => {
        const t = window.messagingTargetUser;
        if (t) {
            // Safely synthesize a 'name' right away to prevent render crashes
            if (!t.name) t.name = `${t.first_name || ''} ${t.last_name || ''}`.trim() || 'User';
            return t;
        }
        return null;
    });
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [isSending, setIsSending] = useState(false);
    const [isMobileChatOpen, setIsMobileChatOpen] = useState(() => !!window.messagingTargetUser);

    const editorRef = useRef(null);
    const chatEndRef = useRef(null);
    const activeChatUserRef = useRef(null);
    const pollingRef = useRef(null);
    const highWaterRef = useRef(0); // highest message_id we've seen from server
    const loadingChatRef = useRef(false); // true while switching chats

    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const getAvatarColor = (name) => {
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

    const currentUserId = user?.id || user?.employeeId || user?.employee_id || user?.userId;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

    useEffect(() => {
        activeChatUserRef.current = activeChatUser;
    }, [activeChatUser]);

    // Bump member to top of sidebar
    const bumpToTop = useCallback((memberId) => {
        setOrgMembers(prev => {
            const idx = prev.findIndex(m => String(m.id) === String(memberId));
            if (idx <= 0) return prev;
            const copy = [...prev];
            const [member] = copy.splice(idx, 1);
            return [member, ...copy];
        });
    }, []);

    // ── 1. FETCH MEMBERS ──────────────────────────────────────────────────────
    const fetchMembers = useCallback(async () => {
        setIsLoading(true);
        setDirectoryError(null);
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

                    // Reorder members to bring target to top
                    const targetIdx = members.findIndex(m => String(m.id) === targetId);
                    if (targetIdx > 0) {
                        members.splice(targetIdx, 1);
                        members.unshift(target);
                    } else if (targetIdx === -1) {
                        members.unshift(target);
                    }

                    setOrgMembers(members);
                    setActiveChatUser(target);
                    window.messagingTargetUser = null; // Clear safely after setting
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

    // Clear global routing state on unmount
    useEffect(() => {
        return () => {
            window.messagingTargetUser = null;
        };
    }, []);

    // ── 2. LOAD CHAT HISTORY when active user changes ─────────────────────────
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
                    // Set high-water mark so polling only fetches NEW messages
                    const ids = msgs.map(m => Number(m.message_id)).filter(Boolean);
                    highWaterRef.current = ids.length ? Math.max(...ids) : 0;
                    // Clear badge + mark read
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

    // ── 3. POLLING ────────────────────────────────────────────────────────────
    // Runs every 2.5s — only appends messages NEWER than highWaterRef
    const poll = useCallback(async () => {
        if (loadingChatRef.current) return; // skip while switching chats
        const chatUser = activeChatUserRef.current;
        if (!chatUser) return;
        try {
            const res = await fetch(
                `${apiUrl}/api/messages?chatWith=${chatUser.id}`,
                { headers: { 'x-user-id': String(currentUserId || 6) } }
            );
            if (!res.ok) return;
            const data = await res.json();
            if (!Array.isArray(data)) return;

            // Only real numeric IDs above our watermark
            const newMsgs = data.filter(
                m => Number(m.message_id) > highWaterRef.current
            );
            if (newMsgs.length === 0) return;

            const maxId = Math.max(...newMsgs.map(m => Number(m.message_id)));
            highWaterRef.current = maxId;

            setChatHistory(prev => {
                // Remove optimistic duplicates (string IDs), then append real ones
                const real = prev.filter(m => typeof m.message_id === 'number');
                const existingIds = new Set(real.map(m => m.message_id));
                const toAdd = newMsgs.filter(m => !existingIds.has(m.message_id));
                return toAdd.length ? [...real, ...toAdd] : prev;
            });

            // Bump sender if it's an incoming message
            const last = newMsgs[newMsgs.length - 1];
            if (String(last.sender_id) !== String(currentUserId)) {
                bumpToTop(last.sender_id);
            }
        } catch { /* silent */ }
    }, [currentUserId, apiUrl, bumpToTop]);

    // Fetch unread counts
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

    // Start polling once members are loaded
    useEffect(() => {
        if (orgMembers.length === 0) return;
        fetchUnread();
        pollingRef.current = setInterval(() => {
            poll();
            fetchUnread();
        }, 2500);
        return () => clearInterval(pollingRef.current);
    }, [orgMembers.length, poll, fetchUnread]);

    // Scroll to bottom
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    // ── 4. SEND MESSAGE ───────────────────────────────────────────────────────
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
                    // Update highwater so polling doesn't re-add this message
                    highWaterRef.current = Math.max(highWaterRef.current, Number(sent.message_id));
                    // Replace optimistic with real message
                    setChatHistory(prev =>
                        prev.map(m => m.message_id === optimisticId
                            ? { ...sent, message_id: Number(sent.message_id) }
                            : m
                        )
                    );
                }
            } else {
                // Remove optimistic on failure
                setChatHistory(prev => prev.filter(m => m.message_id !== optimisticId));
                console.error('Send failed:', res.status);
            }
        } catch (err) {
            setChatHistory(prev => prev.filter(m => m.message_id !== optimisticId));
            console.error('Send error:', err);
        } finally {
            setIsSending(false);
        }
    };

    // ── 5. EDITOR HELPERS ─────────────────────────────────────────────────────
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

    // ── RENDER ────────────────────────────────────────────────────────────────
    return (
        <div className="space-y-3 md:space-y-6">
            <div>
                <button onClick={onBack} className={`md:hidden text-sm flex items-center mb-2 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                    <ChevronRight className="h-4 w-4 mr-1 rotate-180" /> Back to Modules
                </button>
                <h2 className={`text-xl md:text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Messaging System</h2>
            </div>

            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border ${isDark ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                    <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{directoryError}</div>
                    <button onClick={fetchMembers} className="flex items-center gap-1 font-medium hover:underline shrink-0">
                        <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </button>
                </div>
            )}

            {/*
              Responsive shell:
              - Mobile: full-bleed, viewport-height card, no border/rounding (feels like a native app screen)
              - Desktop (md+): fixed 650px height, bordered card like before
            */}
            <div className={`rounded-none md:rounded-xl border-0 md:border h-[calc(100dvh-150px)] md:h-[650px] flex overflow-hidden shadow-none md:shadow-sm -mx-4 md:mx-0 ${isDark ? 'bg-slate-900 md:border-slate-800' : 'bg-white md:border-slate-200'}`}>

                {/* ── SIDEBAR (contact list) ── */}
                <div className={`${isMobileChatOpen ? 'hidden md:flex' : 'flex'} w-full md:w-1/3 lg:w-1/4 border-r flex-col ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold shrink-0 ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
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
                            const mName = member.name || `${member.first_name || ''} ${member.last_name || ''}`.trim() || 'User';
                            const avatarColor = getAvatarColor(mName);
                            return (
                                <div key={member.id} onClick={() => { setActiveChatUser(member); setIsMobileChatOpen(true); }}
                                     className={`p-3 rounded-xl cursor-pointer flex items-center justify-between transition-all ${
                                         isActive
                                             ? 'bg-blue-600 text-white shadow-md'
                                             : isDark ? 'text-slate-300 hover:bg-slate-800/60' : 'text-slate-700 hover:bg-slate-100'
                                     }`}>
                                    <div className="flex items-center min-w-0 gap-3">
                                        <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 font-bold ${isActive ? 'bg-white/20 text-white' : avatarColor.bg + ' ' + avatarColor.text}`}>
                                            {mName.charAt(0)}
                                        </div>
                                        <div className="truncate flex flex-col text-left">
                                            <span className={`text-sm truncate ${badge > 0 && !isActive ? 'font-black' : 'font-medium'}`}>
                                                {mName}
                                            </span>
                                            <span className={`text-[10px] sm:text-xs truncate ${isActive ? 'text-blue-200' : 'text-slate-400'}`}>
                                                {member.department ? `${member.role} • ${member.department}` : (member.role || 'Employee')}
                                            </span>
                                        </div>
                                    </div>
                                    {badge > 0 && !isActive && (
                                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center shrink-0">
                                            {badge > 9 ? '9+' : badge}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ── CHAT AREA ── */}
                <div className={`${!isMobileChatOpen ? 'hidden md:flex' : 'flex'} flex-1 flex-col relative min-w-0`}>
                    {/* Header */}
                    <div className={`p-3 md:p-4 border-b font-bold flex items-center justify-between shrink-0 ${isDark ? 'border-slate-800 text-white bg-slate-900' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        <div className="flex items-center min-w-0">
                            {(() => {
                                const chatName = activeChatUser?.name || 'User';
                                const headerColor = activeChatUser ? getAvatarColor(chatName) : { bg: isDark ? 'bg-slate-800' : 'bg-slate-200', text: isDark ? 'text-slate-400' : 'text-slate-500' };
                                return (
                                    <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 font-bold shrink-0 ${headerColor.bg} ${headerColor.text}`}>
                                        {activeChatUser ? chatName.charAt(0) : <User className="h-4 w-4" />}
                                    </div>
                                );
                            })()}
                            <span className="truncate">{activeChatUser ? (activeChatUser.name || 'User') : 'Select a conversation'}</span>
                        </div>
                        {activeChatUser && (
                            <span className="flex items-center gap-1.5 text-xs font-normal text-green-500 shrink-0 ml-2">
                                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" /> <span className="hidden sm:inline">Live</span>
                            </span>
                        )}
                    </div>

                    {/* Messages */}
                    <div className={`flex-1 p-3 md:p-5 space-y-4 overflow-y-auto ${isDark ? 'bg-slate-950/30' : 'bg-slate-50/50'}`}>
                        {!activeChatUser && !isLoading && (
                            <div className="h-full flex items-center justify-center text-slate-400 text-center px-4">
                                Select a conversation to start messaging.
                            </div>
                        )}
                        {activeChatUser && chatHistory.length === 0 && (
                            <div className="text-center text-sm text-slate-400 mt-10">No messages yet. Say hi! 👋</div>
                        )}
                        {chatHistory.map((msg, idx) => {
                            const isMe = String(msg.sender_id) === String(currentUserId);
                            return (
                                <div key={String(msg.message_id) || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`px-4 py-2.5 rounded-2xl max-w-[85%] sm:max-w-[75%] shadow-sm text-sm break-words ${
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
                        <div className={`absolute bottom-[110px] left-3 md:left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                            {orgMembers.map(m => (
                                <button key={m.id} type="button" onClick={() => handleSelectMention(m.name)}
                                        className={`w-full text-left px-4 py-2 text-sm font-medium ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
                                    {m.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Emoji Picker */}
                    {showEmojiPicker && (
                        <div className={`absolute bottom-[110px] left-3 md:left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                            {quickEmojis.map(e => (
                                <button key={e} type="button"
                                        onClick={() => { editorRef.current?.focus(); document.execCommand('insertText', false, e); setShowEmojiPicker(false); }}
                                        className="text-xl p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
                                    {e}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Input */}
                    {activeChatUser && (
                        <div className={`p-3 md:p-4 shrink-0 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-white border-t border-slate-200'}`}>
                            <div className={`border rounded-2xl p-3 flex flex-col justify-between min-h-[100px] shadow-sm ${isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-slate-50 border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 text-slate-900'}`}>
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    onInput={handleInput}
                                    placeholder={`Message ${(activeChatUser.name || 'User').split(' ')[0]}...`}
                                    className={`w-full bg-transparent focus:outline-none text-sm min-h-[40px] pb-2 overflow-y-auto max-h-[80px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words ${isDark ? 'text-white' : 'text-slate-900'}`}
                                    style={{ whiteSpace: 'pre-wrap' }}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                                />
                                <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <button type="button"
                                                onMouseDown={e => { e.preventDefault(); document.execCommand('bold', false, null); editorRef.current?.focus(); }}
                                                className={`p-1.5 rounded transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <Bold className="h-4 w-4" />
                                        </button>
                                        <button type="button"
                                                onClick={() => setShowEmojiPicker(p => !p)}
                                                className={`p-1.5 rounded transition-colors ${showEmojiPicker ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <Smile className="h-4 w-4" />
                                        </button>
                                        <button type="button"
                                                onMouseDown={e => { e.preventDefault(); editorRef.current?.focus(); document.execCommand('insertText', false, '@'); setShowMentionDropdown(true); }}
                                                className={`p-1.5 rounded transition-colors ${showMentionDropdown ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}>
                                            <AtSign className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <button type="button" onClick={handleSend} disabled={isSending}
                                            className={`text-white p-2.5 rounded-full shadow-md transition-transform active:scale-95 ${isSending ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>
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
}
