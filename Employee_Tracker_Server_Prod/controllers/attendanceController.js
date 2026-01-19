import prisma from '../utils/prismaClient.js';
import { AttendanceStatus } from '@prisma/client'; // Optional for enums
import { Parser } from "json2csv";


// ✅ Mark attendance (check-in or check-out)
export const markAttendance = async (req, res) => {
  try {
    const userId = req.user.userId; // ✅ fix destructuring
    // const today = new Date();
    const dateOnly = new Date().toISOString().split("T")[0]; // "2025-08-27"

    let attendance = await prisma.attendance.findFirst({
      where: { userId, date: dateOnly },
    });

    // 🚀 First-time check-in
    if (!attendance) {
      attendance = await prisma.attendance.create({
        data: {
          userId,
          date: dateOnly,
          checkIn: new Date(),
          status: "PRESENT",
        },
      });
      return res.json({ message: "Checked in successfully", attendance });
    }

    // 🚀 Checkout (if checked in but not checked out yet)
    if (!attendance.checkOut) {
      const checkOutTime = new Date();

      // Calculate minutes worked
      const diffMs = checkOutTime - attendance.checkIn;
      const minutes = Math.floor(diffMs / (1000 * 60));

      attendance = await prisma.attendance.update({
        where: { id: attendance.id },
        data: {
          checkOut: checkOutTime,
          minutes,
        },
      });

      return res.json({ message: "Checked out successfully", attendance });
    }

    // 🚀 Already checked out
    return res.status(400).json({ message: "Already checked out today" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


// Get attendance for a single user (month + year)
export const getAttendanceByUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { month, year } = req.query;

    const monthNum = parseInt(month, 10);

    if (!month || !year) return res.status(400).json({ error: "month and year required" });
    if (isNaN(monthNum) || isNaN(parseInt(year, 10))) return res.status(400).json({ error: "Invalid month or year" });

    const m = String(monthNum).padStart(2, "0");
    const startDate = `${year}-${m}-01`;
    const endDate = `${year}-${m}-${new Date(year, monthNum, 0).getDate()}`;



    const attendances = await prisma.attendance.findMany({
      where: {
        userId: parseInt(userId),
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    res.json(attendances);
  } catch (err) {
    next(err);
  }
};


// Get monthly attendance summary (all users)
export const getAttendanceSummary = async (req, res, next) => {
  try {
    const { month, year, departmentId } = req.query;

    const monthNum = parseInt(month, 10);
    const m = String(monthNum).padStart(2, "0");
    const startDate = `${year}-${m}-01`;
    const endDate = `${year}-${m}-${new Date(year, monthNum, 0).getDate()}`;


    if (!month || !year) return res.status(400).json({ error: "month and year required" });
    if (isNaN(monthNum) || isNaN(parseInt(year, 10))) return res.status(400).json({ error: "Invalid month or year" });


    const users = await prisma.user.findMany({
      where: departmentId && departmentId !== 'all' ? { departmentId: parseInt(departmentId) } : {},
      include: {
        attendances: {
          where: { date: { gte: startDate, lte: endDate } },
        },
        department: true,
      },
    });

    // Calculate summary
    const summary = users.map(user => {
      const presentDays = user.attendances.filter(a => a.status === AttendanceStatus.PRESENT).length;
      const totalDays = new Date(year, monthNum, 0).getDate();
      const presentPercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

      return {
        userId: user.id,
        user: { name: user.name },
        department: user.department,
        presentDays,
        totalDays,
        presentPercentage,
        days: user.attendances.map(a => ({
          date: a.date,
          status: a.status,
          checkIn: a.checkIn,
          checkOut: a.checkOut,
          notes: a.notes,
        })),
      };
    });

    res.json(summary);
  } catch (err) {
    next(err);
  }
};

export const getAttendance = async (req, res, next) => {
  try {
    const userId = req.user.userId; // get from JWT
    const attendances = await prisma.attendance.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
    });
    res.json(attendances);
  } catch (err) {
    next(err);
  }
};
/* 
export const exportAttendance = async (req, res) => {
  try {
    const { month, year, departmentId } = req.query;
    
    // Build where condition based on filters
    const where = {};
    
    // Add date filter if month and year are provided
    if (month && year) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0); // Last day of month
      
      where.date = {
        gte: startDate,
        lte: endDate
      };
    }
    
    // Add department filter if provided
    if (departmentId) {
      where.user = {
        departmentId: parseInt(departmentId)
      };
    }
    
    // Fetch filtered records
    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: { 
          select: { 
            id: true, 
            name: true, 
            email: true, 
            department: {
              select: { name: true }
            } 
          } 
        }
      }
    });
    
    // Format data for CSV (flatten nested objects)
    const formattedRecords = records.map(record => ({
      id: record.id,
      date: record.date,
      userId: record.userId,
      employeeName: record.user.name,
      email: record.user.email,
      department: record.user.department?.name || 'No Department',
      status: record.status,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      workMinutes: record.minutes || 0,
      notes: record.notes
    }));

    // Convert to CSV (make sure you've imported the Parser correctly)
    const fields = [
      "id", "date", "userId", "employeeName", "email", "department", 
      "status", "checkIn", "checkOut", "workMinutes", "notes"
    ];
    
    // Make sure you've imported Parser correctly:
    // import { Parser } from 'json2csv';
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(formattedRecords);

    // Set proper headers for file download
    res.header("Content-Type", "text/csv");
    res.header("Content-Disposition", `attachment; filename="attendance_export_${year}_${month}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error("Error exporting attendance:", error);
    res.status(500).json({ message: "Error exporting attendance: " + error.message });
  }
}; */

export const exportAttendance = async (req, res) => {
  try {
    const { month, year, departmentId } = req.query;
    
    // Build where condition based on filters
    const where = {};
    
    // Add date filter if month and year are provided
    if (month && year) {
      // Format dates as strings in ISO format
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0); // Last day of month
      
      where.date = {
        // Convert to string format that matches how dates are stored
        gte: startDate.toISOString().split('T')[0],
        lte: endDate.toISOString().split('T')[0]
      };
    }
    
    // Add department filter if provided
    if (departmentId) {
      where.user = {
        departmentId: parseInt(departmentId)
      };
    }
    
    // Log the query for debugging
    console.log("Attendance export query:", JSON.stringify(where, null, 2));
    
    // Fetch filtered records
    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: { 
          select: { 
            id: true, 
            name: true, 
            email: true, 
            department: {
              select: { name: true }
            } 
          } 
        }
      }
    });
    
    // Format data for CSV
    const formattedRecords = records.map(record => ({
      id: record.id,
      date: record.date,
      userId: record.userId,
      employeeName: record.user.name,
      email: record.user.email,
      department: record.user.department?.name || 'No Department',
      status: record.status,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      workMinutes: record.minutes || 0,
      notes: record.notes
    }));

    // Convert to CSV
    const fields = [
      "id", "date", "userId", "employeeName", "email", "department", 
      "status", "checkIn", "checkOut", "workMinutes", "notes"
    ];
    
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(formattedRecords);

    // Set proper headers for file download
    res.header("Content-Type", "text/csv");
    res.header("Content-Disposition", `attachment; filename="attendance_export_${year}_${month}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error("Error exporting attendance:", error);
    res.status(500).json({ message: "Error exporting attendance: " + error.message });
  }
};

export const getPresentEmployeesToday = async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    const attendances = await prisma.attendance.findMany({
      where: {
        date: today,
        status: "PRESENT",
      },
      include: {
        user: {
          select: { id: true, name: true, department: { select: { name: true } } },
        },
      },
    });

    const data = attendances.map(a => {
      let hours = null;
      if (a.checkOut && a.checkIn) {
        const diffMs = new Date(a.checkOut) - new Date(a.checkIn);
        hours = (diffMs / (1000 * 60 * 60)).toFixed(2); // hours with 2 decimals
      }
      return {
        Employee: a.user.name,
        Department: a.user.department?.name || "N/A",
        Status: a.status,
        CheckIn: a.checkIn,
        CheckOut: a.checkOut,
        Hours: hours,
      };
    });

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

