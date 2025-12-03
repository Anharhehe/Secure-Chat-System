import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../utils/authService';
import './Settings.css';

const Settings = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Load user info
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
  }, []);

  // Load dark mode preference from localStorage
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
    applyTheme(savedDarkMode);
  }, []);

  const applyTheme = (isDark) => {
    const root = document.documentElement;
    if (isDark) {
      root.setAttribute('data-theme', 'dark');
      document.body.style.backgroundColor = '#1a1a1a';
    } else {
      root.setAttribute('data-theme', 'light');
      document.body.style.backgroundColor = '#ffffff';
    }
  };

  const handleDarkModeToggle = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode);
    applyTheme(newDarkMode);
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </button>
        <h1>⚙️ Settings</h1>
      </div>

      <div className="settings-content">
        {/* Appearance Section */}
        <div className="settings-section">
          <h2>🎨 Appearance</h2>
          <div className="settings-item">
            <div className="settings-item-info">
              <h3>Dark Mode</h3>
              <p>Toggle between light and dark theme</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="darkModeToggle"
                checked={darkMode}
                onChange={handleDarkModeToggle}
                className="toggle-checkbox"
              />
              <label htmlFor="darkModeToggle" className="toggle-label">
                <span className="toggle-inner"></span>
                <span className="toggle-switch-label">
                  {darkMode ? '🌙 Dark' : '☀️ Light'}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="settings-section">
          <h2>🔒 Security</h2>
          <div className="settings-item">
            <div className="settings-item-info">
              <h3>End-to-End Encryption</h3>
              <p>All messages are encrypted with AES-256-GCM</p>
            </div>
            <span className="status-badge active">✓ Enabled</span>
          </div>
        </div>

        {/* Account Section */}
        <div className="settings-section">
          <h2>👤 Account Information</h2>
          <div className="settings-item">
            <div className="settings-item-info">
              <h3>Username</h3>
              <p className="user-value">{user?.name || user?.username || 'N/A'}</p>
            </div>
          </div>
          <div className="settings-item">
            <div className="settings-item-info">
              <h3>Email</h3>
              <p className="user-value">{user?.email || 'N/A'}</p>
            </div>
          </div>
          <div className="settings-item">
            <div className="settings-item-info">
              <h3>User ID</h3>
              <p className="user-value user-id">{user?.id || 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
