require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const fileUpload = require('express-fileupload');
const { Server } = require('socket.io');
const errorHandler = require('./middleware/errorHandler');
const logger = require('./utils/logger');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const messageRoutes = require('./routes/message');
const messagesRoutes = require('./routes/messages');
const fileRoutes = require('./routes/files');
const cryptoRoutes = require('./routes/crypto');
const keyExchangeRoutes = require('./routes/keyExchange');
const sessionRequestRoutes = require('./routes/sessionRequests');
const contactRoutes = require('./routes/contacts');

// Import socket manager
const socketManager = require('./utils/socketManager');

const app = express();

// Create HTTPS or HTTP server based on certificate availability
const certPath = path.join(__dirname, '../certs/server.crt');
const keyPath = path.join(__dirname, '../certs/server.key');

let server;
if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
  const options = {
    cert: fs.readFileSync(certPath),
    key: fs.readFileSync(keyPath)
  };
  server = https.createServer(options, app);
  logger.info('HTTPS server configured');
} else {
  server = http.createServer(app);
  logger.warn('HTTPS certificates not found, using HTTP. For production, generate certificates.');
}

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Initialize socket manager
socketManager.initialize(io);
logger.info('Socket.io initialized with socketManager');

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

// Logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/message', messageRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/crypto', cryptoRoutes);
app.use('/api/key-exchange', keyExchangeRoutes);
app.use('/api/session-requests', sessionRequestRoutes);
app.use('/api/contacts', contactRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
});

// Error handler
app.use(errorHandler);

// Socket.io connection handling is managed by socketManager

// Database connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info('MongoDB connected successfully');
  } catch (error) {
    logger.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

// Start server
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      const protocol = fs.existsSync(certPath) && fs.existsSync(keyPath) ? 'HTTPS' : 'HTTP';
      logger.info(`${protocol} Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
      logger.info(`Access the application at ${protocol.toLowerCase()}://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error(`Server error: ${error.message}`);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});

module.exports = { app, server, startServer };

// Start the server if this file is run directly
if (require.main === module) {
  startServer();
}
