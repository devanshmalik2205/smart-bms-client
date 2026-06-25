import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Bold, Smile, AtSign, Send, User, AlertCircle, RefreshCw, CheckCheck } from 'lucide-react';

export default function MessagingSystem({ user, onBack, isDark }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);

    // BACKEND CHANNELS STATE
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [directoryError, setDirectoryError] = useState(null);

    const editorRef = useRef(null);
    const chatEndRef = useRef(null);
    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const currentUserId = user?.id || user?.employee_id || user?.userId;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;

    // ✅ FIXED: Use deployed Render backend URL instead of localhost
    const apiUrl = 'https://smart-bms-api.onrender.com';

    // 1. FETCH ORG MEMBERS
    const fetchMembers = async () => {
        const finalUserId = currentUserId || 6;
        const finalOrgId = currentOrgId || 1;

        setIsLoading(true);
        setDirectoryError(null);

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout for Render cold start

            const response = await fetch(`${apiUrl}/api/messages/members`, {
                headers: {
                    'x-user-id': String(finalUserId),
                    'x-org-id': String(finalOrgId)
                },
                signal: controller.signal
            });

            clearTimeout(timeout);

            if (response.ok) {
                const data = await response.json();
                console.log("Directory loaded:", data);
                setOrgMembers(Array.isArray(data) ? data : []);
                // Only default to first user on desktop (handled implicitly by CSS now)
            } else {
                console.error("Members API returned status:", response.status);
                setDirectoryError(`Server error (${response.status}). Please try again.`);
            }
        } catch (error) {
            console.error("Failed to fetch members:", error);
            setDirectoryError('Could not reach server. Please check your connection and try again.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchMembers();
    }, [currentUserId, currentOrgId]);

    // 2. FETCH CHAT HISTORY WHEN ACTIVE USER CHANGES
    useEffect(() => {
        const finalUserId = currentUserId || 6;
        if (!activeChatUser) return;

        const fetchHistory = async () => {
            try {
                const response = await fetch(`${apiUrl}/api/messages?chatWith=${activeChatUser.id}`, {
                    headers: { 'x-user-id': String(finalUserId) }
                });
                if (response.ok) {
                    const data = await response.json();
                    setChatHistory(Array.isArray(data) ? data : []);
                } else {
                    setChatHistory([]);
                }
            } catch (error) {
                console.error("Error fetching chat history:", error);
                setChatHistory([]);
            }
        };
        fetchHistory();
    }, [activeChatUser, currentUserId]);

    // Smooth scroll on new messages
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // Group members by role
    const groupedMembers = orgMembers.reduce((acc, member) => {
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
        const finalUserId = currentUserId || 6;

        if (editorRef.current.textContent?.trim() !== "") {
            const messagePayload = {
                senderId: finalUserId,
                recipientId: activeChatUser.id,
                content: messageHtml
            };

            const optimisticMsg = {
                message_id: Date.now(),
                sender_id: finalUserId,
                receiver_id: activeChatUser.id,
                content: messageHtml,
                timestamp: new Date().toISOString()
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
                console.error("Failed to send message:", err);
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

    // Formatter for WhatsApp style timestamps
    const formatTime = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="space-y-4 md:space-y-6 flex flex-col h-full">
            {/* Header - Hidden on mobile if chat is active so we have more screen space */}
            <div className={`${activeChatUser ? 'hidden md:block' : 'block'}`}>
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

            {/* Error Banner */}
            {directoryError && (
                <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm border ${
                    isDark
                        ? 'bg-yellow-900/20 border-yellow-700/40 text-yellow-300'
                        : 'bg-yellow-50 border-yellow-200 text-yellow-800'
                }`}>
                    <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {directoryError}
                    </div>
                    <button
                        onClick={fetchMembers}
                        className="flex items-center gap-1 font-medium hover:underline shrink-0"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </button>
                </div>
            )}

            {/* Responsive Layout Box Frame */}
            <div className={`rounded-xl border flex overflow-hidden shadow-sm flex-1 min-h-[500px] h-[calc(100vh-180px)] max-h-[850px] ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
                
                {/* Side Directory Panel (Hidden on mobile if a chat is active) */}
                <div className={`${activeChatUser ? 'hidden md:flex' : 'flex'} w-full md:w-80 border-r flex-col shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                        Team Directory
                    </div>
                    <div className="overflow-y-auto flex-1 p-3 space-y-5">

                        {/* Loading state */}
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center mt-10 gap-3">
                                <div className="h-6 w-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
                                <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                    Loading directory...
                                </span>
                            </div>
                        )}

                        {/* Empty state */}
                        {!isLoading && !directoryError && orgMembers.length === 0 && (
                            <div className="text-center text-sm text-slate-400 mt-10 px-4">
                                No team members found in your organisation.
                            </div>
                        )}

                        {/* Directory list */}
                        {!isLoading && Object.entries(groupedMembers).map(([role, members]) => (
                            <div key={role} className="space-y-1">
                                <div className={`text-xs font-bold uppercase tracking-wider px-2 mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                    {role} ({members.length})
                                </div>
                                {members.map((member) => {
                                    const isActive = activeChatUser?.id === member.id;
                                    return (
                                        <div
                                            key={member.id}
                                            onClick={() => setActiveChatUser(member)}
                                            className={`p-2.5 rounded-lg cursor-pointer font-medium flex items-center transition-colors ${
                                                isActive
                                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20'
                                                    : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
                                            }`}
                                        >
                                            <div className={`h-10 w-10 md:h-8 md:w-8 rounded-full flex items-center justify-center mr-3 shrink-0 ${
                                                isActive ? 'bg-white/20' : isDark ? 'bg-slate-700' : 'bg-slate-200'
                                            }`}>
                                                <User className="h-5 w-5 md:h-4 md:w-4" />
                                            </div>
                                            <div className="truncate text-[15px] md:text-sm">{member.name}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Chat Section (Hidden on mobile if NO chat is active) */}
                <div className={`${!activeChatUser ? 'hidden md:flex' : 'flex'} flex-1 flex-col relative bg-slate-50/50 dark:bg-[#0b141a]`}>
                    
                    {/* Chat Header */}
                    <div className={`p-4 border-b font-bold flex items-center ${isDark ? 'border-slate-800 text-white bg-slate-900' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        {/* Mobile Back Button */}
                        <button 
                            onClick={() => setActiveChatUser(null)}
                            className="md:hidden mr-3 p-1.5 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            <ChevronLeft className="h-6 w-6" />
                        </button>

                        <div className={`h-9 w-9 rounded-full flex items-center justify-center mr-3 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                            <User className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[15px]">{activeChatUser ? activeChatUser.name : 'Select a user to chat'}</span>
                            {activeChatUser && <span className={`text-[11px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{activeChatUser.role}</span>}
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 p-4 md:p-6 space-y-2 overflow-y-auto" style={{ backgroundImage: isDark ? 'none' : 'url("https://www.transparenttextures.com/patterns/cubes.png")', backgroundBlendMode: 'soft-light' }}>
                        {!activeChatUser && !isLoading && (
                            <div className="h-full flex items-center justify-center text-slate-400 bg-slate-50/80 dark:bg-transparent">
                                Select a team member from the directory to start messaging.
                            </div>
                        )}

                        {activeChatUser && chatHistory.length === 0 && (
                            <div className="flex items-center justify-center mt-10">
                                <div className={`text-center text-sm py-2 px-4 rounded-lg shadow-sm ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-[#fff5c4] text-slate-700'}`}>
                                    No messages yet. Say hi to {activeChatUser.name.split(' ')[0]}!
                                </div>
                            </div>
                        )}

                        {chatHistory.map((msg, idx) => {
                            const finalUserId = currentUserId || 6;
                            // Ensure strict comparison
                            const isMe = String(msg.sender_id) === String(finalUserId);
                            
                            return (
                                <div key={msg.message_id || idx} className={`flex w-full ${isMe ? 'justify-end pl-10' : 'justify-start pr-10'}`}>
                                    <div
                                        className={`relative max-w-[85%] md:max-w-[70%] px-3 pt-2 pb-1.5 shadow-sm text-[14.5px] leading-relaxed flex flex-col ${
                                            isMe
                                                ? isDark ? 'bg-blue-600 text-white rounded-2xl rounded-tr-sm' : 'bg-[#d9fdd3] text-[#111b21] rounded-2xl rounded-tr-sm'
                                                : isDark ? 'bg-slate-800 text-slate-100 rounded-2xl rounded-tl-sm' : 'bg-white border border-slate-200/60 text-[#111b21] rounded-2xl rounded-tl-sm'
                                        }`}
                                    >
                                        <div 
                                            dangerouslySetInnerHTML={{ __html: msg.content || msg.message_text }} 
                                            className="break-words [&>p]:m-0" 
                                        />
                                        <div className={`text-[10px] self-end mt-0.5 flex items-center gap-1 ${
                                            isMe 
                                                ? isDark ? 'text-blue-200' : 'text-[#667781]' 
                                                : isDark ? 'text-slate-400' : 'text-[#667781]'
                                        }`}>
                                            {formatTime(msg.timestamp)}
                                            {isMe && <CheckCheck className={`h-3.5 w-3.5 ${!isDark && 'text-[#53bdeb]'}`} />}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={chatEndRef} className="h-1" />
                    </div>

                    {/* Mentions Dropdown */}
                    {showMentionDropdown && orgMembers.length > 0 && (
                        <div className={`absolute bottom-[90px] md:bottom-[110px] left-4 md:left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 overflow-hidden ${
                            isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                        }`}>
                            {orgMembers.map((member) => (
                                <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => handleSelectMention(member.name)}
                                    className={`w-full text-left px-4 py-2 text-sm font-medium transition-colors ${
                                        isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                                    }`}
                                >
                                    {member.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Emoji Picker */}
                    {showEmojiPicker && (
                        <div className={`absolute bottom-[90px] md:bottom-[110px] left-4 md:left-6 p-3 rounded-xl border shadow-xl flex gap-2 flex-wrap max-w-[220px] z-50 ${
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

                    {/* Input Box */}
                    {activeChatUser && (
                        <div className={`p-3 md:p-4 ${isDark ? 'bg-slate-900 border-t border-slate-800' : 'bg-[#f0f2f5] border-t border-slate-200'}`}>
                            <div className={`border rounded-2xl md:rounded-3xl p-2.5 md:p-3 flex flex-col justify-between transition-colors shadow-sm ${
                                isDark ? 'bg-slate-950 border-slate-700 focus-within:border-blue-500 text-white' : 'bg-white border-transparent focus-within:border-blue-300 text-slate-900'
                            }`}>
                                <div
                                    ref={editorRef}
                                    contentEditable
                                    onInput={handleInput}
                                    placeholder={`Message ${activeChatUser?.name.split(' ')[0]}...`}
                                    className={`w-full bg-transparent focus:outline-none text-[15px] min-h-[24px] overflow-y-auto max-h-[100px] empty:before:content-[attr(placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none break-words px-1 ${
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
                                <div className="flex items-center justify-between pt-3 mt-1 md:border-t-0 border-t md:border-transparent dark:border-slate-800 border-slate-100">
                                    <div className="flex items-center gap-1 md:gap-2">
                                        <button
                                            onMouseDown={handleBoldClick}
                                            type="button"
                                            className={`p-1.5 md:p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
                                            title="Bold text"
                                        >
                                            <Bold className="h-4 w-4 md:h-5 md:w-5" />
                                        </button>
                                        <button
                                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                            type="button"
                                            className={`p-1.5 md:p-2 rounded-full transition-colors ${showEmojiPicker ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
                                            title="Insert emoji"
                                        >
                                            <Smile className="h-4 w-4 md:h-5 md:w-5" />
                                        </button>
                                        <button
                                            onMouseDown={handleMentionClick}
                                            type="button"
                                            className={`p-1.5 md:p-2 rounded-full transition-colors ${showMentionDropdown ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
                                            title="Mention someone"
                                        >
                                            <AtSign className="h-4 w-4 md:h-5 md:w-5" />
                                        </button>
                                    </div>
                                    <button
                                        onClick={handleSend}
                                        type="button"
                                        className="bg-[#00a884] dark:bg-blue-600 hover:bg-[#008f6f] dark:hover:bg-blue-700 text-white p-2.5 md:p-3 rounded-full shadow-md transition-transform active:scale-95"
                                    >
                                        <Send className="h-4 w-4 md:h-5 md:w-5 fill-current translate-x-px md:translate-x-[2px] md:-translate-y-[1px]" />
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