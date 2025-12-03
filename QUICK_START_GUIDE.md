# Quick Start Guide - Phase 4 Complete

## 🚀 Get Started in 5 Minutes

### Step 1: Install Dependencies

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### Step 2: Configure Environment

**Server (.env):**
```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/secure-comm
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:3000
```

**Client (.env):**
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### Step 3: Start MongoDB

```bash
# Make sure MongoDB is running
mongod
```

### Step 4: Start Servers

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm start
```

### Step 5: Test the Application

1. **Register User A:**
   - Go to http://localhost:3000/register
   - Create account with email and password
   - Click Register

2. **Register User B:**
   - Open incognito/private window
   - Go to http://localhost:3000/register
   - Create another account
   - Click Register

3. **Test Messaging:**
   - User A: Login and go to /messaging
   - User B: Login and go to /messaging
   - User A: Select User B from contacts
   - User A: Click "Start Encrypted Chat"
   - User B: Should see key exchange (auto-accepts)
   - User A: Type message and send
   - User B: Receives encrypted message
   - Message decrypts automatically

---

## 📋 Features to Test

### ✅ Real-Time Messaging
- [ ] Send message from User A
- [ ] User B receives instantly
- [ ] Message shows as SENT/DELIVERED
- [ ] Message content visible

### ✅ Encryption
- [ ] Message encrypted before sending
- [ ] Server stores only ciphertext
- [ ] User B decrypts automatically
- [ ] Plaintext never on server

### ✅ User Presence
- [ ] Users show as online/offline
- [ ] Status updates in real-time
- [ ] Typing indicator appears
- [ ] Connection status banner

### ✅ Key Exchange
- [ ] Key exchange initiates
- [ ] Session established
- [ ] Session key created
- [ ] Messages encrypted with session key

---

## 🔍 Debugging

### Check Server Logs
```bash
# Server should show:
✓ Socket.io initialized with socketManager
✓ HTTP Server running on port 5000
✓ MongoDB connected successfully
```

### Check Client Console
```javascript
// Open browser DevTools (F12)
// Go to Console tab
// Should see:
✓ Connected to server
✓ User joined
✓ Message encrypted
✓ Message received
```

### Check Socket Connection
```javascript
// In browser console
console.log(window.socketService?.isConnectedToServer());
// Should return: true
```

### Check Session Status
```javascript
// In browser console
console.log(window.sessionManager?.getStats());
// Should show active sessions
```

---

## 📊 API Testing

### Test Users Endpoint
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/users
```

### Test Message Send
```bash
curl -X POST http://localhost:5000/api/messages \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recipientId": "USER_B_ID",
    "ciphertext": "encrypted_message",
    "iv": "random_iv",
    "sequenceNumber": 1,
    "timestamp": 1704268830000
  }'
```

---

## 🐛 Common Issues

### Issue: "Cannot GET /messaging"
**Solution:** Make sure you're logged in first

### Issue: "Socket connection failed"
**Solution:** Check if server is running on port 5000

### Issue: "No users in contacts"
**Solution:** Register at least 2 users

### Issue: "Message not encrypting"
**Solution:** Complete key exchange first by clicking "Start Encrypted Chat"

### Issue: "MongoDB connection error"
**Solution:** Make sure MongoDB is running (`mongod`)

---

## 📱 File Structure

```
secure-comm/
├── server/
│   ├── src/
│   │   ├── app.js (✅ Updated with Socket.io)
│   │   ├── routes/
│   │   │   ├── messages.js (✅ New)
│   │   │   ├── user.js (✅ Updated)
│   │   │   └── keyExchange.js
│   │   ├── controllers/
│   │   │   └── messageController.js (✅ New)
│   │   ├── models/
│   │   │   └── Message.js (✅ New)
│   │   └── utils/
│   │       └── socketManager.js (✅ New)
│   └── .env
│
├── client/
│   ├── src/
│   │   ├── App.js (✅ Updated with /messaging route)
│   │   ├── components/
│   │   │   ├── Chat.js (✅ New)
│   │   │   ├── Chat.css (✅ New)
│   │   │   ├── Contacts.js (✅ New)
│   │   │   ├── Contacts.css (✅ New)
│   │   │   ├── Messaging.js (✅ New)
│   │   │   └── Messaging.css (✅ New)
│   │   └── utils/
│   │       └── socketService.js (✅ New)
│   └── .env
│
└── docs/
    ├── PHASE3_PROTOCOL_DESIGN.md
    ├── PHASE4_IMPLEMENTATION.md
    └── PHASE4_INTEGRATION_COMPLETE.md
```

---

## ✨ What's Included

### Phase 3 (Already Complete)
- ✅ ECDH key exchange
- ✅ Digital signatures
- ✅ AES-256-GCM encryption
- ✅ Replay attack protection
- ✅ Comprehensive logging

### Phase 4 (Just Integrated)
- ✅ Real-time messaging via WebSocket
- ✅ Modern chat UI
- ✅ User presence tracking
- ✅ Typing indicators
- ✅ Connection management
- ✅ Error handling

---

## 🎯 Next Steps

1. **Test the application** - Follow the testing steps above
2. **Explore the code** - Check out the components and understand the flow
3. **Deploy** - Use the deployment guide for production
4. **Extend** - Add more features like file sharing, groups, etc.

---

## 📚 Documentation

- **Phase 3:** `PHASE3_PROTOCOL_DESIGN.md` - Encryption protocol details
- **Phase 4:** `PHASE4_IMPLEMENTATION.md` - Component implementation
- **Integration:** `PHASE4_INTEGRATION_COMPLETE.md` - Integration details
- **Session Setup:** `HOW_TO_START_SESSION.md` - Manual session setup

---

## 🆘 Need Help?

Check these files for detailed information:
- `PHASE4_IMPLEMENTATION.md` - Component details
- `PHASE4_INTEGRATION_COMPLETE.md` - Integration details
- `HOW_TO_START_SESSION.md` - Manual testing guide
- Browser console - Real-time logs and debugging

---

**Status:** ✅ Ready to Use!

Start the servers and begin testing. Enjoy secure messaging! 🔐

---

**Last Updated:** 2025-12-03
