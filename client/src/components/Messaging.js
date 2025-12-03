import React, { useState, useEffect } from 'react';
import socketService from '../utils/socketService';
import sessionManager from '../crypto/sessionManager';
import authService from '../utils/authService';
import api from '../utils/api';
import Chat from './Chat';
import Contacts from './Contacts';
import SessionRequests from './SessionRequests';
import './Messaging.css';

const Messaging = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const currentUser = authService.getCurrentUser();

  // Initialize socket connection
  useEffect(() => {
    const initializeSocket = async () => {
      try {
        const serverUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';
        await socketService.connect(serverUrl);
        setIsConnected(true);

        // Join as user
        socketService.joinAsUser(currentUser.id);

        // Update presence
        socketService.updatePresence('online');
      } catch (err) {
        console.error('Error connecting to socket:', err);
        setError('Failed to connect to server');
        setIsConnected(false);
      }
    };

    initializeSocket();

    return () => {
      socketService.updatePresence('offline');
      socketService.disconnect();
    };
  }, [currentUser.id]);

  const handleSessionAccepted = async (peerId) => {
    try {
      // Automatically establish session when request is accepted
      await sessionManager.establishSession(peerId, currentUser.id);
      console.log('✅ Session established with', peerId);
      
      // Save contact to database (both users add each other)
      try {
        await api.post('/contacts', { contactId: peerId });
        console.log('✅ Contact saved');
      } catch (err) {
        console.error('Error saving contact:', err);
      }
    } catch (err) {
      console.error('Error establishing session:', err);
      setError('Failed to establish session');
    }
  };

  return (
    <div className="messaging-container" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Connection status */}
      {!isConnected && (
        <div className="connection-banner">
          <span className="status-indicator offline"></span>
          <span>Connecting to server...</span>
        </div>
      )}

      {isConnected && (
        <div className="connection-banner connected">
          <span className="status-indicator online"></span>
          <span>Connected</span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Session Requests */}
      <SessionRequests 
        onSessionAccepted={handleSessionAccepted}
        selectedUser={selectedUser}
      />

      {/* Main layout */}
      <div className="messaging-layout" style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Sidebar - Contacts */}
        <div className="messaging-sidebar" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <Contacts 
            onSelectUser={setSelectedUser} 
            selectedUser={selectedUser}
            onSendSessionRequest={(userId) => {
              setSelectedUser(null);
              console.log('Session request sent to', userId);
            }}
          />
        </div>

        {/* Main - Chat */}
        <div className="messaging-main" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <Chat selectedUser={selectedUser} />
        </div>
      </div>
    </div>
  );
};

export default Messaging;
