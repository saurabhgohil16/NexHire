const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let mongodInstance = null;
let reconnectTimer = null;
let isConnecting = false;
let shuttingDown = false;
let listenersAttached = false;

async function startEmbeddedMongo() {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbDir = path.join(__dirname, '../../.db');
    if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
    }

    // Remove stale mongod.lock only when no previous instance is running in this process
    if (mongodInstance) {
        try {
            await mongodInstance.stop({ doCleanup: false });
        } catch {
            // ignore stop errors on dead child
        }
        mongodInstance = null;
    }

    try {
        mongodInstance = await MongoMemoryServer.create({
            instance: {
                dbPath: dbDir,
                storageEngine: 'wiredTiger',
                port: 27018,
            },
        });
    } catch {
        // Fallback to random available port if 27018 is already in use
        mongodInstance = await MongoMemoryServer.create({
            instance: {
                dbPath: dbDir,
                storageEngine: 'wiredTiger',
            },
        });
    }

    return mongodInstance.getUri();
}

function attachConnectionListeners() {
    if (listenersAttached) return;
    listenersAttached = true;

    mongoose.connection.on('disconnected', () => {
        if (shuttingDown || isConnecting) return;
        console.warn('⚠️ MongoDB disconnected — scheduling automatic reconnect...');
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
            connectDB().catch((err) => {
                console.error(`Auto-reconnect attempt failed: ${err.message}`);
            });
        }, 2000);
    });

    const shutdown = async () => {
        if (shuttingDown) return;
        shuttingDown = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        try {
            await mongoose.disconnect();
        } catch {
            // ignore
        }
        if (mongodInstance) {
            try {
                await mongodInstance.stop({ doCleanup: false });
            } catch {
                // ignore
            }
            mongodInstance = null;
        }
        process.exit(0);
    };

    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}

const connectDB = async () => {
    if (isConnecting) return;
    isConnecting = true;
    attachConnectionListeners();

    try {
        const uri = process.env.MONGO_URI;
        const isPlaceholder =
            !uri ||
            uri.includes('<db_username>') ||
            uri.includes('<db_password>') ||
            uri.includes('<password>');

        if (!isPlaceholder) {
            try {
                const conn = await mongoose.connect(uri);
                console.log(`MongoDB Connected (Atlas/Custom): ${conn.connection.host}`);
                return;
            } catch (err) {
                console.error(`⚠️ Failed to connect to primary MONGO_URI: ${err.message}`);
            }
        }

        // Try local MongoDB service fallback (default port or previously started embedded port)
        try {
            const conn = await mongoose.connect('mongodb://127.0.0.1:27017/prepai', {
                serverSelectionTimeoutMS: 1500,
            });
            console.log(`MongoDB Connected (Local Fallback): ${conn.connection.host}`);
            return;
        } catch {
            // Spin up / restart persistent local MongoDB server keeping data in backend/.db
            console.log('⚡ Starting persistent local MongoDB database...');
            const memoryUri = await startEmbeddedMongo();
            const conn = await mongoose.connect(memoryUri);
            console.log(`✅ Persistent Local MongoDB Connected successfully: ${conn.connection.host}`);
        }
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
    } finally {
        isConnecting = false;
    }
};

module.exports = connectDB;
