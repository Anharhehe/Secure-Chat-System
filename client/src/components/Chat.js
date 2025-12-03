import React, { useState, useEffect, useRef } from 'react';
import socketService from '../utils/socketService';
import sessionManager from '../crypto/sessionManager';
import authService from '../utils/authService';
import api from '../utils/api';
import './Chat.css';

const Chat = ({ selectedUser }) => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionStatus, setSessionStatus] = useState('NONE');
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const currentUser = authService.getCurrentUser();

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load message history
  useEffect(() => {
    if (!selectedUser) return;

    const loadMessages = async () => {
      try {
        setIsLoading(true);
        const response = await api.get(`/messages/${selectedUser._id}`);
        setMessages(response.data.data.messages || []);
      } catch (err) {
        console.error('Error loading messages:', err);
        setError('Failed to load messages');
      } finally {
        setIsLoading(false);
      }
    };

    loadMessages();
  }, [selectedUser]);

  // Listen for incoming messages
  useEffect(() => {
    socketService.onMessageReceive(async (data) => {
      if (data.senderId !== selectedUser?._id) return;

      try {
        // Decrypt message
        const decrypted = await sessionManager.decryptMessageFromPeer(
          data.senderId,
          data
        );

        // Add to messages
        setMessages((prev) => [
          ...prev,
          {
            _id: Math.random(),
            senderId: data.senderId,
            ciphertext: data.ciphertext,
            iv: data.iv,
            sequenceNumber: data.sequenceNumber,
            timestamp: data.timestamp,
            status: 'DELIVERED',
            createdAt: new Date(),
            plaintext: decrypted.content,
          },
        ]);

        // Mark as delivered
        try {
          await api.put(`/messages/${data.messageId}/delivered`);
        } catch (err) {
          console.error('Error marking message as delivered:', err);
        }
      } catch (err) {
        console.error('Error decrypting message:', err);
        setError('Failed to decrypt message');
      }
    });

    return () => {
      socketService.removeListener('message:receive');
    };
  }, [selectedUser]);

  // Listen for typing indicators
  useEffect(() => {
    socketService.onTypingStart(({ senderId }) => {
      if (senderId === selectedUser?._id) {
        setIsTyping(true);
      }
    });

    socketService.onTypingStop(({ senderId }) => {
      if (senderId === selectedUser?._id) {
        setIsTyping(false);
      }
    });

    return () => {
      socketService.removeListener('typing:start');
      socketService.removeListener('typing:stop');
    };
  }, [selectedUser]);

  // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!inputValue.trim()) return;
    if (!selectedUser) {
      setError('No user selected');
      return;
    }

    // Check if session exists
    if (!sessionManager.hasSession(selectedUser._id)) {
      setError('No session established. Please initiate key exchange first.');
      return;
    }

    try {
      setIsLoading(true);

      // Encrypt message
      const encryptedPacket = await sessionManager.encryptMessageForPeer(
        selectedUser._id,
        inputValue,
        currentUser.id,
        selectedUser._id
      );

      // Send via socket
      socketService.sendMessage(
        selectedUser._id,
        encryptedPacket.ciphertext,
        encryptedPacket.iv,
        encryptedPacket.authTag,
        encryptedPacket.sequenceNumber,
        encryptedPacket.timestamp
      );

      // Also store on server
      await api.post('/messages', {
        recipientId: selectedUser._id,
        ciphertext: encryptedPacket.ciphertext,
        iv: encryptedPacket.iv,
        authTag: encryptedPacket.authTag,
        sequenceNumber: encryptedPacket.sequenceNumber,
        timestamp: encryptedPacket.timestamp,
      });

      // Add contact if not already added
      try {
        await api.post('/contacts', { contactId: selectedUser._id });
      } catch (err) {
        // Contact might already exist, ignore error
        console.log('Contact already exists or error adding contact:', err.message);
      }

      // Add to local messages
      setMessages((prev) => [
        ...prev,
        {
          _id: Math.random(),
          senderId: currentUser.id,
          ciphertext: encryptedPacket.ciphertext,
          iv: encryptedPacket.iv,
          sequenceNumber: encryptedPacket.sequenceNumber,
          timestamp: encryptedPacket.timestamp,
          status: 'SENT',
          createdAt: new Date(),
          plaintext: inputValue,
        },
      ]);

      setInputValue('');
      setError(null);
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle typing
  const handleTyping = () => {
    if (!selectedUser) return;

    socketService.sendTypingStart(selectedUser._id);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketService.sendTypingStop(selectedUser._id);
    }, 1000);
  };

  // Check if session exists
  useEffect(() => {
    if (selectedUser && sessionManager.hasSession(selectedUser._id)) {
      setSessionStatus('ESTABLISHED');
    } else {
      setSessionStatus('NONE');
    }
  }, [selectedUser]);

  // Initiate key exchange
  const handleInitiateKeyExchange = async () => {
    if (!selectedUser) return;

    try {
      setIsLoading(true);
      console.log('🔐 Initiating key exchange with', selectedUser._id);
      
      // Send session request instead of direct key exchange
      await api.post('/session-requests', {
        recipientId: selectedUser._id,
        message: 'Wants to start an encrypted chat session',
      });

      setError(null);
      alert('✅ Session request sent! Waiting for acceptance...');
    } catch (err) {
      console.error('Error sending session request:', err);
      const errorMsg = err.response?.data?.message || err.message;
      
      // Check if it's a "request already exists" scenario
      if (errorMsg.includes('already') || errorMsg.includes('exists')) {
        setError('📬 Request already pending. Check your session requests or wait for response.');
      } else {
        setError('Failed to send session request: ' + errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!selectedUser) {
    return (
      <div className="chat-container">
        <div className="chat-empty">
          <p>👋 Welcome to Secure Chat</p>
          <p>Select a contact from the left to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          <h2>{selectedUser.name || selectedUser.email}</h2>
          <p className="chat-status">
            {sessionManager.hasSession(selectedUser._id) ? (
              <span className="status-online">🔐 Encrypted Session Active</span>
            ) : (
              <span className="status-offline">⚠️ No Session</span>
            )}
          </p>
        </div>
        {!sessionManager.hasSession(selectedUser._id) && (
          <button
            className="btn-initiate-session"
            onClick={handleInitiateKeyExchange}
            disabled={isLoading}
          >
            {isLoading ? 'Sending Request...' : '📬 Send Chat Request'}
          </button>
        )}
      </div>

      {/* Error message */}
      {error && <div className="chat-error">{error}</div>}

      {/* Messages */}
      <div className="chat-messages">
        {isLoading && messages.length === 0 ? (
          <div className="chat-loading">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-messages">No messages yet</div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              className={`message ${msg.senderId === currentUser.id ? 'sent' : 'received'}`}
            >
              <div className="message-content">
                <p>{msg.plaintext || '[Encrypted message]'}</p>
                <span className="message-time">
                  {new Date(msg.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <span className={`message-status ${msg.status.toLowerCase()}`}>
                {msg.status}
              </span>
            </div>
          ))
        )}

        {isTyping && (
          <div className="message received typing">
            <div className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {sessionManager.hasSession(selectedUser._id) ? (
        <form className="chat-input-form" onSubmit={handleSendMessage}>
          <input
            type="text"
            className="chat-input"
            placeholder="Type a message..."
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              handleTyping();
            }}
            disabled={isLoading}
          />
          <button
            type="submit"
            className="btn-send"
            disabled={isLoading || !inputValue.trim()}
          >
            {isLoading ? '...' : 'Send'}
          </button>
        </form>
      ) : (
        <div className="chat-input-disabled">
          <p>⚠️ Establish encrypted session to send messages</p>
        </div>
      )}
    </div>
  );
};

export default Chat;
