import React, { useState, useEffect, useRef } from 'react';
import MessageItem from './MessageItem';
import TypingIndicator from './TypingIndicator';
import useSocket from '../../hooks/useSocket';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const MessageList = ({ candidateId, className = '' }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typingUsers, setTypingUsers] = useState(new Set());
  
  const messagesEndRef = useRef(null);
  const socket = useSocket();
  const { user } = useAuth();

  // Load messages
  useEffect(() => {
    const loadMessages = async () => {
      if (!candidateId) return;
      
      try {
        setLoading(true);
        const response = await api.get(`/messages?candidateId=${candidateId}`);
        setMessages(response.data);
        setError(null);
      } catch (err) {
        console.error('Error loading messages:', err);
        setError('Failed to load messages');
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
  }, [candidateId]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !candidateId) return;

    // Join candidate room
    socket.emit('joinCandidateRoom', { candidateId });

    // Listen for new messages
    const handleNewMessage = (message) => {
      setMessages(prev => [...prev, message]);
    };

    // Listen for message updates
    const handleMessageUpdated = (updatedMessage) => {
      setMessages(prev => 
        prev.map(msg => 
          msg._id === updatedMessage._id ? updatedMessage : msg
        )
      );
    };

    // Listen for message deletions
    const handleMessageDeleted = ({ messageId }) => {
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
    };

    // Listen for typing indicators
    const handleUserTyping = ({ userId, userName, isTyping }) => {
      if (userId !== user?._id) {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          if (isTyping) {
            newSet.add(userName);
          } else {
            newSet.delete(userName);
          }
          return newSet;
        });
      }
    };

    // Register event listeners
    socket.on('newMessage', handleNewMessage);
    socket.on('messageUpdated', handleMessageUpdated);
    socket.on('messageDeleted', handleMessageDeleted);
    socket.on('userTyping', handleUserTyping);

    // Cleanup
    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('messageUpdated', handleMessageUpdated);
      socket.off('messageDeleted', handleMessageDeleted);
      socket.off('userTyping', handleUserTyping);
      socket.emit('leaveCandidateRoom', { candidateId });
    };
  }, [socket, candidateId, user?._id]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleMessageUpdate = (messageId, newContent) => {
    if (socket) {
      socket.emit('updateMessage', { messageId, content: newContent });
    }
  };

  const handleMessageDelete = (messageId) => {
    if (socket) {
      socket.emit('deleteMessage', { messageId });
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center py-8 ${className}`}>
        <div className="flex items-center space-x-2 text-gray-600">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading messages...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600 mb-2">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="text-blue-600 hover:text-blue-800 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Messages container */}
      <div className="flex-1 overflow-y-auto space-y-3 p-4">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-lg font-medium mb-1">No messages yet</p>
            <p className="text-sm">Start a conversation about this candidate</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const showAuthor = !prevMessage || 
                prevMessage.author._id !== message.author._id ||
                new Date(message.createdAt) - new Date(prevMessage.createdAt) > 300000; // 5 minutes

              return (
                <MessageItem
                  key={message._id}
                  message={message}
                  showAuthor={showAuthor}
                  currentUserId={user?._id}
                  onUpdate={handleMessageUpdate}
                  onDelete={handleMessageDelete}
                />
              );
            })}
            
            {/* Typing indicator */}
            {typingUsers.size > 0 && (
              <TypingIndicator users={Array.from(typingUsers)} />
            )}
          </>
        )}
        
        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};

export default MessageList;
