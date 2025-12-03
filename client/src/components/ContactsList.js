import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import './ContactsList.css';

const ContactsList = () => {
  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Load contacts
  useEffect(() => {
    const loadContacts = async () => {
      try {
        setIsLoading(true);
        const response = await api.get('/contacts');
        setContacts(response.data.data || []);
      } catch (err) {
        console.error('Error loading contacts:', err);
        setError('Failed to load contacts');
      } finally {
        setIsLoading(false);
      }
    };

    loadContacts();
  }, []);

  const handleChatWithContact = (contact) => {
    // Navigate to messaging with this contact
    navigate('/messaging', { state: { selectedContactId: contact._id } });
  };

  return (
    <div className="contacts-list-container">
      <div className="contacts-list-header">
        <h1>👥 My Contacts</h1>
        <p className="contacts-list-subtitle">People you've chatted with</p>
      </div>

      {error && <div className="contacts-list-error">{error}</div>}

      {isLoading ? (
        <div className="contacts-list-loading">Loading contacts...</div>
      ) : contacts.length === 0 ? (
        <div className="contacts-list-empty">
          <p>No contacts yet</p>
          <p className="empty-subtitle">Start chatting to add contacts!</p>
        </div>
      ) : (
        <div className="contacts-list-grid">
          {contacts.map((contact) => (
            <div key={contact._id} className="contact-card">
              <div className="contact-card-avatar">
                {contact.name?.charAt(0).toUpperCase() || contact.email?.charAt(0).toUpperCase()}
              </div>
              <div className="contact-card-info">
                <h3>{contact.name || contact.email}</h3>
                <p className="contact-card-email">{contact.email}</p>
                {contact.lastMessageAt && (
                  <p className="contact-card-last-message">
                    Last message: {new Date(contact.lastMessageAt).toLocaleDateString()}
                  </p>
                )}
              </div>
              <button
                className="btn-chat-contact"
                onClick={() => handleChatWithContact(contact)}
              >
                💬 Chat
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContactsList;
