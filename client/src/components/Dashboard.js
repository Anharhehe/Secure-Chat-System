import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../utils/authService';
import keyCache from '../crypto/keyCache';
import './Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      navigate('/login');
      return;
    }
    setUser(currentUser);
    setLoading(false);
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await authService.logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleNavigate = (path) => {
    console.log('Navigating to:', path);
    navigate(path);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="header-content">
          <h1>🔐 Secure Chat Dashboard</h1>
          <p>Welcome, {user?.username}!</p>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          Logout
        </button>
      </div>

      <div className="dashboard-content">
        <div 
          className="dashboard-card" 
          onClick={() => handleNavigate('/messaging')}
          style={{ cursor: 'pointer' }}
        >
          <h2>💬 Messages</h2>
          <p>Secure end-to-end encrypted messaging</p>
        </div>

        <div 
          className="dashboard-card" 
          onClick={() => handleNavigate('/file-sharing')}
          style={{ cursor: 'pointer' }}
        >
          <h2>📁 File Sharing</h2>
          <p>Securely share encrypted files</p>
        </div>

        <div 
          className="dashboard-card" 
          onClick={() => handleNavigate('/contacts')}
          style={{ cursor: 'pointer' }}
        >
          <h2>👥 Contacts</h2>
          <p>View people you've chatted with</p>
        </div>

        <div 
          className="dashboard-card" 
          onClick={() => handleNavigate('/settings')}
          style={{ cursor: 'pointer' }}
        >
          <h2>⚙️ Settings</h2>
          <p>Appearance, security and preferences</p>
        </div>
      </div>

      <div className="dashboard-footer">
        <p>User ID: {user?.id}</p>
        <p>Email: {user?.email}</p>
      </div>
    </div>
  );
};

export default Dashboard;
