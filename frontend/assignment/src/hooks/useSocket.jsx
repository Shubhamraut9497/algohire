import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const useSocket = () => {
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);
  const { token, user } = useAuth();

  useEffect(() => {
    if (token && user) {
      // Create socket connection
      const newSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
        auth: {
          token: token
        },
        transports: ['websocket', 'polling']
      });

      // Connection event handlers
      newSocket.on('connect', () => {
        console.log('Socket connected:', newSocket.id);
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
      });

      // Error handling
      newSocket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      socketRef.current = newSocket;
      setSocket(newSocket);

      // Cleanup on unmount
      return () => {
        console.log('Cleaning up socket connection');
        newSocket.disconnect();
        setSocket(null);
        socketRef.current = null;
      };
    } else {
      // Clean up socket if no auth
      if (socketRef.current) {
        socketRef.current.disconnect();
        setSocket(null);
        socketRef.current = null;
      }
    }
  }, [token, user]);

  // Return socket instance
  return socket;
};

export default useSocket;
