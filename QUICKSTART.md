# Quick Start Guide - Phase 1

## Prerequisites
- Node.js v16+
- npm v8+
- MongoDB (local or Atlas)
- Git Bash or OpenSSL (for certificate generation)

## 5-Minute Setup

### 1. Install Dependencies

```bash
# Server
cd server
npm install

# Client (in new terminal)
cd client
npm install
```

### 2. Configure Environment

**Server (.env):**
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/secure-comm
JWT_SECRET=your_super_secret_key_here_change_this
JWT_EXPIRE=30d
CLIENT_URL=https://localhost:3000
LOG_LEVEL=info
```

**Client (.env):**
```bash
cd client
cp .env.example .env
```

Edit `client/.env`:
```
REACT_APP_API_URL=https://localhost:5000/api
REACT_APP_SOCKET_URL=https://localhost:5000
```

### 3. Generate SSL Certificates

```bash
cd server
node scripts/generate-certs.js
```

### 4. Start Services

**Terminal 1 - MongoDB:**
```bash
mongod
```

**Terminal 2 - Backend:**
```bash
cd server
npm run dev
```

Expected output:
```
HTTPS Server running in development mode on port 5000
MongoDB connected successfully
```

**Terminal 3 - Frontend:**
```bash
cd client
npm start
```

The app will open at `https://localhost:3000`

## First Test

1. **Register:** Go to `/register` and create an account
2. **Login:** Go to `/login` and login with your credentials
3. **Dashboard:** You should see the dashboard
4. **Logout:** Click logout button

## View Logs

### Browser Console
- Open DevTools (F12)
- Check Network tab for API calls
- Check Console for any errors

### Server Logs
- Check `server/logs/combined.log` for all events
- Check `server/logs/error.log` for errors only

### Database
```bash
mongo
use secure-comm
db.users.find()
db.authlogs.find()
```

## Common Issues

### Certificate Error
```
Error: ENOENT: no such file or directory, open 'certs/server.crt'
```
**Solution:** Run `node scripts/generate-certs.js`

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Start MongoDB with `mongod`

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Kill process on port 5000 or change PORT in .env

### CORS Error
```
Access to XMLHttpRequest blocked by CORS policy
```
**Solution:** Ensure CLIENT_URL in server/.env matches frontend URL

## API Testing

### Using cURL

**Register:**
```bash
curl -X POST https://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPass123!",
    "passwordConfirm": "TestPass123!"
  }' \
  -k
```

**Login:**
```bash
curl -X POST https://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPass123!"
  }' \
  -k
```

**Get Logs (replace TOKEN):**
```bash
curl -X GET https://localhost:5000/api/auth/logs \
  -H "Authorization: Bearer TOKEN" \
  -k
```

## Project Structure

```
secure-comm/
├── client/          # React frontend
├── server/          # Node.js backend
├── docs/            # Documentation
├── SETUP.md         # Detailed setup guide
├── QUICKSTART.md    # This file
└── README.md        # Project overview
```

## Next Steps

1. ✓ Phase 1: Authentication (COMPLETE)
2. → Phase 2: Cryptography & Key Management
3. → Phase 3: Key Exchange Protocol
4. → Phase 4: Secure Messaging
5. → Phase 5: File Sharing
6. → Phase 6: Security Testing

## Documentation

- **SETUP.md** - Detailed setup instructions
- **docs/PHASE1_DOCUMENTATION.md** - Complete Phase 1 documentation
- **docs/PHASE1_TESTING.md** - Test cases and validation

## Support

For issues:
1. Check logs in `server/logs/`
2. Check browser console (F12)
3. Review SETUP.md troubleshooting section
4. Check MongoDB connection

## Security Notes

⚠️ **Development Only:**
- Self-signed certificates (browser warnings are normal)
- Weak JWT secret (change in production)
- No CSRF protection
- Tokens in localStorage (vulnerable to XSS)

For production, implement:
- Real SSL certificates
- Strong JWT secrets
- CSRF protection
- Secure cookie storage
- Rate limiting
- 2FA/MFA
