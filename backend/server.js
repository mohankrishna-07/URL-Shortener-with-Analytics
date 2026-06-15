const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const useragent = require('express-useragent');
const { connectDB } = require('./config/db');

// Load environment variables
dotenv.config();

// Initialize Express
const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors()); // Allow requests from all origins
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(useragent.express()); // Populate req.useragent

// Test Route
app.get('/api/health', (req, res) => {
  const os = require('os');
  const getLocalIp = () => {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
      const iface = interfaces[devName];
      for (let i = 0; i < iface.length; i++) {
        const alias = iface[i];
        if (alias.family === 'IPv4' && !alias.internal) {
          return alias.address;
        }
      }
    }
    return 'localhost';
  };

  res.json({ 
    status: 'ok', 
    message: 'URL Shortener API is healthy',
    localIp: getLocalIp()
  });
});

// Mount Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/url', require('./routes/url'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/r', require('./routes/redirect')); // Redirect route handler, e.g. /r/:code

// 404 Route for APIs
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API Route Not Found' });
});

// Start Server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`🔌 Listening on Port ${PORT}`);
  console.log(`🔗 Local Address: http://localhost:${PORT}`);
  console.log(`==================================================`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server...');
  server.close(async () => {
    console.log('HTTP server closed.');
    const { disconnectDB } = require('./config/db');
    await disconnectDB();
    process.exit(0);
  });
});
