import express from 'express';
import { addOrUpdateReport, getReports, getReportById, deleteReport } from '../controllers/reportController.js';
import { verifyToken, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Add/update report (employee)
router.post('/', verifyToken, addOrUpdateReport);

// Get all reports (admin)
router.get('/', verifyToken,  getReports);

// Get single report (employee can see their own report)
router.get('/:id', verifyToken, getReportById);

// Delete report (admin only)
router.delete('/:id', verifyToken, adminOnly, deleteReport);

export default router;
