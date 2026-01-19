// server/routes/departmentRoutes.js
import express from "express";
import { getDepartments } from "../controllers/departmentController.js";
import { createDepartment } from '../controllers/departmentController.js'

const router = express.Router();


router.get("/", getDepartments);
router.post("/", createDepartment);

export default router;
