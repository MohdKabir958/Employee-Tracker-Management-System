import express from 'express';
import { markAttendance, getAttendance,getAttendanceSummary  , exportAttendance, getPresentEmployeesToday  } 
from '../controllers/attendanceController.js';
import { verifyToken, requireRole, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Mark attendance (any authenticated user can mark their own attendance)
router.post('/', verifyToken, markAttendance);

// Optionally: only admin can mark attendance for others
router.post('/admin', verifyToken, adminOnly, markAttendance);

// Get attendance records
// If you want everyone to see their own records:
router.get('/', verifyToken, getAttendance);

// If you want only admins to view all attendance:
router.get('/all', verifyToken, adminOnly, getAttendance);

// ✅ New route for summary
router.get("/summary", getAttendanceSummary);

router.get("/export/attendance", exportAttendance);

router.get("/present-today", getPresentEmployeesToday);

export default router;
