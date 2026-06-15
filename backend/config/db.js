const mongoose = require('mongoose');

let mongoServer;

const connectDB = async () => {
  try {
    let dbUrl = process.env.MONGODB_URI;

    if (!dbUrl) {
      console.log('--------------------------------------------------');
      console.log('ℹ️  No MONGODB_URI found in env.');
      console.log('⚙️  Initializing in-memory MongoDB server fallback...');
      console.log('--------------------------------------------------');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        dbUrl = mongoServer.getUri();
        console.log(`✅ In-memory MongoDB server spun up at: ${dbUrl}`);
      } catch (memError) {
        console.error(`❌ Failed to start MongoMemoryServer: ${memError.message}`);
        throw memError;
      }
    }

    // Register connection listeners to handle drops gracefully
    mongoose.connection.on('error', (err) => {
      console.error(`⚠️ Mongoose Connection Error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ Mongoose connection lost. Automatically trying to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ Mongoose connection re-established successfully.');
    });

    const conn = await mongoose.connect(dbUrl, {
      serverSelectionTimeoutMS: 10000, // Timeout after 10s if DB host is completely unreachable
      socketTimeoutMS: 45000,          // Close idle sockets after 45s of inactivity
    });
    console.log(`🚀 MongoDB Database Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Database Connection Error: ${error.message}`);
    
    // If a connection string was specified but failed, fall back to memory server
    if (process.env.MONGODB_URI) {
      console.log('⚠️ Attempting fallback to in-memory database server...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        const fallbackUrl = mongoServer.getUri();
        const conn = await mongoose.connect(fallbackUrl);
        console.log(`✅ Fallback in-memory MongoDB Connected: ${conn.connection.host}`);
      } catch (err) {
        console.error(`❌ Fallback database initialization failed: ${err.message}`);
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('Database disconnected successfully.');
  } catch (error) {
    console.error('Error during database disconnection:', error);
  }
};

module.exports = { connectDB, disconnectDB };
