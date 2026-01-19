// server/server.js
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';

// Import routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import departmentRoutes from "./routes/departmentRoutes.js";
// import dashboardRoutes from "./routes/dashboardRoutes.js";


// Import middleware
import { errorHandler } from './middleware/errorMiddleware.js';


import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.CORS_ORIGIN 
];


app.use(cors({
  origin: allowedOrigins,
  credentials: true, // <--- allow cookies/auth headers
}));

app.use(express.json());



// Middleware
// app.use(cors());
// app.use(express.json()); // for parsing JSON request bodies
app.use(morgan('dev')); // logging

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);
app.use("/api/departments", departmentRoutes);
// app.use("/api/dashboard", dashboardRoutes);
// app.use("/api", attendanceRoutes);


// Error handling middleware
app.use(errorHandler);

app.get('/', (req, res) => {
  res.send('Employee Tracker API is running');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


// Gracefully disconnect Prisma on shutdown
process.on('SIGINT', async () => { 
  await prisma.$disconnect(); 
  process.exit(0); 
});
process.on('SIGTERM', async () => { 
  await prisma.$disconnect(); 
  process.exit(0); 
});