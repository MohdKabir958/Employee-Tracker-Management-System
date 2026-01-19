import prisma from '../utils/prismaClient.js';

// Create or update a work report
export const addOrUpdateReport = async (req, res, next) => {
  try {
    const { date, summary, totalMinutes } = req.body; // no userId from body
    const userId = req.user.userId;; // get from JWT
    const reportDate = date;

    const report = await prisma.workReport.upsert({
      where: { userId_date: { userId, date: reportDate } },
      create: { userId, date: reportDate, summary, totalMinutes },
      update: { summary, totalMinutes },
    });

    res.json({ message: 'Work report saved successfully', report });
  } catch (err) {
    next(err);
  }
};


// Get all reports (with optional filters)
// Reports controller
// Get all reports (with optional filters)
export const getReports = async (req, res, next) => {
  try {
    const { month, year, departmentId, search } = req.query;
    const userId = req.user.userId;
    const role = req.user.role;

    // Prepare date filter as strings
    let dateFilter = {};
    if (month && year) {
      const monthNum = String(parseInt(month, 10)).padStart(2, "0");
      const startDate = `${year}-${monthNum}-01`;
      const endDate = `${year}-${monthNum}-${new Date(year, month, 0).getDate()}`;
      dateFilter = { date: { gte: startDate, lte: endDate } };
    }

    const whereClause = {
      ...dateFilter,
      ...(role === "EMPLOYEE"
        ? { userId }
        : {
            user: {
              ...(departmentId && departmentId !== "all" && { departmentId: parseInt(departmentId) }),
              ...(search && { name: { contains: search, mode: "insensitive" } }),
            },
          }),
    };

    const reports = await prisma.workReport.findMany({
      where: whereClause,
      include: { user: { include: { department: true } } },
      orderBy: { date: "desc" },
    });

    res.json(reports);
  } catch (err) {
    next(err);
  }
};




// Get a single report by ID
export const getReportById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const report = await prisma.workReport.findUnique({
      where: { id: parseInt(id) },
      include: { user: { include: { department: true } } },
    });

    if (!report) return res.status(404).json({ message: 'Report not found' });

    res.json(report);
  } catch (err) {
    next(err);
  }
};

// Delete a report
export const deleteReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.workReport.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Report deleted successfully' });
  } catch (err) {
    next(err);
  }
};
