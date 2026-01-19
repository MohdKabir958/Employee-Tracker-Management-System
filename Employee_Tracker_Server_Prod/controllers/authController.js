import prisma from '../utils/prismaClient.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const signup = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, departmentId, joinDate, adminSecret } = req.body;

    // Check existing user
    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    if (phone && await prisma.user.findUnique({ where: { phone } })) {
      return res.status(400).json({ message: 'Phone number already exists' });
    }

    // Validate admin secret
    if (role === 'ADMIN' && (!adminSecret || adminSecret !== process.env.ADMIN_SECRET)) {
      return res.status(403).json({ message: 'Invalid admin secret' });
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

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: newUser.id, role: newUser.role },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '30m' }
    );
    const refreshToken = jwt.sign(
      { userId: newUser.id, role: newUser.role },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    // Send refresh token as HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      message: 'User created successfully',
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
      accessToken,
    });

  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ message: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid email or password' });

    const accessToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '30m' }
    );
    const refreshToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    // Send refresh token as HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: 'Login successful',
      accessToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

  } catch (err) {
    next(err);
  }
};


export const refreshToken = (req, res) => {
  try {
    const token = req.cookies.refreshToken; // get token from http-only cookie
    if (!token) return res.status(401).json({ message: 'No token provided' });

    jwt.verify(token, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
      if (err) return res.status(403).json({ message: 'Invalid token' });

      const newAccessToken = jwt.sign(
        { userId: decoded.userId, role: decoded.role },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: '30m' }
      );

      res.json({ accessToken: newAccessToken });
    });

  } catch (err) {
    res.status(500).json({ message: 'Failed to refresh token' });
  }
};

export const logout = (req, res) => {
  try {
    res.clearCookie("refreshToken", { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' });
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Logout failed' });
  }
};
