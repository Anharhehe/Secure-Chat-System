import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiShare2, FiTrash2, FiDownload } from 'react-icons/fi';
import api from '../utils/api';
import authService from '../utils/authService';
import fileUploadService from '../services/fileUploadService';
import './FileSharing.css';

const FileSharing = () => {
  const [files, setFiles] = useState([]);
  const [sharedFiles, setSharedFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareFileId, setShareFileId] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  // Load files on mount
  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      const userFilesRes = await api.get('/files/my-files');
      const sharedFilesRes = await api.get('/files/shared-with-me');
      
      // Ensure files is always an array
      const userFiles = Array.isArray(userFilesRes.data) ? userFilesRes.data : [];
      const sharedFilesData = Array.isArray(sharedFilesRes.data) ? sharedFilesRes.data : [];
      
      setFiles(userFiles);
      setSharedFiles(sharedFilesData);
      setError('');
      
      console.log('User files:', userFiles);
      console.log('Shared files:', sharedFilesData);
    } catch (err) {
      setError('Failed to load files');
      console.error('Error loading files:', err);
      setFiles([]);
      setSharedFiles([]);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    try {
      setIsUploading(true);
      setError('');
      setSuccess('');

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', selectedFile);

      // Upload file
      try {
        const response = await api.post('/files/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          },
        });

        setSuccess(`File "${selectedFile.name}" uploaded successfully!`);
        
        // Reload files
        await loadFiles();
        setSelectedFile(null);
        setUploadProgress(0);
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } catch (uploadErr) {
        if (uploadErr.response?.status === 404) {
          setError('File upload endpoint not available. Please ensure backend is running.');
        } else {
          setError(`Upload failed: ${uploadErr.response?.data?.error || uploadErr.message}`);
        }
        console.error('Upload error:', uploadErr);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      setIsDownloading(true);
      setError('');

      // Download file
      const response = await api.get(`/files/${file._id}/download`, {
        responseType: 'blob',
        onDownloadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setDownloadProgress(progress);
        },
      });

      // Extract encryption metadata from headers
      const iv = response.headers['x-file-iv'];
      const authTag = response.headers['x-file-auth-tag'];
      const fileName = response.headers['x-file-name'];

      console.log('File metadata received:', {
        iv: iv ? 'present' : 'missing',
        authTag: authTag ? 'present' : 'missing',
        fileName,
      });

      // Create download link
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || file.originalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess(`File "${fileName || file.originalName}" downloaded successfully!`);
      setDownloadProgress(0);
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (downloadErr) {
      if (downloadErr.response?.status === 404) {
        setError('Download endpoint not available. Please ensure backend is running.');
      } else {
        setError(`Download failed: ${downloadErr.response?.data?.error || downloadErr.message}`);
      }
      console.error('Download error:', downloadErr);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async (fileId) => {
    if (window.confirm('Are you sure you want to delete this file?')) {
      try {
        await api.delete(`/files/${fileId}`);
        setSuccess('File deleted successfully!');
        await loadFiles();
        setTimeout(() => setSuccess(''), 3000);
      } catch (err) {
        setError(`Delete failed: ${err.response?.data?.error || err.message}`);
        console.error(err);
      }
    }
  };

  const loadContacts = async () => {
    try {
      setIsLoadingContacts(true);
      console.log('Fetching contacts...');
      
      const response = await api.get('/contacts');
      console.log('Contacts API response:', response);
      
      // Handle nested response structure
      let contactsList = [];
      if (response.data && response.data.data) {
        // If response is { data: [...], success: true }
        contactsList = Array.isArray(response.data.data) ? response.data.data : [];
      } else if (Array.isArray(response.data)) {
        // If response is directly an array
        contactsList = response.data;
      }
      
      console.log('Processed contacts:', contactsList);
      setContacts(contactsList);
      setIsLoadingContacts(false);
    } catch (err) {
      console.error('Error loading contacts:', err);
      setContacts([]);
      setIsLoadingContacts(false);
    }
  };

  const openShareModal = (fileId) => {
    console.log('Opening share modal for file:', fileId);
    setShareFileId(fileId);
    setSelectedContact(null);
    setError(''); // Clear any previous errors
    setShowShareModal(true);
    
    // Load contacts immediately
    setTimeout(() => {
      loadContacts();
    }, 100);
  };

  const handleShareFile = async () => {
    if (!selectedContact) {
      setError('Please select a contact');
      return;
    }

    try {
      console.log('Sharing file with:', selectedContact);
      setError('');
      await api.post(`/files/${shareFileId}/share`, {
        userId: selectedContact._id,
      });

      setSuccess(`File shared with ${selectedContact.name || selectedContact.email}!`);
      
      // Reload files
      await loadFiles();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(`Share failed: ${err.response?.data?.error || err.message}`);
      console.error('Share error:', err);
      
      // Show error for 3 seconds then close
      setTimeout(() => {
        setError('');
      }, 3000);
    } finally {
      // Close modal and reset state regardless of success or failure
      setShowShareModal(false);
      setSelectedContact(null);
      setShareFileId(null);
      setContacts([]);
    }
  };


  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="file-sharing-container">
      <div className="file-sharing-header">
        <button className="btn-back" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </button>
        <h1>📁 File Sharing</h1>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="file-sharing-content">
        {/* Upload Section */}
        <div className="file-section">
          <h2>📤 Upload File</h2>
          
          <div className="upload-area">
            <input
              type="file"
              id="fileInput"
              onChange={handleFileSelect}
              disabled={isUploading}
              style={{ display: 'none' }}
            />
            <label htmlFor="fileInput" className="file-input-label">
              {selectedFile ? (
                <>
                  <span className="file-icon">📄</span>
                  <span className="file-name">{selectedFile.name}</span>
                  <span className="file-size">({formatFileSize(selectedFile.size)})</span>
                </>
              ) : (
                <>
                  <span className="upload-icon">📁</span>
                  <span>Click to select file</span>
                </>
              )}
            </label>
          </div>

          {uploadProgress > 0 && (
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }}>
                {uploadProgress}%
              </div>
            </div>
          )}

          <button
            className="btn-upload"
            onClick={handleUpload}
            disabled={isUploading || !selectedFile}
          >
            {isUploading ? `Uploading... ${uploadProgress}%` : '🚀 Upload File'}
          </button>
        </div>

        {/* My Files Section */}
        <div className="file-section">
          <h2>📂 My Files</h2>
          
          {files.length === 0 ? (
            <p className="empty-message">No files uploaded yet</p>
          ) : (
            <div className="files-list">
              {files.map(file => (
                <div key={file._id} className="file-item">
                  <div className="file-info">
                    <span className="file-icon">📄</span>
                    <div className="file-details">
                      <p className="file-name">{file.originalName}</p>
                      <p className="file-meta">
                        {formatFileSize(file.fileSize)} • {formatDate(file.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="file-actions">
                    <span className={`status-badge ${file.uploadStatus}`}>
                      {file.uploadStatus}
                    </span>
                    <button
                      className="btn-share"
                      onClick={() => openShareModal(file._id)}
                      title="Share file"
                    >
                      <FiShare2 size={16} />
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(file._id)}
                      title="Delete file"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shared Files Section */}
        <div className="file-section">
          <h2>📥 Files Shared With Me</h2>
          
          {sharedFiles.length === 0 ? (
            <p className="empty-message">No files shared with you yet</p>
          ) : (
            <div className="files-list">
              {sharedFiles.map(file => (
                <div key={file._id} className="file-item">
                  <div className="file-info">
                    <span className="file-icon">📄</span>
                    <div className="file-details">
                      <p className="file-name">{file.originalName}</p>
                      <p className="file-meta">
                        {formatFileSize(file.fileSize)} • {formatDate(file.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="file-actions">
                    {downloadProgress > 0 && (
                      <div className="download-progress">{downloadProgress}%</div>
                    )}
                    <button
                      className="btn-download"
                      onClick={() => handleDownload(file)}
                      disabled={isDownloading}
                      title="Download file"
                    >
                      <FiDownload size={16} /> {isDownloading ? 'Downloading...' : 'Download'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Share Modal - OUTSIDE content div to avoid overflow issues */}
      {showShareModal && (
        <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Share File</h2>
              <button
                className="modal-close"
                onClick={() => setShowShareModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <p className="modal-subtitle">Select a contact to share with:</p>
              
              {/* Debug info */}
              {process.env.NODE_ENV === 'development' && (
                <div style={{ fontSize: '10px', color: '#999', marginBottom: '10px' }}>
                  Contacts: {contacts.length} | Loading: {isLoadingContacts ? 'yes' : 'no'}
                </div>
              )}

              {contacts.length > 0 ? (
                <div className="contacts-list">
                  {contacts.map((contact) => (
                    <div
                      key={contact._id}
                      className={`contact-item ${
                        selectedContact?._id === contact._id ? 'selected' : ''
                      }`}
                      onClick={() => setSelectedContact(contact)}
                    >
                      <div className="contact-info">
                        <p className="contact-name">
                          {contact.name || contact.username}
                        </p>
                        <p className="contact-email">{contact.email}</p>
                      </div>
                      {selectedContact?._id === contact._id && (
                        <div className="checkmark">✓</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : isLoadingContacts ? (
                <div className="loading">Loading contacts...</div>
              ) : (
                <div className="empty-message">
                  No contacts found. Start a chat to add contacts.
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn-cancel"
                onClick={() => setShowShareModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn-send"
                onClick={handleShareFile}
                disabled={!selectedContact}
              >
                Share File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileSharing;
