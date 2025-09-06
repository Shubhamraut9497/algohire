import React, { useState, useRef, useEffect } from 'react';
import useSocket from '../../hooks/useSocket';
import api from '../../services/api';

const MessageInput = ({ candidateId, onMessageSent }) => {
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showUserSuggestions, setShowUserSuggestions] = useState(false);
  const [userSuggestions, setUserSuggestions] = useState([]);
  const [currentMention, setCurrentMention] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);
  
  const textareaRef = useRef(null);
  const socket = useSocket();
  const typingTimeoutRef = useRef(null);

  // Handle typing indicators
  useEffect(() => {
    if (socket && candidateId) {
      const handleTyping = (isCurrentlyTyping) => {
        socket.emit('typing', { candidateId, isTyping: isCurrentlyTyping });
      };

      if (content.length > 0) {
        handleTyping(true);
        
        // Clear existing timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        
        // Set timeout to stop typing indicator
        typingTimeoutRef.current = setTimeout(() => {
          handleTyping(false);
        }, 1000);
      } else {
        handleTyping(false);
      }

      return () => {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        handleTyping(false);
      };
    }
  }, [content, socket, candidateId]);

  // Handle @mention detection and user suggestions
  useEffect(() => {
    const handleMentionSearch = async () => {
      if (currentMention && currentMention.length > 0) {
        try {
          const response = await api.get(`/messages/users/search?q=${currentMention}`);
          setUserSuggestions(response.data);
          setShowUserSuggestions(true);
        } catch (error) {
          console.error('Error searching users:', error);
          setUserSuggestions([]);
        }
      } else {
        setShowUserSuggestions(false);
        setUserSuggestions([]);
      }
    };

    const debounceTimer = setTimeout(handleMentionSearch, 300);
    return () => clearTimeout(debounceTimer);
  }, [currentMention]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    const position = e.target.selectionStart;
    
    setContent(value);
    setCursorPosition(position);

    // Check for @mention
    const beforeCursor = value.substring(0, position);
    const mentionMatch = beforeCursor.match(/@(\w*)$/);
    
    if (mentionMatch) {
      setCurrentMention(mentionMatch[1]);
    } else {
      setCurrentMention('');
      setShowUserSuggestions(false);
    }
  };

  const insertMention = (user) => {
    const beforeCursor = content.substring(0, cursorPosition);
    const afterCursor = content.substring(cursorPosition);
    
    // Find the start of the current mention
    const mentionStart = beforeCursor.lastIndexOf('@');
    const beforeMention = beforeCursor.substring(0, mentionStart);
    
    const newContent = `${beforeMention}@${user.name} ${afterCursor}`;
    setContent(newContent);
    setShowUserSuggestions(false);
    setCurrentMention('');
    
    // Focus back to textarea and set cursor position
    setTimeout(() => {
      textareaRef.current?.focus();
      const newPosition = beforeMention.length + user.name.length + 2;
      textareaRef.current?.setSelectionRange(newPosition, newPosition);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!content.trim() || isSubmitting) return;

    setIsSubmitting(true);
    
    try {
      const response = await api.post('/messages', {
        candidateId,
        content: content.trim()
      });

      setContent('');
      setShowUserSuggestions(false);
      setCurrentMention('');
      
      if (onMessageSent) {
        onMessageSent(response.data);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSubmitting(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    } else if (e.key === 'Escape') {
      setShowUserSuggestions(false);
      setCurrentMention('');
    }
  };

  return (
    <div className="relative">
      {/* User suggestions dropdown */}
      {showUserSuggestions && userSuggestions.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto z-10">
          {userSuggestions.map((user) => (
            <button
              key={user._id}
              type="button"
              className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center space-x-2 border-b border-gray-100 last:border-b-0"
              onClick={() => insertMention(user)}
            >
              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                <div className="text-xs text-gray-500">{user.email}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-end space-x-2">
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onClick={(e) => setCursorPosition(e.target.selectionStart)}
            placeholder="Type a message... Use @username to mention someone"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            rows="3"
            disabled={isSubmitting}
          />
          <div className="mt-1 text-xs text-gray-500">
            Press Enter to send, Shift+Enter for new line
          </div>
        </div>
        
        <button
          type="submit"
          disabled={!content.trim() || isSubmitting}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          {isSubmitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          )}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
