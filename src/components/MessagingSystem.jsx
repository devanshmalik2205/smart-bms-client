import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, Bold, Smile, AtSign, Send, User } from 'lucide-react';

export default function MessagingSystem({ user, onBack, isDark }) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showMentionDropdown, setShowMentionDropdown] = useState(false);

    // BACKEND CHANNELS STATE
    const [orgMembers, setOrgMembers] = useState([]);
    const [chatHistory, setChatHistory] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [isLoadingDirectory, setIsLoadingDirectory] = useState(true); // Added loading state

    const editorRef = useRef(null);
    const chatEndRef = useRef(null);
    const quickEmojis = ['😊', '👍', '🔥', '❤️', '😂', '🙌', '🚀', '🎉', '💯', '👏', '⚠️', '👀'];

    const currentUserId = user?.id || user?.employee_id;
    const currentOrgId = user?.orgId || user?.organisation_id || 1;
    const apiUrl = 'http://localhost:5000';

    // 1. INITIAL BACKEND LOAD: Fetch Org Members
    useEffect(() => {
        if (!currentUserId) {
            setIsLoadingDirectory(false);
            return;
        }

        const fetchMembers = async () => {
            setIsLoadingDirectory(true);
            try {
                const response = await fetch(`${apiUrl}/api/messages/members`, {
                    headers: {
                        'x-user-id': currentUserId,
                        'x-org-id': currentOrgId
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setOrgMembers(data);
                    if (data.length > 0) setActiveChatUser(data[0]);
                } else {
                    console.error("Failed to fetch member directory");
                }
            } catch (error) {
                console.error("Error connecting to member directory:", error);
            } finally {
                setIsLoadingDirectory(false); // Stop loading whether successful or not
            }
        };
        fetchMembers();
    }, [currentUserId, user?.orgId, apiUrl]);

    // 2. FETCH CHAT HISTORY WHEN ACTIVE USER CHANGES
    useEffect(() => {
        if (!activeChatUser || !currentUserId) return;

        const fetchHistory = async () => {
            try {
                const response = await fetch(`${apiUrl}/api/messages?chatWith=${activeChatUser.id}`, {
                    headers: { 'x-user-id': currentUserId }
                });
                if (response.ok) {
                    const data = await response.json();
                    setChatHistory(data);
                } else {
                    console.error("Failed to fetch chat history");
                }
            } catch (error) {
                console.error("Error fetching chat history:", error);
            }
        };
        fetchHistory();
    }, [activeChatUser, currentUserId, apiUrl]);

    // Guarantee smooth scroll when chat history updates
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatHistory]);

    // Group members by role for the directory UI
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

        if (editorRef.current.textContent?.trim() !== "") {
            const messagePayload = {
                senderId: currentUserId,
                recipientId: activeChatUser.id,
                content: messageHtml
            };

            // Optimistic update
            const optimisticMsg = {
                message_id: Date.now(),
                sender_id: currentUserId,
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
                console.error("Failed sending message:", err);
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
            {/* Header */}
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

            {/* Layout Box Frame */}
            <div className={`rounded-xl border h-[650px] flex overflow-hidden shadow-sm ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
                {/* Side Directory Panel (Grouped by Roles) */}
                <div className={`w-1/3 border-r flex flex-col ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`p-4 border-b font-bold ${isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                        Team Directory
                    </div>
                    <div className="overflow-y-auto flex-1 p-3 space-y-5">
                        {/* Improved Loading & Empty States */}
                        {isLoadingDirectory && (
                            <div className="text-center text-sm text-slate-500 mt-4">Loading directory...</div>
                        )}
                        
                        {!isLoadingDirectory && Object.keys(groupedMembers).length === 0 && (
                            <div className="text-center text-sm text-slate-500 mt-4 px-2">
                                No other team members found in your organization.
                            </div>
                        )}
                        
                        {!isLoadingDirectory && Object.entries(groupedMembers).map(([role, members]) => (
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
                                            <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 shrink-0 ${
                                                isActive ? 'bg-white/20' : isDark ? 'bg-slate-700' : 'bg-slate-200'
                                            }`}>
                                                <User className="h-4 w-4" />
                                            </div>
                                            <div className="truncate text-sm">{member.name}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Chat Flow Section */}
                <div className="flex-1 flex flex-col relative bg-slate-50/30 dark:bg-slate-950/30">
                    {/* Chat Header */}
                    <div className={`p-4 border-b font-bold flex items-center ${isDark ? 'border-slate-800 text-white' : 'border-slate-200 text-slate-800 bg-white'}`}>
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                            <User className="h-4 w-4" />
                        </div>
                        {activeChatUser ? activeChatUser.name : 'Select a user to chat'}
                    </div>

                    {/* Chat Messages Log */}
                    <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                        {!activeChatUser && !isLoadingDirectory && (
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
                            // Safe String conversion to prevent number/string mismatch
                            const isMe = String(msg.sender_id) === String(currentUserId);
                            return (
                                <div key={msg.message_id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div
                                        className={`px-4 py-2.5 rounded-2xl max-w-[75%] shadow-sm text-sm ${
                                            isMe
                                                ? 'bg-blue-600 text-white rounded-tr-sm'
                                                : isDark ? 'bg-slate-800 text-slate-200 rounded-tl-sm' : 'bg-white border text-slate-800 rounded-tl-sm'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: msg.content }}
                                    />
                                </div>
                            );
                        })}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Mentions Dropdown */}
                    {showMentionDropdown && orgMembers.length > 0 && (
                        <div className={`absolute bottom-[110px] left-6 w-56 max-h-48 overflow-y-auto rounded-xl border shadow-xl z-50 overflow-hidden ${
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

                    {/* Emoji Picker Dropdown */}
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

                    {/* Chat Action Input Box Component */}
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
                                        <button
                                            onMouseDown={handleBoldClick}
                                            type="button"
                                            className={`p-1.5 rounded transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}
                                            title="Bold text"
                                        >
                                            <Bold className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                            type="button"
                                            className={`p-1.5 rounded transition-colors ${showEmojiPicker ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}
                                            title="Insert emoji"
                                        >
                                            <Smile className="h-4 w-4" />
                                        </button>
                                        <button
                                            onMouseDown={handleMentionClick}
                                            type="button"
                                            className={`p-1.5 rounded transition-colors ${showMentionDropdown ? 'text-blue-500 bg-blue-50 dark:bg-blue-900/30' : isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'}`}
                                            title="Mention someone"
                                        >
                                            <AtSign className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <button
                                        onClick={handleSend}
                                        type="button"
                                        className="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-full shadow-md transition-transform active:scale-95"
                                    >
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