import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, Bold, Smile, AtSign, Send, User, AlertCircle, RefreshCw, MessageSquare } from 'lucide-react';
import { io } from 'socket.io-client';

export default function MessagingSystem({ user, onBack, isDark }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);

    // PERSISTENT DATA HOOK STATES
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});

    const socketRef = useRef(null);
    const editorRef = useRef(null);
    const chatEndRef = useRef(null);

    // CRITICAL: Mutating references to destroy React Stale Closure bugs permanently
    const activeChatUserRef = useRef(activeChatUser);
    useEffect(() => {
        activeChatUserRef.current = activeChatUser;
    }, [activeChatUser]);

    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const currentUserId = user?.employeeId || user?.employee_id || user?.id || user?.userId || 6;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;

    const apiUrl = 'https://smart-bms-api.onrender.com';

    // WHATSAPP FEATURE: Re-orders elements completely to peak indexing instantly
    const bumpUserToTop = (memberId, timestamp = new Date().toISOString()) => {
        setOrgMembers(prevMembers => {
            const copy = [...prevMembers];
            const index = copy.findIndex(m => String(m.id) === String(memberId));
            if (index !== -1) {
                const updatedUser = { ...copy[index], lastMessageAt: timestamp };
                copy.splice(index, 1);
                return [updatedUser, ...copy]; // Push directly to index zero
            }
            return prevMembers;
        });
    };

    // 1. INGEST SYSTEM ROSTERS & UNREAD LOGS
    const fetchMembers = async () => {
        setIsLoading(true);
        setDirectoryError(null);
        try {
            const response = await fetch(`${apiUrl}/api/messages/members`, {
                headers: { 'x-user-id': String(currentUserId), 'x-org-id': String(currentOrgId) }
            });
            if (response.ok) {
                const data = await response.json();
                const initialized = (Array.isArray(data) ? data : []).map(m => ({
                    ...m,
                    lastMessageAt: m.lastMessageAt || '1970-01-01T00:00:00.000Z'
                }));
                setOrgMembers(initialized);
                
                // Only default select on large screens, keep list view on mobile
                if (initialized.length > 0 && !activeChatUserRef.current && window.innerWidth >= 768) {
                    setActiveChatUser(initialized[0]);
                }
            } else {
                setDirectoryError('Failed to fetch platform roster directory maps.');
            }
        } catch (error) {
            setDirectoryError('Could not sync data nodes from server connection ports.');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchUnreadCounts = async () => {
        try {
            const response = await fetch(`${apiUrl}/api/messages/unread`, {
                headers: { 'x-user-id': String(currentUserId) }
            });
            if (response.ok) {
                const data = await response.json();
                const countsMap = {};
                data.forEach(item => { countsMap[item.sender_id] = parseInt(item.count); });
                setUnreadCounts(countsMap);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // 2. CENTRAL REAL-TIME NETWORK LISTENER MANAGEMENT HOOK
    useEffect(() => {
        fetchMembers();
        fetchUnreadCounts();

        socketRef.current = io(apiUrl, { transports: ['websocket', 'polling'] });
        socketRef.current.emit('register_user', currentUserId);

        socketRef.current.on('receive_message', (incomingMessage) => {
            const senderId = incomingMessage.sender_id;
            const nowTime = incomingMessage.timestamp || new Date().toISOString();

            // WHATSAPP MOVEMENT RULE: Instantly push the active sender to the top of the chat list
            bumpUserToTop(senderId, nowTime);

            // Use the mutable ref to read the true active user context safely
            const currentSelected = activeChatUserRef.current;

            if (currentSelected && String(senderId) === String(currentSelected.id)) {
                setChatHistory(prev => [...prev, incomingMessage]);
                fetch(`${apiUrl}/api/messages/read`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', 'x-user-id': String(currentUserId) },
                    body: JSON.stringify({ senderId: currentSelected.id })
                }).catch(e => console.error(e));
            } else {
                // Safely update unread count maps and trigger highlighting
                setUnreadCounts(prev => ({
                    ...prev,
                    [senderId]: (prev[senderId] || 0) + 1
                }));
            }
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, [currentUserId]);

    // 3. RETRIEVE HISTORIC LOGS ON SELECT VIEW ALTERATIONS
    useEffect(() => {
        if (!activeChatUser) return;

        const fetchHistory = async () => {
            try {
                const response = await fetch(`${apiUrl}/api/messages?chatWith=${activeChatUser.id}`, {
                    headers: { 'x-user-id': String(currentUserId) }
                });
                if (response.ok) {
                    const data = await response.json();
                    setChatHistory(Array.isArray(data) ? data : []);
                    
                    // Clear unread counts for this user now that we opened the chat
                    setUnreadCounts(prev => ({ ...prev, [activeChatUser.id]: 0 }));
                    
                    await fetch(`${apiUrl}/api/messages/read`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', 'x-user-id': String(currentUserId) },
                        body: JSON.stringify({ senderId: activeChatUser.id })
                    });
                }
            } catch (error) {
                console.error(error);
            }
        };
        fetchHistory();
    }, [activeChatUser, currentUserId]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // Sort users globally by activity timestamps
    const sortedMembersList = [...orgMembers].sort((a, b) => {
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    const handleSend = async () => {
        if (!editorRef.current || !activeChatUser) return;
        const messageHtml = editorRef.current.innerHTML;
        const rightNow = new Date().toISOString();

        if (editorRef.current.textContent?.trim() !== "") {
            // WHATSAPP RULE: Sending a message bubbles that user to index zero instantly
            bumpUserToTop(activeChatUser.id, rightNow);

            const payload = { senderId: currentUserId, recipientId: activeChatUser.id, content: messageHtml };
            const optimistic = { message_id: Date.now(), sender_id: currentUserId, receiver_id: activeChatUser.id, content: messageHtml, timestamp: rightNow };
            
            setChatHistory(prev => [...prev, optimistic]);
            editorRef.current.innerHTML = '';

            try {
                await fetch(`${apiUrl}/api/messages/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleInput = () => {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        const txt = range.startContainer.textContent || '';
        const pos = range.startOffset;
        const lastAt = txt.lastIndexOf('@', pos - 1);
        setShowMentionDropdown(lastAt !== -1 && !txt.substring(lastAt, pos).includes(' '));
    };

    const handleSelectMention = (name) => {
        editorRef.current?.focus();
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        const node = range.startContainer;
        const pos = range.startOffset;
        const txt = node.textContent || '';
        const lastAt = txt.lastIndexOf('@', pos - 1);
        if (lastAt !== -1) {
            range.setStart(node, lastAt);
            range.setEnd(node, pos);
            range.deleteContents();
            const span = document.createElement('span');
            span.className = "text-blue-600 font-semibold dark:text-blue-400";
            span.contentEditable = 'false';
            span.textContent = `@${name} `;
            range.insertNode(span);
            range.setStartAfter(span);
            range.setEndAfter(span);
            selection.removeAllRanges();
            selection.addRange(range);
        }
        setShowMentionDropdown(false);
    };

    return (
        <div className="space-y-4 md:space-y-6 h-full flex flex-col">
            <div className="shrink-0">
                <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                    <ChevronRight className="h-4 w-4 mr-1 rotate-180" /> Back to Modules
                </button>
                <h2 className={`text-xl md:text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Messaging System</h2>
            </div>

            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border shrink-0 ${isDark ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                    <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{directoryError}</div>
                    <button onClick={fetchMembers} className="flex items-center gap-1 font-medium hover:underline shrink-0"><RefreshCw className="h-3.5 w-3.5" /> Retry</button>
                </div>
            )}

            {/* RESPONSIVE CONTAINER: Adapts height and layout seamlessly */}
            <div className={`rounded-xl border flex flex-1 min-h-[500px] h-[calc(100vh-180px)] overflow-hidden shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                
                {/* Conversations Sidebar (Hidden on mobile when chat is active) */}
                <div className={`flex-col border-r transition-all duration-300 ${activeChatUser ? 'hidden md:flex md:w-[350px] lg:w-1/3' : 'flex w-full md:w-[350px] lg:w-1/3'} ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold shrink-0 ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>Conversations</div>
                    <div className="overflow-y-auto flex-1 p-2 space-y-1">
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center mt-10 gap-2">
                                <div className="h-5 w-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                            </div>
                        )}

                        {!isLoading && sortedMembersList.map((member) => {
                            const isActive = activeChatUser?.id === member.id;
                            const badgeCount = unreadCounts[member.id] || 0;
                            const hasUnread = badgeCount > 0 && !isActive;

                            return (
                                <div
                                    key={member.id}
                                    onClick={() => setActiveChatUser(member)}
                                    // Highlight logic: Unread counts get a highlighted border and background tint
                                    className={`p-3 rounded-lg border-l-4 cursor-pointer flex items-center justify-between transition-all ${
                                        isActive 
                                            ? 'bg-blue-600 text-white shadow-md border-blue-600' 
                                            : hasUnread 
                                                ? isDark ? 'bg-blue-900/20 border-blue-500 text-slate-200' : 'bg-blue-50 border-blue-500 text-slate-900'
                                                : isDark ? 'border-transparent text-slate-300 hover:bg-slate-800/60 hover:border-slate-700' : 'border-transparent text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center min-w-0 gap-3">
                                        <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${isActive ? 'bg-white/20' : isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                            <User className="h-5 w-5" />
                                        </div>
                                        <div className="truncate flex flex-col text-left">
                                            <span className={`text-sm truncate ${hasUnread ? 'font-black' : 'font-medium'}`}>
                                                {member.name}
                                            </span>
                                            <span className={`text-xs truncate ${isActive ? 'text-blue-200' : hasUnread ? (isDark ? 'text-blue-400' : 'text-blue-600 font-semibold') : 'text-slate-400'}`}>
                                                {member.role}
                                            </span>
                                        </div>
                                    </div>
                                    {/* Prominent Number Circle for unread messages */}
                                    {hasUnread && (
                                        <span className="bg-red-500 text-white text-xs font-bold h-6 min-w-[24px] px-2 flex items-center justify-center rounded-full shrink-0 shadow-md transform scale-110">
                                            {badgeCount}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Primary Active Conversation Window (Hidden on mobile when NO chat is active) */}
                <div className={`flex-1 flex-col relative bg-slate-50/30 dark:bg-slate-950/30 ${!activeChatUser ? 'hidden md:flex' : 'flex w-full'}`}>
                    
                    {/* Empty State for Desktop */}
                    {!activeChatUser && (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                            <div className={`h-20 w-20 rounded-full flex items-center justify-center mb-4 ${isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-100 text-slate-300'}`}>
                                <MessageSquare className="h-10 w-10" />
                            </div>
                            <h3 className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Your Messages</h3>
                            <p className={`text-sm mt-2 max-w-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Select a conversation from the sidebar to start messaging with your team members.</p>
                        </div>
                    )}

                    {/* Active Chat Interface */}
                    {activeChatUser && (
                        <>
                            <div className={`p-3 md:p-4 border-b shrink-0 font-bold flex items-center shadow-sm z-10 ${isDark ? 'border-slate-800 text-white bg-slate-900' : 'border-slate-200 text-slate-800 bg-white'}`}>
                                {/* Mobile Back Button */}
                                <button 
                                    onClick={() => setActiveChatUser(null)}
                                    className={`md:hidden p-2 mr-2 -ml-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
                                >
                                    <ChevronRight className="h-5 w-5 rotate-180" />
                                </button>

                                <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 shrink-0 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                                    <User className="h-4 w-4" />
                                </div>
                                <div className="truncate">{activeChatUser.name}</div>
                            </div>

                            <div className="flex-1 p-4 md:p-5 space-y-4 overflow-y-auto">
                                {chatHistory.map((msg, idx) => {
                                    const isMe = String(msg.sender_id) === String(currentUserId);
                                    return (
                                        <div key={msg.message_id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`px-4 py-2.5 rounded-2xl max-w-[85%] md:max-w-[75%] shadow-sm text-sm break-words ${isMe ? 'bg-blue-600 text-white rounded-tr-sm' : isDark ? 'bg-slate-800 text-slate-200 rounded-tl-sm' : 'bg-white border text-slate-800 rounded-tl-sm'}`} dangerouslySetInnerHTML={{ __html: msg.content || msg.message_text }} />
                                        </div>
                                    );
                                })}
                                <div ref={chatEndRef} />
                            </div>

                            {showMentionDropdown && orgMembers.length > 0 && (
                                <div className={`absolute bottom-[100px] left-4 md:left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                                    {orgMembers.map(m => (<button key={m.id} type="button" onClick={() => handleSelectMention(m.name)} className={`w-full text-left px-4 py-2 text-sm font-medium ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>{m.name}</button>))}
                                </div>
                            )}

                            {showEmojiPicker && (
                                <div className={`absolute bottom-[100px] left-4 md:left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                    {quickEmojis.map(e => (<button key={e} type="button" onClick={() => { editorRef.current?.focus(); document.execCommand('insertText', false, e); setShowEmojiPicker(false); }} className="text-2xl p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors">{e}</button>))}
                                </div>
                            )}

                            <div className={`p-3 md:p-4 shrink-0 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-white border-t border-slate-200'}`}>
                                <div className={`border rounded-2xl p-2 md:p-3 flex flex-col justify-between shadow-sm transition-colors ${isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-slate-50 border-slate-200 focus-within:border-blue-500 text-slate-900'}`}>
                                    <div
                                        ref={editorRef}
                                        contentEditable
                                        onInput={handleInput}
                                        placeholder={`Message ${activeChatUser.name.split(' ')[0]}...`}
                                        className="w-full bg-transparent focus:outline-none text-sm min-h-[40px] pb-2 overflow-y-auto max-h-[100px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words px-2 pt-1"
                                        style={{ whiteSpace: 'pre-wrap' }}
                                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                                    />
                                    <div className="flex items-center justify-between pt-1 border-t border-transparent">
                                        <div className="flex items-center gap-1 md:gap-2">
                                            <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('bold', false, null); editorRef.current?.focus(); }} type="button" className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"><Bold className="h-4 w-4 md:h-5 md:w-5" /></button>
                                            <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} type="button" className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"><Smile className="h-4 w-4 md:h-5 md:w-5" /></button>
                                            <button onMouseDown={(e) => { e.preventDefault(); editorRef.current?.focus(); document.execCommand('insertText', false, '@'); setShowMentionDropdown(true); }} type="button" className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"><AtSign className="h-4 w-4 md:h-5 md:w-5" /></button>
                                        </div>
                                        <button onClick={handleSend} type="button" className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 md:p-3 rounded-full shadow-md transition-transform active:scale-95"><Send className="h-4 w-4 md:h-5 md:w-5 fill-current translate-x-px" /></button>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}