import prisma from '../utils/prismaClient.js';
import bcrypt from 'bcryptjs';

// Get all users (optionally filter by department)
export const getUsers = async (req, res, next) => {
  try {
    const { departmentId } = req.query;

    const users = await prisma.user.findMany({
      where: departmentId && departmentId !== 'all' ? { departmentId: parseInt(departmentId) } : {},
      include: { department: true },
      orderBy: { name: 'asc' },
    });

    res.json(users);
  } catch (err) {
    next(err);
  }
};

// Get single user by ID
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      include: { department: true },
    });

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json(user);
  } catch (err) {
    next(err);
  }
};

// Update user
// Update user
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, phone, role, departmentId, joinDate, active, password } = req.body;

    const data = { name, email, phone, role, departmentId: departmentId || null, joinDate: joinDate ? new Date(joinDate) : null, active };

    if (password) {
      data.password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data,
      include: { department: true } // Include department in the response
    });

    res.json({ message: 'User updated successfully', user: updatedUser });
  } catch (err) {
    next(err);
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = parseInt(id);

    // Delete related data in the right order
    await prisma.attendance.deleteMany({
      where: { userId }
    });

    await prisma.workReport.deleteMany({
      where: { userId }
    });

    await prisma.session.deleteMany({
      where: { userId }
    });

    // Finally delete the user
    await prisma.user.delete({
      where: { id: userId }
    });

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ message: "Error deleting user", error: error.message });
  }
};



export const addUser = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, departmentId, joinDate } = req.body;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const existingPhone = await prisma.user.findUnique({ where: { phone } });
    if (phone && existingPhone) {
      return res.status(400).json({ message: 'Phone number already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        password: hashedPassword,
        role,
        departmentId: departmentId ? Number(departmentId) : null,
        joinDate: joinDate ? new Date(joinDate) : null,
      },
    });

    res.status(201).json({
      message: 'User created successfully',
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
    });
  } catch (err) {
    next(err);
  }
}