import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, Bold, Smile, AtSign, Send, User, AlertCircle, RefreshCw } from 'lucide-react';
import { io } from 'socket.io-client';

export default function MessagingSystem({ user, onBack, isDark }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);

    // BACKEND CHANNELS STATE
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);

    // Tracking map setup configured as: { [sender_id]: count }
    const [unreadCounts, setUnreadCounts] = useState({});
    const socketRef = useRef(null);

    const editorRef = useRef(null);
    const chatEndRef = useRef(null);
    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const currentUserId = user?.employeeId || user?.employee_id || user?.id || user?.userId || 6;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;

    const apiUrl = 'https://smart-bms-api.onrender.com';

    // Helper function to bump a user to the top of the global list
    const touchMemberActivity = (memberId, timestamp = new Date().toISOString()) => {
        setOrgMembers(prevMembers => {
            return prevMembers.map(member => {
                if (String(member.id) === String(memberId)) {
                    return { ...member, lastMessageAt: timestamp };
                }
                return member;
            });
        });
    };

    // 1. INITIALIZE PERSISTENT REAL-TIME WEBSOCKET LISTENER HOOKS
    useEffect(() => {
        socketRef.current = io(apiUrl);

        // Bind internal employee profile context to connection mapping array
        socketRef.current.emit('register_user', currentUserId);

        // Handle structural broadcast signals arriving from our server environment
        socketRef.current.on('receive_message', (incomingMessage) => {
            const senderId = incomingMessage.sender_id;

            // WHATSAPP FEATURE: Move the sender to the top of the list
            touchMemberActivity(senderId, incomingMessage.timestamp || new Date().toISOString());

            // Check if incoming payload belongs to our open active viewport frame
            if (activeChatUser && String(senderId) === String(activeChatUser.id)) {
                setChatHistory(prev => [...prev, incomingMessage]);

                // Clear state on server immediately since user has this chat open
                fetch(`${apiUrl}/api/messages/read`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-user-id': String(currentUserId)
                    },
                    body: JSON.stringify({ senderId: activeChatUser.id })
                }).catch(err => console.error("Error clearing incoming message flag:", err));
            } else {
                // Increment target counters map inside directory listings instead
                setUnreadCounts(prev => ({
                    ...prev,
                    [senderId]: (prev[senderId] || 0) + 1
                }));
            }
        });

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, [currentUserId, activeChatUser]);

    // 2. FETCH SYSTEM BADGES LOGISTICS
    const fetchUnreadCounts = async () => {
        try {
            const response = await fetch(`${apiUrl}/api/messages/unread`, {
                headers: { 'x-user-id': String(currentUserId) }
            });
            if (response.ok) {
                const data = await response.json();
                const countsMap = {};
                data.forEach(item => {
                    countsMap[item.sender_id] = parseInt(item.count);
                });
                setUnreadCounts(countsMap);
            }
        } catch (err) {
            console.error("Error formatting system badges structure:", err);
        }
    };

    // 3. RETRIEVE ALL ORGANIZATION USERS
    const fetchMembers = async () => {
        setIsLoading(true);
        setDirectoryError(null);

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000);

            const response = await fetch(`${apiUrl}/api/messages/members`, {
                headers: {
                    'x-user-id': String(currentUserId),
                    'x-org-id': String(currentOrgId)
                },
                signal: controller.signal
            });

            clearTimeout(timeout);

            if (response.ok) {
                const data = await response.json();
                // Initialize each member with a default low baseline fallback timestamp
                const initializedData = (Array.isArray(data) ? data : []).map(m => ({
                    ...m,
                    lastMessageAt: m.lastMessageAt || '1970-01-01T00:00:00.000Z'
                }));

                setOrgMembers(initializedData);
                if (initializedData.length > 0 && !activeChatUser) {
                    setActiveChatUser(initializedData[0]);
                }
            } else {
                setDirectoryError(`Server error (${response.status}). Please try again.`);
            }
        } catch (error) {
            setDirectoryError('Could not reach server. Please check your connection.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchMembers();
        fetchUnreadCounts();
    }, [currentUserId, currentOrgId]);

    // 4. SWITCH CONVERSATION STREAMS AND RESET RECIPIENT READ INDICATORS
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

                    // Wipe local view indicator badge instantly
                    setUnreadCounts(prev => ({
                        ...prev,
                        [activeChatUser.id]: 0
                    }));

                    // Update storage structures inside DB instance
                    await fetch(`${apiUrl}/api/messages/read`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-user-id': String(currentUserId)
                        },
                        body: JSON.stringify({ senderId: activeChatUser.id })
                    });
                } else {
                    setChatHistory([]);
                }
            } catch (error) {
                console.error("Error updating dialogue parameters context:", error);
                setChatHistory([]);
            }
        };
        fetchHistory();
    }, [activeChatUser, currentUserId]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // WHATSAPP FEATURE: Sort the entire member pool globally by recent time first, then group them by department
    const sortedMembers = [...orgMembers].sort((a, b) => {
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    const groupedMembers = sortedMembers.reduce((acc, member) => {
        const role = member.role || 'Team Member';
        if (!acc[role]) acc[role] = [];
        acc[role].push(member);
        return acc;
    }, {});

    const handleInput = async () => {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        const textBeforeCursor = range.startContainer.textContent || '';
        const cursorPosition = range.startOffset;
        const lastAtIndex = textBeforeCursor.lastIndexOf('@', cursorPosition - 1);
        if (lastAtIndex !== -1 && !textBeforeCursor.substring(lastAtIndex, cursorPosition).includes(' ')) {
            setShowMentionDropdown(true);
        } else {
            setShowMentionDropdown(false);
        }
    };

    const handleSend = async () => {
        if (!editorRef.current || !activeChatUser) return;
        const messageHtml = editorRef.current.innerHTML;
        const nowTimestamp = new Date().toISOString();

        if (editorRef.current.textContent?.trim() !== "") {
            // WHATSAPP FEATURE: Instantly bump the active recipient to the top of our list
            touchMemberActivity(activeChatUser.id, nowTimestamp);

            const messagePayload = {
                senderId: currentUserId,
                recipientId: activeChatUser.id,
                content: messageHtml
            };

            const optimisticMsg = {
                message_id: Date.now(),
                sender_id: currentUserId,
                receiver_id: activeChatUser.id,
                content: messageHtml,
                timestamp: nowTimestamp
            };

            setChatHistory(prev => [...prev, optimisticMsg]);
            editorRef.current.innerHTML = '';

            try {
                await fetch(`${apiUrl}/api/messages/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(messagePayload)
                });
            } catch (err) {
                console.error("Failed to commit post transmission handler:", err);
            }
        }
    };

    const handleSelectMention = (name) => {
        editorRef.current?.focus();
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        const textNode = range.startContainer;
        const cursorPosition = range.startOffset;
        const currentText = textNode.textContent || '';
        const lastAtIndex = currentText.lastIndexOf('@', cursorPosition - 1);
        if (lastAtIndex !== -1) {
            range.setStart(textNode, lastAtIndex);
            range.setEnd(textNode, cursorPosition);
            range.deleteContents();
            const mentionNode = document.createElement('span');
            mentionNode.className = "text-blue-600 font-semibold dark:text-blue-400";
            mentionNode.contentEditable = 'false';
            mentionNode.textContent = `@${name} `;
            range.insertNode(mentionNode);
            range.setStartAfter(mentionNode);
            range.setEndAfter(mentionNode);
            selection.removeAllRanges();
            selection.addRange(range);
        }
        setShowMentionDropdown(false);
    };

    const handleBoldClick = (e) => {
        e.preventDefault();
        document.execCommand('bold', false, null);
        editorRef.current?.focus();
    };

    const handleEmojiSelect = (emoji) => {
        editorRef.current?.focus();
        document.execCommand('insertText', false, emoji);
        setShowEmojiPicker(false);
    };

    const handleMentionClick = (e) => {
        e.preventDefault();
        editorRef.current?.focus();
        document.execCommand('insertText', false, '@');
        setShowMentionDropdown(true);
    };

    return (
        <div className="space-y-6">
            {/* Header Box */}
            <div>
                <button
                    onClick={onBack}
                    className={`text-sm flex items-center mb-2 transition-colors ${
                        isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <ChevronRight className="h-4 w-4 mr-1 rotate-180" />
                    Back to Modules
                </button>
                <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Messaging System
                </h2>
            </div>

            {/* Error Banner System alerts */}
            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border ${
                    isDark ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300' : 'bg-yellow-50 border-yellow-200 text-yellow-800'
                }`}>
                    <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {directoryError}
                    </div>
                    <button onClick={fetchMembers} className="flex items-center gap-1 font-medium hover:underline shrink-0">
                        <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </button>
                </div>
            )}

            {/* Primary Frame Layout Splitter */}
            <div className={`rounded-xl border h-[650px] flex overflow-hidden shadow-sm ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
                {/* Team Side Directory Tree Layout */}
                <div className={`w-1/3 border-r flex flex-col ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                        Team Directory
                    </div>
                    <div className="overflow-y-auto flex-1 p-3 space-y-5">

                        {isLoading && (
                            <div className="flex flex-col items-center justify-center mt-10 gap-3">
                                <div className="h-6 w-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                                <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading directory...</span>
                            </div>
                        )}

                        {!isLoading && !directoryError && orgMembers.length === 0 && (
                            <div className="text-center text-sm text-slate-400 mt-10 px-4">
                                No organization members located on configuration mapping definitions.
                            </div>
                        )}

                        {!isLoading && Object.entries(groupedMembers).map(([role, members]) => (
                            <div key={role} className="space-y-1">
                                <div className={`text-xs font-bold uppercase tracking-wider px-2 mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                    {role} ({members.length})
                                </div>
                                {members.map((member) => {
                                    const isActive = activeChatUser?.id === member.id;
                                    const badgeCount = unreadCounts[member.id] || 0;
                                    return (
                                        <div
                                            key={member.id}
                                            onClick={() => setActiveChatUser(member)}
                                            className={`p-2.5 rounded-lg cursor-pointer font-medium flex items-center justify-between transition-colors ${
                                                isActive
                                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20'
                                                    : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
                                            }`}
                                        >
                                            <div className="flex items-center min-w-0">
                                                <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 shrink-0 ${
                                                    isActive ? 'bg-white/20' : isDark ? 'bg-slate-700' : 'bg-slate-200'
                                                }`}>
                                                    <User className="h-4 w-4" />
                                                </div>
                                                <div className="truncate text-sm">{member.name}</div>
                                            </div>

                                            {/* Live Reactive Unread Badges Element */}
                                            {badgeCount > 0 && !isActive && (
                                                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center shadow-sm animate-pulse shrink-0">
                                                    {badgeCount}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Primary Chat Box Component Frame */}
                <div className="flex-1 flex flex-col relative bg-slate-50/30 dark:bg-slate-950/30">
                    <div className={`p-4 border-b font-bold flex items-center ${isDark ? 'border-slate-800 text-white' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                            <User className="h-4 w-4" />
                        </div>
                        {activeChatUser ? activeChatUser.name : 'Select a user to chat'}
                    </div>

                    {/* Messages Body section viewport */}
                    <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                        {!activeChatUser && !isLoading && (
                            <div className="h-full flex items-center justify-center text-slate-400">
                                Select a team member from the directory to start messaging.
                            </div>
                        )}

                        {activeChatUser && chatHistory.length === 0 && (
                            <div className="text-center text-sm text-slate-400 mt-10">
                                No messages yet. Say hi!
                            </div>
                        )}

                        {chatHistory.map((msg, idx) => {
                            const isMe = String(msg.sender_id) === String(currentUserId);
                            return (
                                <div key={msg.message_id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div
                                        className={`px-4 py-2.5 rounded-2xl max-w-[75%] shadow-sm text-sm ${
                                            isMe
                                                ? 'bg-blue-600 text-white rounded-tr-sm'
                                                : isDark ? 'bg-slate-800 text-slate-200 rounded-tl-sm' : 'bg-white border text-slate-800 rounded-tl-sm'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: msg.content || msg.message_text }}
                                    />
                                </div>
                            );
                        })}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Mentions Dropdown Box overlay overlay elements */}
                    {showMentionDropdown && orgMembers.length > 0 && (
                        <div className={`absolute bottom-[110px] left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 overflow-hidden ${
                            isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                        }`}>
                            {orgMembers.map((member) => (
                                <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => handleSelectMention(member.name)}
                                    className={`w-full text-left px-4 py-2 text-sm font-medium transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                                >
                                    {member.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Emoji Select panel drawer view overlays */}
                    {showEmojiPicker && (
                        <div className={`absolute bottom-[110px] left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 ${
                            isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                        }`}>
                            {quickEmojis.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleEmojiSelect(emoji)}
                                    className="text-xl p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-transform active:scale-90"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Interface Messaging Input Text fields box container layouts */}
                    {activeChatUser && (
                        <div className={`p-4 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-white border-t border-slate-200'}`}>
                            <div className={`border rounded-2xl p-3 flex flex-col justify-between min-h-[100px] transition-colors shadow-sm ${
                                isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-slate-50 border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 text-slate-900'
                            }`}>
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    onInput={handleInput}
                                    placeholder={`Message ${activeChatUser?.name.split(' ')[0]}...`}
                                    className={`w-full bg-transparent focus:outline-none text-sm min-h-[40px] pb-2 overflow-y-auto max-h-[80px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words ${
                                        isDark ? 'text-white' : 'text-slate-900'
                                    }`}
                                    style={{ whiteSpace: 'pre-wrap' }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSend();
                                        }
                                    }}
                                />
                                <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <button onMouseDown={handleBoldClick} type="button" className={`p-1.5 rounded transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`} title="Bold text">
                                            <Bold className="h-4 w-4" />
                                        </button>
                                        <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} type="button" className={`p-1.5 rounded transition-colors ${showEmojiPicker ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`} title="Insert emoji">
                                            <Smile className="h-4 w-4" />
                                        </button>
                                        <button onMouseDown={handleMentionClick} type="button" className={`p-1.5 rounded transition-colors ${showMentionDropdown ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`} title="Mention someone">
                                            <AtSign className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <button onClick={handleSend} type="button" className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-full shadow-md transition-transform active:scale-95">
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