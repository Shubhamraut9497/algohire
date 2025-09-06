import React, { useState, useEffect } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import OnlineUsers from './OnlineUsers';
import useSocket from '../../hooks/useSocket';

const CandidateMessaging = ({ 
  candidate, 
  isOpen, 
  onClose,
  className = '' 
}) => {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showOnlineUsers, setShowOnlineUsers] = useState(false);
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !candidate?._id || !isOpen) return;

    // Request online users when component mounts
    socket.emit('getOnlineUsers', { candidateId: candidate._id });

    // Listen for online users updates
    const handleOnlineUsers = ({ users }) => {
      setOnlineUsers(users);
    };

    const handleUserJoined = ({ userId, userName }) => {
      setOnlineUsers(prev => {
        const exists = prev.some(user => user.userId === userId);
        if (!exists) {
          return [...prev, { userId, userName }];
        }
        return prev;
      });
    };

    const handleUserLeft = ({ userId }) => {
      setOnlineUsers(prev => prev.filter(user => user.userId !== userId));
    };

    socket.on('onlineUsers', handleOnlineUsers);
    socket.on('userJoinedRoom', handleUserJoined);
    socket.on('userLeftRoom', handleUserLeft);

    return () => {
      socket.off('onlineUsers', handleOnlineUsers);
      socket.off('userJoinedRoom', handleUserJoined);
      socket.off('userLeftRoom', handleUserLeft);
    };
  }, [socket, candidate?._id, isOpen]);

  if (!isOpen || !candidate) return null;

  return (
    <div className={`fixed inset-0 z-50 overflow-hidden ${className}`}>
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative flex items-center justify-center min-h-screen p-4">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-96 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <h3 className="text-lg font-semibold text-gray-900">
                Discussion: {candidate.name}
              </h3>
              <span className="text-sm text-gray-500">
                {candidate.email}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Online users indicator */}
              <button
                onClick={() => setShowOnlineUsers(!showOnlineUsers)}
                className="flex items-center space-x-1 px-2 py-1 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                title="View online users"
              >
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{onlineUsers.length} online</span>
              </button>
              
              {/* Close button */}
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content area */}
          <div className="flex flex-1 overflow-hidden">
            {/* Messages area */}
            <div className="flex-1 flex flex-col">
              <MessageList 
                candidateId={candidate._id}
                className="flex-1"
              />
              
              {/* Message input */}
              <div className="p-4 border-t border-gray-200">
                <MessageInput candidateId={candidate._id} />
              </div>
            </div>

            {/* Online users sidebar */}
            {showOnlineUsers && (
              <div className="w-64 border-l border-gray-200 bg-gray-50">
                <OnlineUsers 
                  users={onlineUsers}
                  onClose={() => setShowOnlineUsers(false)}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateMessaging;
