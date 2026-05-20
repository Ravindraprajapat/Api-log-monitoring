import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/db.js';
import { setupSocket } from './sockets/socketHandler.js';
import { initAllMonitoringJobs } from './cron/monitorCron.js';
import { setSocketIO } from './services/monitorService.js';

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL, methods: ['GET', 'POST'] },
});

setupSocket(io);
setSocketIO(io);

const start = async () => {
  await connectDB();
  await initAllMonitoringJobs();
  httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

start();
