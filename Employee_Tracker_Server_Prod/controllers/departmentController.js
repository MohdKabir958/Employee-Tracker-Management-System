// server/controllers/departmentController.js
import prisma from "../utils/prismaClient.js";

export const getDepartments = async (req, res) => {
  try {
    const departments = await prisma.department.findMany();
    res.json(departments);
  } catch (error) {
    console.error("Error fetching departments:", error);
    res.status(500).json({ message: "Failed to fetch departments" });
  }
};




export const createDepartment = async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Department name is required' });
    }
    
    const department = await prisma.department.create({
      data: { name }
    });
    
    return res.status(201).json(department);
  } catch (error) {
    // Handle unique constraint violation
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'A department with this name already exists' });
    }
    return res.status(500).json({ message: 'Error creating department' });
  }
};

