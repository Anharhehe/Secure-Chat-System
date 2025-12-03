import React, { useState, useEffect } from 'react';
import socketService from '../utils/socketService';
import api from '../utils/api';
import './Contacts.css';

const Contacts = ({ onSelectUser, selectedUser, onSendSessionRequest }) => {
  const [users, setUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sendingRequestFor, setSendingRequestFor] = useState(null);

  // Load all users
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/users');
        setUsers(response.data.data || []);
      } catch (err) {
        console.error('Error loading users:', err);
        setError('Failed to load users');
      } finally {
        setIsLoading(false);
      }
    };

    loadUsers();
  }, []);

  // Listen for user online/offline
  useEffect(() => {
    socketService.onUserOnline(({ userId }) => {
      setOnlineUsers((prev) => new Set([...prev, userId]));
    });

    socketService.onUserOffline(({ userId }) => {
      setOnlineUsers((prev) => {
        const updated = new Set(prev);
        updated.delete(userId);
        return updated;
      });
    });

    return () => {
      socketService.removeListener('user:online');
      socketService.removeListener('user:offline');
    };
  }, []);

  const handleSendSessionRequest = async (userId) => {
    try {
      setSendingRequestFor(userId);
      await api.post('/session-requests', {
        recipientId: userId,
        message: 'Wants to start an encrypted chat session',
      });

      if (onSendSessionRequest) {
        onSendSessionRequest(userId);
      }

      console.log('✅ Session request sent');
    } catch (err) {
      console.error('Error sending request:', err);
      alert('Failed to send session request');
    } finally {
      setSendingRequestFor(null);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="contacts-container">
      {/* Header */}
      <div className="contacts-header">
        <h2>Contacts</h2>
        <p className="contacts-count">{users.length} users</p>
      </div>

      {/* Error */}
      {error && <div className="contacts-error">{error}</div>}

      {/* Search */}
      <div className="contacts-search">
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Users list */}
      <div className="contacts-list">
        {isLoading ? (
          <div className="contacts-loading">Loading users...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="contacts-empty">No users found</div>
        ) : (
          filteredUsers.map((user) => (
            <div key={user._id} className="contact-item-wrapper">
              <div
                className={`contact-item ${selectedUser?._id === user._id ? 'selected' : ''}`}
                onClick={() => onSelectUser(user)}
              >
                <div className="contact-avatar">
                  {user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
                </div>
                <div className="contact-info">
                  <p className="contact-name">{user.name || user.email}</p>
                  <p className="contact-email">{user.email}</p>
                </div>
                <div className={`contact-status ${onlineUsers.has(user._id) ? 'online' : 'offline'}`}>
                  <span className="status-dot"></span>
                  <span className="status-text">
                    {onlineUsers.has(user._id) ? 'Online' : 'Offline'}
                  </span>
                </div>
              </div>
              <button
                className="btn-send-request"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSendSessionRequest(user._id);
                }}
                disabled={sendingRequestFor === user._id}
                title="Send session request"
              >
                {sendingRequestFor === user._id ? '...' : '💬'}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Contacts;
