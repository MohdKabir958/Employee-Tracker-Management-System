import express from 'express';
import { getUsers, getUserById, addUser, updateUser, deleteUser } from '../controllers/userController.js';
import { verifyToken, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Admin routes
router.get('/', verifyToken, adminOnly, getUsers);
router.get('/:id', verifyToken,  getUserById);
router.post('/', verifyToken, adminOnly, addUser);
router.put('/:id', verifyToken,  updateUser);
router.delete('/:id', verifyToken, adminOnly, deleteUser);

export default router;
