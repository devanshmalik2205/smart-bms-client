import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, Bold, Smile, AtSign, Send, User, AlertCircle, RefreshCw } from 'lucide-react';
import { io } from 'socket.io-client';

export default function MessagingSystem({ user, onBack, isDark }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);

    // STATE MANAGEMENT
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);
    const [unreadCounts, setUnreadCounts] = useState({});

    const socketRef = useRef(null);
    const editorRef = useRef(null);
    const chatEndRef = useRef(null);

    // Keep a living reference of the active user so the socket block can read it instantly
    const activeChatUserRef = useRef(null);
    useEffect(() => {
        activeChatUserRef.current = activeChatUser;
    }, [activeChatUser]);

    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];
    const currentUserId = user?.employeeId || user?.employee_id || user?.id || user?.userId || 6;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;
    const apiUrl = 'https://smart-bms-api.onrender.com';

    // WHATSAPP MECHANIC: Moves a user to the top of the array instantly
    const bumpUserToTop = (memberId, timestamp = new Date().toISOString()) => {
        setOrgMembers(prevMembers => {
            const listCopy = [...prevMembers];
            const targetIdx = listCopy.findIndex(m => String(m.id) === String(memberId));

            if (targetIdx !== -1) {
                // Take existing user data, update their timestamp
                const updatedUser = { ...listCopy[targetIdx], lastMessageAt: timestamp };
                // Cut them out of their old position
                listCopy.splice(targetIdx, 1);
                // Plop them right at index 0 (the top)
                return [updatedUser, ...listCopy];
            }
            return prevMembers;
        });
    };

    // 1. INITIAL API DATA FETCHES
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
                if (initialized.length > 0 && !activeChatUserRef.current) {
                    setActiveChatUser(initialized[0]);
                }
            } else {
                setDirectoryError('Failed to fetch chat directory maps.');
            }
        } catch (error) {
            setDirectoryError('Backend API endpoints are currently unreachable.');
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
            console.error("Unread compiler error:", err);
        }
    };

    // 2. SOCKET CONNECTIONS AND STREAM LISTENERS (Handles incoming items instantly)
    useEffect(() => {
        fetchMembers();
        fetchUnreadCounts();

        socketRef.current = io(apiUrl, { transports: ['websocket', 'polling'] });
        socketRef.current.emit('register_user', currentUserId);

        socketRef.current.on('receive_message', (incomingMessage) => {
            const senderId = incomingMessage.sender_id;
            const nowTime = incomingMessage.timestamp || new Date().toISOString();

            // WHATSAPP FEATURE: Bring the sender to the absolute top of the sidebar list
            bumpUserToTop(senderId, nowTime);

            // Read the real-time active chat selection safely via useRef
            const currentlyOpenChatUser = activeChatUserRef.current;

            if (currentlyOpenChatUser && String(senderId) === String(currentlyOpenChatUser.id)) {
                // If you are looking at them right now, append message instantly to layout screen
                setChatHistory(prev => [...prev, incomingMessage]);
                // Tell backend it's read
                fetch(`${apiUrl}/api/messages/read`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', 'x-user-id': String(currentUserId) },
                    body: JSON.stringify({ senderId: currentlyOpenChatUser.id })
                }).catch(e => console.error(e));
            } else {
                // If chat is closed, increment the badge notification counter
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

    // 3. FETCH HISTORIC MESSAGES WHEN USER CLICKS SOMEONE NEW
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

                    // Clear the local unread count badge immediately upon clicking
                    setUnreadCounts(prev => ({ ...prev, [activeChatUser.id]: 0 }));

                    // Tell the backend to clear the unread flags in the database
                    await fetch(`${apiUrl}/api/messages/read`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', 'x-user-id': String(currentUserId) },
                        body: JSON.stringify({ senderId: activeChatUser.id })
                    });
                }
            } catch (error) {
                console.error("History loading error:", error);
            }
        };
        fetchHistory();
    }, [activeChatUser, currentUserId]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // WHATSAPP ORDERING: Sort the chat list using their activity timestamps
    const sortedConversations = [...orgMembers].sort((a, b) => {
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    // 4. TRANSMIT/SEND MESSAGES HANDLER
    const handleSend = async () => {
        if (!editorRef.current || !activeChatUser) return;
        const messageHtml = editorRef.current.innerHTML;
        const rightNow = new Date().toISOString();

        if (editorRef.current.textContent?.trim() !== "") {
            // WHATSAPP FEATURE: Bump person to the top when YOU send them a message too!
            bumpUserToTop(activeChatUser.id, rightNow);

            const payload = { senderId: currentUserId, recipientId: activeChatUser.id, content: messageHtml };
            const optimistic = {
                message_id: Date.now(),
                sender_id: currentUserId,
                receiver_id: activeChatUser.id,
                content: messageHtml,
                timestamp: rightNow
            };

            setChatHistory(prev => [...prev, optimistic]);
            editorRef.current.innerHTML = '';

            try {
                await fetch(`${apiUrl}/api/messages/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            } catch (err) {
                console.error("Failed to ship message packet to network:", err);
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
        <div className="space-y-6">
            <div>
                <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                    <ChevronRight className="h-4 w-4 mr-1 rotate-180" /> Back to Modules
                </button>
                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Messaging System</h2>
            </div>

            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border ${isDark ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}>
                    <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{directoryError}</div>
                    <button onClick={fetchMembers} className="flex items-center gap-1 font-medium hover:underline shrink-0"><RefreshCw className="h-3.5 w-3.5" /> Retry</button>
                </div>
            )}

            <div className={`rounded-xl border h-[650px] flex overflow-hidden shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                {/* Conversations Sidebar (Global WhatsApp Sorted Array Layout) */}
                <div className={`w-1/3 border-r flex flex-col ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>Conversations</div>
                    <div className="overflow-y-auto flex-1 p-2 space-y-1">
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center mt-10 gap-2">
                                <div className="h-5 w-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                            </div>
                        )}

                        {!isLoading && sortedConversations.map((member) => {
                            const isActive = activeChatUser?.id === member.id;
                            const badgeCount = unreadCounts[member.id] || 0;
                            return (
                                <div
                                    key={member.id}
                                    onClick={() => setActiveChatUser(member)}
                                    className={`p-3 rounded-xl cursor-pointer flex items-center justify-between transition-all ${
                                        isActive
                                            ? 'bg-blue-600 text-white shadow-md'
                                            : isDark ? 'text-slate-300 hover:bg-slate-800/60' : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex items-center min-w-0 gap-3">
                                        <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${isActive ? 'bg-white/20' : isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                            <User className="h-4 w-4" />
                                        </div>
                                        <div className="truncate flex flex-col text-left">
                                            {/* SENDER BOLD LOGIC: Turns extra heavy black when messages are unread */}
                                            <span className={`text-sm truncate ${badgeCount > 0 && !isActive ? 'font-black tracking-wide text-slate-950 dark:text-white' : 'font-medium'}`}>
                                                {member.name}
                                            </span>
                                            <span className={`text-xs truncate ${isActive ? 'text-blue-200' : 'text-slate-400'}`}>{member.role}</span>
                                        </div>
                                    </div>
                                    {badgeCount > 0 && !isActive && (
                                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center animate-pulse shrink-0 shadow-sm">
                                            {badgeCount}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Chat Screen Component Frame Viewport */}
                <div className="flex-1 flex flex-col relative bg-slate-50/30 dark:bg-slate-950/30">
                    <div className={`p-4 border-b font-bold flex items-center ${isDark ? 'border-slate-800 text-white' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}><User className="h-4 w-4" /></div>
                        {activeChatUser ? activeChatUser.name : 'Select a conversation'}
                    </div>

                    <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                        {chatHistory.map((msg, idx) => {
                            const isMe = String(msg.sender_id) === String(currentUserId);
                            return (
                                <div key={msg.message_id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`px-4 py-2.5 rounded-2xl max-w-[75%] shadow-sm text-sm ${isMe ? 'bg-blue-600 text-white rounded-tr-sm' : isDark ? 'bg-slate-800 text-slate-200 rounded-tl-sm' : 'bg-white border text-slate-800 rounded-tl-sm'}`} dangerouslySetInnerHTML={{ __html: msg.content || msg.message_text }} />
                                </div>
                            );
                        })}
                        <div ref={chatEndRef} />
                    </div>

                    {showMentionDropdown && orgMembers.length > 0 && (
                        <div className={`absolute bottom-[110px] left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                            {orgMembers.map(m => (<button key={m.id} type="button" onClick={() => handleSelectMention(m.name)} className={`w-full text-left px-4 py-2 text-sm font-medium ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>{m.name}</button>))}
                        </div>
                    )}

                    {showEmojiPicker && (
                        <div className={`absolute bottom-[110px] left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                            {quickEmojis.map(e => (<button key={e} type="button" onClick={() => { editorRef.current?.focus(); document.execCommand('insertText', false, e); setShowEmojiPicker(false); }} className="text-xl p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">{e}</button>))}
                        </div>
                    )}

                    {activeChatUser && (
                        <div className={`p-4 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-white border-t border-slate-200'}`}>
                            <div className={`border rounded-2xl p-3 flex flex-col justify-between min-h-[100px] shadow-sm ${isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-slate-50 border-slate-200 focus-within:border-blue-500 text-slate-900'}`}>
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    onInput={handleInput}
                                    placeholder={`Message ${activeChatUser?.name.split(' ')[0]}...`}
                                    className="w-full bg-transparent focus:outline-none text-sm min-h-[40px] pb-2 overflow-y-auto max-h-[80px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words"
                                    style={{ whiteSpace: 'pre-wrap' }}
                                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                                />
                                <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('bold', false, null); editorRef.current?.focus(); }} type="button" className="p-1.5 rounded text-slate-400 hover:text-slate-200"><Bold className="h-4 w-4" /></button>
                                        <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} type="button" className="p-1.5 rounded text-slate-400 hover:text-slate-200"><Smile className="h-4 w-4" /></button>
                                        <button onMouseDown={(e) => { e.preventDefault(); editorRef.current?.focus(); document.execCommand('insertText', false, '@'); setShowMentionDropdown(true); }} type="button" className="p-1.5 rounded text-slate-400 hover:text-slate-200"><AtSign className="h-4 w-4" /></button>
                                    </div>
                                    <button onClick={handleSend} type="button" className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-full shadow-md"><Send className="h-4 w-4 fill-current translate-x-px" /></button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}