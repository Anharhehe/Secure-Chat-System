# Secure Communication System

A secure end-to-end encrypted messaging and file sharing system with MITM protection and replay attack prevention.

## Features

- 🔐 End-to-End Encryption (E2EE) for messages and files
- 🔑 Secure key generation and storage using Web Crypto API
- 🤝 Custom key exchange protocol with ECDH and digital signatures
- 🛡️ Protection against MITM and replay attacks
- 📝 Secure file sharing with chunked encryption
- 🔍 Security logging and monitoring
- 📊 Threat modeling using STRIDE methodology

## Tech Stack

### Frontend
- React.js
- Web Crypto API (SubtleCrypto)
- IndexedDB for secure key storage
- Axios for HTTP requests
- Socket.io for real-time communication

### Backend
- Node.js + Express
- MongoDB for metadata storage
- JWT for session management
- Winston for logging

## Getting Started

### Prerequisites
- Node.js (v16+)
- npm (v8+)
- MongoDB (v5+)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   # Install server dependencies
   cd server
   npm install
   
   # Install client dependencies
   cd ../client
   npm install
   ```

3. Set up environment variables:
   - Create `.env` files in both `client` and `server` directories
   - See `.env.example` in each directory for required variables

4. Start the development servers:
   ```bash
   # In server directory
   npm run dev
   
   # In client directory (new terminal)
   cd ../client
   npm start
   ```

## Project Structure

```
secure-comm/
├── client/                 # React frontend
│   ├── public/            # Static files
│   └── src/               # Source files
│       ├── components/    # React components
│       ├── crypto/        # Cryptographic operations
│       ├── utils/         # Utility functions
│       └── App.js         # Main App component
│
├── server/                # Node.js backend
│   ├── config/           # Configuration files
│   ├── middleware/       # Express middleware
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   └── src/              # Source files
│
└── docs/                 # Documentation
    ├── architecture/     # System architecture
    ├── protocol/        # Protocol specifications
    └── threats/         # Threat models
```

## Security Features

- **End-to-End Encryption**: All messages and files are encrypted before leaving the client
- **Forward Secrecy**: Ephemeral keys for each session
- **MITM Protection**: Digital signatures for key exchange
- **Replay Attack Prevention**: Nonces, timestamps, and sequence numbers
- **Secure Storage**: Private keys never leave the client
- **Audit Logging**: Comprehensive security event logging

## License

[MIT](LICENSE)
