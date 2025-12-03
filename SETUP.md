# Secure Communication System - Setup Guide

## Phase 1: Foundation & Authentication

This guide will help you set up the secure communication system with authentication and HTTPS support.

### Prerequisites

- Node.js (v16+)
- npm (v8+)
- MongoDB (v5+) or MongoDB Atlas account
- OpenSSL (for generating self-signed certificates)

### Step 1: Clone and Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Step 2: Configure Environment Variables

#### Server Configuration

Create `.env` file in the `server` directory:

```bash
# Copy the example file
cp .env.example .env
```

Edit `.env` with your configuration:

```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/secure-comm
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=30d
JWT_COOKIE_EXPIRE=30
CLIENT_URL=https://localhost:3000
MAX_FILE_UPLOAD=10000000
FILE_UPLOAD_PATH=./uploads
LOG_LEVEL=info
```

#### Client Configuration

Create `.env` file in the `client` directory:

```bash
# Copy the example file
cp .env.example .env
```

Edit `.env`:

```
REACT_APP_API_URL=https://localhost:5000/api
REACT_APP_SOCKET_URL=https://localhost:5000
```

### Step 3: Set Up MongoDB

#### Option A: Local MongoDB

```bash
# On Windows, start MongoDB service
net start MongoDB

# Or if using MongoDB Community Edition
mongod
```

#### Option B: MongoDB Atlas (Cloud)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a cluster
4. Get your connection string
5. Update `MONGO_URI` in `.env`

### Step 4: Generate Self-Signed SSL Certificates for HTTPS

For local development, we'll create self-signed certificates:

```bash
# Create a certs directory
mkdir certs
cd certs

# Generate private key
openssl genrsa -out server.key 2048

# Generate certificate
openssl req -new -x509 -key server.key -out server.crt -days 365 -subj "/CN=localhost"

# For Windows (if OpenSSL is not available):
# Use Git Bash or install OpenSSL separately
```

**On Windows without OpenSSL:**

Use this Node.js script to generate certificates:

```bash
cd server
node scripts/generate-certs.js
```

Create `server/scripts/generate-certs.js`:

```javascript
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const certsDir = path.join(__dirname, '../certs');

if (!fs.existsSync(certsDir)) {
  fs.mkdirSync(certsDir, { recursive: true });
}

try {
  console.log('Generating SSL certificates...');
  
  // Generate private key
  execSync(`openssl genrsa -out ${path.join(certsDir, 'server.key')} 2048`);
  
  // Generate certificate
  execSync(`openssl req -new -x509 -key ${path.join(certsDir, 'server.key')} -out ${path.join(certsDir, 'server.crt')} -days 365 -subj "/CN=localhost"`);
  
  console.log('✓ SSL certificates generated successfully');
  console.log(`  - Private key: ${path.join(certsDir, 'server.key')}`);
  console.log(`  - Certificate: ${path.join(certsDir, 'server.crt')}`);
} catch (error) {
  console.error('Error generating certificates:', error.message);
  process.exit(1);
}
```

### Step 5: Update Server to Use HTTPS

Update `server/src/app.js`:

```javascript
const https = require('https');
const fs = require('fs');
const path = require('path');

// ... existing imports ...

// Load SSL certificates
const certPath = path.join(__dirname, '../certs/server.crt');
const keyPath = path.join(__dirname, '../certs/server.key');

let httpsServer;
if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
  const options = {
    cert: fs.readFileSync(certPath),
    key: fs.readFileSync(keyPath)
  };
  httpsServer = https.createServer(options, app);
} else {
  httpsServer = httpServer;
}

// In startServer function:
httpsServer.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
```

### Step 6: Start the Development Servers

#### Terminal 1: Start MongoDB

```bash
# If using local MongoDB
mongod
```

#### Terminal 2: Start Backend Server

```bash
cd server
npm run dev
```

Expected output:
```
Server running in development mode on port 5000
MongoDB connected successfully
```

#### Terminal 3: Start Frontend

```bash
cd client
npm start
```

The app will open at `https://localhost:3000`

### Step 7: Test the Authentication System

1. **Register a new account:**
   - Go to https://localhost:3000/register
   - Fill in username, email, and password
   - Click "Sign Up"

2. **Login:**
   - Go to https://localhost:3000/login
   - Enter your credentials
   - Click "Login"

3. **View Dashboard:**
   - After successful login, you'll see the dashboard

### Step 8: View Authentication Logs

#### Via API

```bash
# Get all auth logs
curl -X GET https://localhost:5000/api/auth/logs \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"

# Filter by action
curl -X GET "https://localhost:5000/api/auth/logs?action=LOGIN_SUCCESS" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Via MongoDB

```bash
# Connect to MongoDB
mongo

# Use the database
use secure-comm

# View auth logs
db.authlogs.find().pretty()

# View users
db.users.find().pretty()
```

### Troubleshooting

#### Certificate Issues

If you get certificate warnings:
- This is normal for self-signed certificates in development
- In Chrome: Click "Advanced" → "Proceed to localhost"
- In Firefox: Click "Advanced" → "Accept the Risk and Continue"

#### MongoDB Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

Solution:
- Make sure MongoDB is running
- Check your `MONGO_URI` in `.env`
- Verify MongoDB is listening on the correct port

#### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::5000
```

Solution:
```bash
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process
taskkill /PID <PID> /F
```

#### CORS Issues

If you get CORS errors:
- Make sure `CLIENT_URL` in server `.env` matches your client URL
- For HTTPS, use `https://localhost:3000`

### Project Structure

```
secure-comm/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   └── Auth.css
│   │   ├── utils/
│   │   │   ├── api.js
│   │   │   └── authService.js
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── authController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── AuthLog.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── user.js
│   │   │   ├── message.js
│   │   │   └── file.js
│   │   ├── utils/
│   │   │   ├── logger.js
│   │   │   ├── errorResponse.js
│   │   │   └── jwt.js
│   │   └── app.js
│   ├── certs/
│   │   ├── server.crt
│   │   └── server.key
│   └── package.json
│
└── docs/
```

### Next Steps

- Phase 2: Cryptographic Setup & Key Management
- Phase 3: Key Exchange Protocol Implementation
- Phase 4: Secure Messaging
- Phase 5: File Sharing
- Phase 6: Security Testing & Attack Demonstrations

### Security Notes

⚠️ **Important for Production:**
- Never commit `.env` files to version control
- Use strong JWT secrets
- Use proper SSL certificates (not self-signed)
- Implement rate limiting
- Add CSRF protection
- Use HTTPS everywhere
- Implement proper password policies
- Add 2FA support
- Regular security audits
