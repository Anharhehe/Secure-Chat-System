import React, { useState, useEffect } from 'react';
import socketService from '../utils/socketService';
import api from '../utils/api';
import './SessionRequests.css';

const SessionRequests = ({ onSessionAccepted, selectedUser }) => {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load pending requests
  useEffect(() => {
    const loadRequests = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/session-requests/pending');
        setRequests(response.data.data || []);
      } catch (err) {
        console.error('Error loading requests:', err);
        setError('Failed to load session requests');
      } finally {
        setIsLoading(false);
      }
    };

    loadRequests();
  }, []);

  // Listen for new session requests
  useEffect(() => {
    socketService.socket?.on('sessionRequest:new', (data) => {
      console.log('📬 New session request:', data);
      setRequests((prev) => [
        {
          _id: data.requestId,
          senderId: { _id: data.senderId, name: data.senderName },
          message: data.message,
          createdAt: data.timestamp,
          status: 'PENDING',
        },
        ...prev,
      ]);
    });

    socketService.socket?.on('sessionRequest:accepted', (data) => {
      console.log('✅ Session request accepted:', data);
      if (onSessionAccepted) {
        onSessionAccepted(data.recipientId);
      }
    });

    socketService.socket?.on('sessionRequest:rejected', (data) => {
      console.log('❌ Session request rejected:', data);
      setRequests((prev) =>
        prev.filter((req) => req._id !== data.requestId)
      );
    });

    return () => {
      socketService.socket?.off('sessionRequest:new');
      socketService.socket?.off('sessionRequest:accepted');
      socketService.socket?.off('sessionRequest:rejected');
    };
  }, [onSessionAccepted]);

  // Accept request
  const handleAccept = async (requestId, senderId) => {
    try {
      setIsLoading(true);
      await api.put(`/session-requests/${requestId}/accept`);

      // Remove from list
      setRequests((prev) => prev.filter((req) => req._id !== requestId));

      // Trigger session establishment
      if (onSessionAccepted) {
        onSessionAccepted(senderId);
      }

      console.log('✅ Session request accepted');
    } catch (err) {
      console.error('Error accepting request:', err);
      setError('Failed to accept request');
    } finally {
      setIsLoading(false);
    }
  };

  // Reject request
  const handleReject = async (requestId) => {
    try {
      setIsLoading(true);
      await api.put(`/session-requests/${requestId}/reject`);

      // Remove from list
      setRequests((prev) => prev.filter((req) => req._id !== requestId));

      console.log('❌ Session request rejected');
    } catch (err) {
      console.error('Error rejecting request:', err);
      setError('Failed to reject request');
    } finally {
      setIsLoading(false);
    }
  };

  if (requests.length === 0) {
    return null;
  }

  return (
    <div className="session-requests-container">
      <div className="session-requests-header">
        <h3>📬 Session Requests ({requests.length})</h3>
      </div>

      {error && <div className="session-requests-error">{error}</div>}

      <div className="session-requests-list">
        {requests.map((request) => (
          <div key={request._id} className="session-request-item">
            <div className="request-info">
              <p className="request-from">
                <strong>{request.senderId.name || 'Unknown User'}</strong>
              </p>
              <p className="request-message">{request.message}</p>
              <p className="request-time">
                {new Date(request.createdAt).toLocaleTimeString()}
              </p>
            </div>

            <div className="request-actions">
              <button
                className="btn-accept"
                onClick={() => handleAccept(request._id, request.senderId._id)}
                disabled={isLoading}
              >
                ✓ Accept
              </button>
              <button
                className="btn-reject"
                onClick={() => handleReject(request._id)}
                disabled={isLoading}
              >
                ✕ Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SessionRequests;
