import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  FiUsers, FiCalendar, FiClock, FiFileText, FiPlus,
  FiEdit, FiTrash2, FiSearch, FiFilter, FiDownload,
  FiArrowDown, FiArrowUp, FiCheckCircle, FiEye,
  FiAlertCircle, FiRefreshCw, FiPhone, FiMail,
  FiShield, FiUserCheck, FiUserX, FiX
} from "react-icons/fi";
import ReactDOM from 'react-dom';
import axiosInstance from "../../utils/axiosInstance.js";
import Logout from "../components/Logout.jsx";
import Logo from "../assets/aimlogo.png";

// Enums
const Role = { ADMIN: 'ADMIN', EMPLOYEE: 'EMPLOYEE' };
const AttendanceStatus = { PRESENT: 'PRESENT', ABSENT: 'ABSENT', HALF_DAY: 'HALF_DAY', LEAVE: 'LEAVE' };

// Constants
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const YEARS = [2022, 2023, 2024, 2025];

// Utilities
const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
};
const formatDateTime = (date) => date ? new Date(date).toLocaleString() : '—';
const formatTime = (date) => date ? new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—';
const calculateWorkMinutes = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  return Math.max(0, Math.floor((end - start) / 60000));
};
const formatMinutesToHours = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

const getMonthDays = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const days = [];
  for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  return days;
};

function getMinutes(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const inTime = new Date(checkIn);
  const outTime = new Date(checkOut);
  return Math.max(0, Math.floor((outTime - inTime) / 60000)); // difference in minutes
}



// Small UI components
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <FiRefreshCw className="animate-spin h-8 w-8 text-purple-500" />
  </div>
);
const ErrorMessage = ({ message, onRetry }) => (
  <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-4">
    <div className="flex items-center">
      <FiAlertCircle className="h-5 w-5 text-red-500 mr-2" />
      <p className="text-red-300">{message}</p>
      {onRetry && <button onClick={onRetry} className="ml-auto px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700">Retry</button>}
    </div>
  </div>
);
const StatCard = ({ icon: Icon, label, value, colorClass, loading }) => (
  <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-4 border border-purple-500/20">
    <div className="flex flex-col">
      <div className="flex items-center mb-2">
        <div className={`p-2 ${colorClass} rounded-lg`}><Icon className="h-5 w-5" /></div>
        <span className="ml-2 text-xs text-gray-400">{label}</span>
      </div>
      {loading ? <div className="h-8 bg-gray-700 rounded animate-pulse" /> : <p className="text-2xl font-bold text-white">{value}</p>}
    </div>
  </div>
);
const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button onClick={onClick} className={`px-4 py-2 rounded-lg flex items-center whitespace-nowrap transition-all ${active ? 'bg-purple-600 text-white' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50'}`}>
    <Icon className="mr-2" />{label}
  </button>
);

// Main component
const Admin = ({ currentUser }) => {
  // states
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]); // expected array for attendance tab
  const [workReports, setWorkReports] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);

  const [loading, setLoading] = useState({ users: false, departments: false, attendance: false, reports: false, stats: false });
  const [errors, setErrors] = useState({});

  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [modal, setModal] = useState({ type: '', data: null });
  const [todayAttendance, setTodayAttendance] = useState([]);




  const [filters, setFilters] = useState({
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
    departmentId: "all",
    status: "all",
    sortBy: "name",
    sortOrder: "asc"
  });

  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", password: "", role: Role.EMPLOYEE, departmentId: "", joinDate: "", active: true
  });

  // --------- Fetchers (use direct axiosInstance calls) ---------
  const fetchUsers = useCallback(async () => {
    setLoading(l => ({ ...l, users: true }));
    setErrors(e => ({ ...e, users: null }));
    try {
      const res = await axiosInstance.get("/api/users",
        { params: { departmentId: filters.departmentId !== 'all' ? filters.departmentId : undefined, search: searchTerm || undefined } });
      setUsers(res.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      setErrors(e => ({ ...e, users: 'Failed to load users' }));
    } finally {
      setLoading(l => ({ ...l, users: false }));
    }
  }, [filters.departmentId, searchTerm]);

  const fetchDepartments = useCallback(async () => {
    setLoading(l => ({ ...l, departments: true }));
    try {
      const res = await axiosInstance.get("/api/departments");
      setDepartments(res.data || []);
    } catch (err) {
      console.error('Error fetching departments:', err);
    } finally {
      setLoading(l => ({ ...l, departments: false }));
    }
  }, []);

  // // Attendance: fetch summary for month/year; fallback to /api/attendance
  const fetchAttendance = useCallback(async () => {
    setLoading(l => ({ ...l, attendance: true }));
    setErrors(e => ({ ...e, attendance: null }));
    try {
      const params = {
        month: filters.month + 1,
        year: filters.year,
        departmentId: filters.departmentId !== 'all' ? filters.departmentId : undefined,
        status: filters.status !== 'all' ? filters.status : undefined
      };
      let res;
      // try specific summary endpoint first (your UI expects summary shape)
      try {
        res = await axiosInstance.get("/api/attendance/summary", { params });
      } catch (err) {
        // fallback to list and transform
        res = await axiosInstance.get("/api/attendance", { params });
        // res.data likely an array of attendance records. transform to summary per-user
        const recs = res.data || [];
        const grouped = {};
        recs.forEach(a => {
          const uid = a.userId;
          if (!grouped[uid]) grouped[uid] = { userId: uid, user: a.user, days: [], presentDays: 0 };
          grouped[uid].days.push({ date: formatDate(a.date), status: a.status, checkIn: a.checkIn, checkOut: a.checkOut, notes: a.notes });
          if (a.status === AttendanceStatus.PRESENT) grouped[uid].presentDays++;
        });
        const monthDays = new Date(filters.year, filters.month + 1, 0).getDate();
        const arr = Object.values(grouped).map(g => ({ ...g, totalDays: monthDays, presentPercentage: Math.round((g.presentDays / monthDays) * 100) }));
        setAttendanceData(arr);
        return;
      }
      // if /summary returned expected shape, use it directly
      setAttendanceData(res.data || []);
    } catch (err) {
      console.error('Error fetching attendance:', err);
      setErrors(e => ({ ...e, attendance: 'Failed to load attendance data' }));
    } finally {
      setLoading(l => ({ ...l, attendance: false }));
    }
  }, [filters.month, filters.year, filters.departmentId, filters.status]);

  const fetchTodayAttendance = useCallback(async () => {
    setLoading(l => ({ ...l, attendance: true }));
    try {
      const res = await axiosInstance.get("/api/attendance/present-today");
      setTodayAttendance(res.data || []);
    } catch (err) {
      console.error("Error fetching today's attendance:", err);
      setErrors(e => ({ ...e, attendance: "Failed to load today's attendance" }));
    } finally {
      setLoading(l => ({ ...l, attendance: false }));
    }
  }, []);



  useEffect(() => {
    // fetchDashboardStats();
    fetchAttendance();
    fetchWorkReports();
    fetchTodayAttendance();
  }, []);


  const fetchWorkReports = useCallback(async () => {
    setLoading(l => ({ ...l, reports: true }));
    setErrors(e => ({ ...e, reports: null }));
    try {
      const params = {
        month: filters.month + 1,
        year: filters.year,
        departmentId: filters.departmentId !== 'all' ? filters.departmentId : undefined,
        search: searchTerm || undefined
      };
      const res = await axiosInstance.get("/api/reports", { params });
      setWorkReports(res.data || []);
    } catch (err) {
      console.error('Error fetching work reports:', err);
      setErrors(e => ({ ...e, reports: 'Failed to load work reports' }));
    } finally {
      setLoading(l => ({ ...l, reports: false }));
    }
  }, [filters.month, filters.year, filters.departmentId, searchTerm]);


  // initial fetch
  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, [fetchUsers, fetchDepartments,]);

  // active tab triggers
  useEffect(() => {
    if (activeTab === 'attendance') fetchAttendance();
    if (activeTab === 'reports') fetchWorkReports();
  }, [activeTab, fetchAttendance, fetchWorkReports]);

  // derived stats if backend missing
  const calculatedStats = useMemo(() => {
    if (dashboardStats) return dashboardStats;
    const activeUsers = users.filter(u => u.active);
    const today = formatDate(new Date());
    const presentToday = todayAttendance.length
    // attendanceData.filter(a => a.days?.some(d => d.date === today && d.status === AttendanceStatus.PRESENT)).length;

    return {
      totalUsers: users.length,
      activeUsers: activeUsers.length,
      presentToday,
      departments: departments.length,
      reportsSubmitted: workReports.length,
      attendanceRate: 0
    };
  }, [dashboardStats, users, departments, attendanceData, workReports]);

  // filtered users list (UI original logic)
  const filteredUsers = useMemo(() => {
    let result = [...users];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(user => user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term) || user.phone?.toLowerCase().includes(term) || user.department?.name.toLowerCase().includes(term));
    }
    if (filters.departmentId !== "all") result = result.filter(user => user.departmentId === parseInt(filters.departmentId));
    if (filters.status !== "all") result = result.filter(user => filters.status === "active" ? user.active : !user.active);
    // sorting
    result.sort((a, b) => {
      let valA = a[filters.sortBy], valB = b[filters.sortBy];
      if (filters.sortBy === "department") { valA = a.department?.name || ""; valB = b.department?.name || ""; }
      if (filters.sortBy === "joinDate") { valA = new Date(valA || 0); valB = new Date(valB || 0); }
      else { valA = String(valA || "").toLowerCase(); valB = String(valB || "").toLowerCase(); }
      const cmp = valA < valB ? -1 : valA > valB ? 1 : 0;
      return filters.sortOrder === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [users, searchTerm, filters]);

  // modal handling
  const openModal = (type, data = null) => {
    setModalType(type);
    setShowModal(true);

    if (type === 'addUser') {
      setFormData({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: Role.EMPLOYEE,
        departmentId: departments.length > 0 ? String(departments[0].id) : "",
        joinDate: formatDate(new Date()),
        active: true
      });
      setSelectedUser(null);
    } else if (type === 'editUser') {
      setFormData({
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
        role: data.role || Role.EMPLOYEE,
        departmentId: String(data.departmentId || ""),
        joinDate: formatDate(data.joinDate) || "",
        active: data.active !== undefined ? data.active : true
      });
      setSelectedUser(data);
    } else if (type === 'viewReport') {
      setSelectedReport(data);
    } else if (type === 'addDepartment') {
      setFormData({ name: "" });
    }
    else if (type === 'markAttendance') {
      const today = new Date();
      const todayFormatted = formatDate(today);

      setFormData({
        userId: data.id,
        date: todayFormatted,
        status: AttendanceStatus.PRESENT,
        checkIn: (() => {
          const date = new Date(todayFormatted);
          date.setHours(9, 0, 0, 0); // Default check-in at 9:00 AM
          return date.toISOString();
        })(),
        checkOut: "", // Initialize as empty string
        notes: ""
      });
      setSelectedUser(data);
    }
    setTimeout(() => {
      // Try to focus the first input in the modal
      const firstInput = document.querySelector('.fixed.inset-0.z-50 input, .fixed.inset-0.z-50 select, .fixed.inset-0.z-50 textarea');
      if (firstInput) firstInput.focus();
    }, 100);
  };
  const closeModal = () => { setShowModal(false); setModalType(""); setSelectedUser(null); setSelectedReport(null); setFormData({}); setSubmitting(false); };

  // submit handlers
  const handleSubmitUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (selectedUser) {
        const userData = { ...formData };

        // Convert departmentId to integer
        if (userData.departmentId) {
          userData.departmentId = parseInt(userData.departmentId, 10);
        } else if (userData.departmentId === "") {
          userData.departmentId = null; // Handle empty selection
        }

        if (!userData.password) delete userData.password;
        await axiosInstance.put(`/api/users/${selectedUser.id}`, userData);
      } else {
        // Same conversion for adding a new user
        const userData = { ...formData };
        if (userData.departmentId) {
          userData.departmentId = parseInt(userData.departmentId, 10);
        } else if (userData.departmentId === "") {
          userData.departmentId = null; // Handle empty selection
        }
        await axiosInstance.post(`/api/users`, userData);
      }
      await fetchUsers();
      // if (activeTab === 'dashboard') await fetchDashboardStats();
      closeModal();
    } catch (err) {
      console.error('Error saving user:', err);
      alert(err.response?.data?.message || 'Failed to save user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitDepartment = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      await axiosInstance.post('/api/departments', { name: formData.name });
      await fetchDepartments(); closeModal();
    } catch (err) {
      console.error('Error saving department:', err);
      alert(err.response?.data?.message || 'Failed to save department');
    } finally { setSubmitting(false); }
  };

  const handleSubmitAttendance = async (e) => {
    e.preventDefault(); setSubmitting(true);
    try {
      const attendancePayload = {
        userId: formData.userId,
        date: formData.date,
        status: formData.status,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        notes: formData.notes,
        minutes: formData.checkIn && formData.checkOut ? calculateWorkMinutes(formData.checkIn, formData.checkOut) : 0
      };
      await axiosInstance.post('/api/attendance', attendancePayload);
      await fetchAttendance();
      // if (activeTab === 'dashboard') await fetchDashboardStats();
      closeModal();
    } catch (err) {
      console.error('Error saving attendance:', err);
      alert(err.response?.data?.message || 'Failed to save attendance');
    } finally { setSubmitting(false); }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await axiosInstance.delete(`/api/users/${id}`);
      await fetchUsers();
      if (activeTab === 'dashboard') await fetchDashboardStats();
    } catch (err) {
      console.error('Error deleting user:', err);
      alert(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleToggleUserStatus = async (id) => {
    try {
      try {
        await axiosInstance.patch(`/api/users/${id}/toggle-status`);
      } catch (e) {
        // fallback: PUT with active flag
        const user = users.find(u => u.id === id);
        await axiosInstance.put(`/api/users/${id}`, { active: !user.active });
      }
      await fetchUsers();
    } catch (err) {
      console.error('Error toggling user status:', err);
      alert(err.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleExport = async (type) => {
    try {
      const response = await axiosInstance.get(`/api/attendance/export/${type}`,
        { params: { month: filters.month + 1, year: filters.year, departmentId: filters.departmentId !== 'all' ? filters.departmentId : undefined }, responseType: 'blob' });
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-${filters.year}-${filters.month + 1}.${response.headers['content-type'].includes('json') ? 'json' : 'csv'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error exporting data:', err);
      alert(`Export failed: ${err.response?.data?.message || err.message || 'Unknown error'}`);
    }
  };

  const handleViewReport = (report) => {
    openModal('viewReport', report);
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm("Delete report?")) return;
    try {
      await axiosInstance.delete(`/api/reports/${id}`);
      fetchWorkReports();
    } catch (err) {
      console.error('Error deleting report:', err);
      alert('Failed to delete report');
    }
  };


  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: FiUsers },
    { id: 'employees', label: 'Employees', icon: FiUsers },
    { id: 'attendance', label: 'Attendance', icon: FiCalendar },
    { id: 'reports', label: 'Work Reports', icon: FiFileText }
  ];

  // stat cards as in original UI
  const statCards = [
    { icon: FiUsers, label: 'Total Employees', value: calculatedStats.totalUsers, colorClass: 'bg-purple-500/20 text-purple-400' },
    { icon: FiUserCheck, label: 'Active Employees', value: calculatedStats.activeUsers, colorClass: 'bg-green-500/20 text-green-400' },
    { icon: FiCheckCircle, label: 'Present Today', value: calculatedStats.presentToday, colorClass: 'bg-blue-500/20 text-blue-400' },
    { icon: FiClock, label: 'Attendance Rate', value: `${calculatedStats.attendanceRate || 0}%`, colorClass: 'bg-orange-500/20 text-orange-400' },
    { icon: FiFileText, label: 'Reports Submitted', value: calculatedStats.reportsSubmitted, colorClass: 'bg-pink-500/20 text-pink-400' },
    { icon: FiUsers, label: 'Departments', value: calculatedStats.departments, colorClass: 'bg-indigo-500/20 text-indigo-400' }
  ];

  const getDepartmentName = (departmentId) => {
    const dept = departments.find(d => d.id === departmentId);
    return dept ? dept.name : "-";
  };

  // render helpers (updated renderTable with automatic row keys)
  const renderTable = (headers, renderRow, data, emptyMessage, loadingFlag) => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-700">
        <thead>
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-700">
          {loadingFlag ? (
            <tr>
              <td colSpan={headers.length} className="px-6 py-4">
                <LoadingSpinner />
              </td>
            </tr>
          ) : data.length > 0 ? (
            data.map((item, idx) =>
              React.cloneElement(renderRow(item, idx), { key: item.id || idx })
            )
          ) : (
            <tr>
              <td colSpan={headers.length} className="px-6 py-4 text-center text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );


  // UI (kept identical structure and styling to your original)
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white">
      <header className="bg-gray-800/50 backdrop-blur-md shadow-lg border-b border-purple-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Left: Logo */}
            <div className="flex-shrink-0">
              <img
                src={Logo}
                alt="AIM Technologies"
                className="h-10 sm:h-12 md:h-14"
              />
            </div>

            {/* Center: Title */}
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Admin Dashboard
            </h1>

            {/* Right: Controls */}
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => {
                  fetchUsers();
                  fetchDepartments();
                  if (activeTab === 'attendance') fetchAttendance();
                  if (activeTab === 'reports') fetchWorkReports();
                }}
                className="p-2 bg-gray-800/50 rounded-lg text-gray-300 hover:text-white transition-colors"
                title="Refresh data"
              >
                <FiRefreshCw className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
              <Logout />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex overflow-x-auto gap-2 mb-6 pb-1">
          {tabs.map(tab => <TabButton key={tab.id} active={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} icon={tab.icon} label={tab.label} />)}
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {errors.stats && <ErrorMessage message={errors.stats} />}

            {/* Stat Cards - Already responsive */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {statCards.map((stat, idx) => <StatCard key={idx} {...stat} loading={loading.stats} />)}
            </div>

            {/* Today's Attendance - With responsive alternatives */}
            <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20">
              <div className="px-4 py-4 border-b border-gray-700">
                <h3 className="text-lg font-medium text-white">Today's Attendance</h3>
              </div>

              {/* Mobile View (Cards) */}
              <div className="p-4 lg:hidden">
                {loading.attendance ? (
                  <LoadingSpinner />
                ) : todayAttendance.length === 0 ? (
                  <div className="text-center py-6 text-gray-400">No attendance data for today</div>
                ) : (
                  <div className="space-y-3">
                    {todayAttendance.map((attendance) => (
                      <div key={attendance.Employee} className="bg-gray-900/50 rounded-lg p-3 border border-gray-800">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-medium text-white">{attendance.Employee}</h4>
                            <p className="text-xs text-gray-400">{attendance.Department || "-"}</p>
                          </div>
                          <span
                            className={`px-2 py-1 text-xs font-semibold rounded-full ${attendance.Status === "PRESENT"
                                ? "bg-green-100 text-green-800"
                                : attendance.Status === "HALF_DAY"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : attendance.Status === "LEAVE"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-red-100 text-red-800"
                              }`}
                          >
                            {attendance.Status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-3">
                          <div className="bg-gray-800/50 p-2 rounded text-sm">
                            <span className="block text-xs text-gray-500 mb-1">Check In</span>
                            <span className="text-gray-300">
                              {attendance.CheckIn ? formatTime(attendance.CheckIn) : "—"}
                            </span>
                          </div>
                          <div className="bg-gray-800/50 p-2 rounded text-sm">
                            <span className="block text-xs text-gray-500 mb-1">Check Out</span>
                            <span className="text-gray-300">
                              {attendance.CheckOut ? formatTime(attendance.CheckOut) : "—"}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 pt-2 border-t border-gray-800 flex justify-end">
                          <span className="text-sm text-purple-400">
                            {attendance.Hours ? `${attendance.Hours}h` : "—"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop View (Table) */}
              <div className="hidden lg:block p-4">
                {renderTable(
                  ['Employee', 'Department', 'Status', 'Check In', 'Check Out', 'Hours'],
                  (attendance) => (
                    <tr key={attendance.Employee} className="hover:bg-gray-700/30">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                        {attendance.Employee}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {attendance.Department || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${attendance.Status === "PRESENT"
                            ? "bg-green-100 text-green-800"
                            : attendance.Status === "HALF_DAY"
                              ? "bg-yellow-100 text-yellow-800"
                              : attendance.Status === "LEAVE"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-red-100 text-red-800"
                            }`}
                        >
                          {attendance.Status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {attendance.CheckIn ? formatTime(attendance.CheckIn) : "—"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {attendance.CheckOut ? formatTime(attendance.CheckOut) : "—"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {attendance.Hours ? `${attendance.Hours}h` : "—"}
                      </td>
                    </tr>
                  ),
                  todayAttendance,
                  "No attendance data for today",
                  loading.attendance
                )}
              </div>
            </div>

            {/* Recent Work Reports - Improved mobile experience */}
            <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20">
              <div className="px-4 py-4 border-b border-gray-700">
                <h3 className="text-lg font-medium text-white">Recent Work Reports</h3>
              </div>
              <div className="p-4">
                {loading.reports ? (
                  <LoadingSpinner />
                ) : workReports.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {workReports.slice(0, 6).map(report => (
                      <div key={report.id} className="bg-gray-900/30 rounded-lg p-4 hover:bg-gray-900/50 transition-colors border border-gray-800/50">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium text-white">{report.user.name}</h4>
                            <p className="text-xs text-gray-400 mt-0.5">{new Date(report.date).toLocaleDateString()}</p>
                          </div>
                          <button
                            onClick={() => openModal('viewReport', report)}
                            className="p-2 bg-gray-800/80 rounded-lg text-purple-400 hover:text-purple-300"
                            aria-label="View report details"
                          >
                            <FiEye className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Report summary with fixed height to maintain consistent card sizes */}
                        <div className="h-16 overflow-hidden">
                          <p className="text-sm text-gray-300 line-clamp-3">{report.summary}</p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-gray-800/50 flex flex-wrap justify-between text-xs text-gray-500">
                          <span className="bg-purple-900/20 px-2 py-1 rounded text-purple-300">
                            {formatMinutesToHours(report.totalMinutes)}
                          </span>
                          <span className="text-gray-500">
                            {new Date(report.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <p>No work reports submitted yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'employees' && (
          <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20">
            <div className="px-4 py-4 border-b border-gray-700">
              <div className="flex flex-col lg:flex-row lg:justify-between gap-4">
                <h3 className="text-lg font-medium text-white">Employee Management</h3>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-grow lg:flex-grow-0">
                    <input
                      type="text"
                      placeholder="Search employees..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full sm:w-64 bg-gray-900/50 border border-gray-700 focus:border-purple-500 rounded-lg pl-10 py-2 text-sm text-gray-300"
                    />
                    <FiSearch className="absolute left-3 top-2.5 h-5 w-5 text-gray-500" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openModal('addDepartment')}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center px-3 sm:px-4 py-2 text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      <FiPlus className="mr-1 sm:mr-2 h-4 sm:h-5 w-4 sm:w-5" />
                      <span className="hidden sm:inline">Add</span> Department
                    </button>
                    <button
                      onClick={() => openModal('addUser')}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center px-3 sm:px-4 py-2 text-sm font-medium rounded-lg text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    >
                      <FiPlus className="mr-1 sm:mr-2 h-4 sm:h-5 w-4 sm:w-5" />
                      <span className="hidden sm:inline">Add</span> Employee
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4">
              {errors.users && <ErrorMessage message={errors.users} onRetry={fetchUsers} />}

              <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={filters.departmentId}
                    onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
                    className="w-full sm:w-auto bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5"
                  >
                    <option value="all">All Departments</option>
                    {departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                  </select>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full sm:w-auto bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilters({ ...filters, sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc' })}
                    className="p-2.5 bg-gray-900/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white"
                  >
                    {filters.sortOrder === 'asc' ? <FiArrowUp /> : <FiArrowDown />}
                  </button>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                    className="flex-1 sm:flex-initial bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5"
                  >
                    <option value="name">Sort by Name</option>
                    <option value="department">Sort by Department</option>
                    <option value="joinDate">Sort by Join Date</option>
                  </select>
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                {renderTable(
                  ['ID', 'Name', 'Email', 'Phone', 'Department', 'Join Date', 'Status', 'Actions'],
                  (user) => (
                    <tr key={user.id} className="hover:bg-gray-700/30">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-purple-300">{user.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">{user.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        <div className="flex items-center">
                          <FiMail className="mr-2 h-4 w-4 text-gray-500" />{user.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.phone ? (
                          <div className="flex items-center">
                            <FiPhone className="mr-2 h-4 w-4 text-gray-500" />{user.phone}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{getDepartmentName(user.departmentId)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.joinDate ? new Date(user.joinDate).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                          {user.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openModal('editUser', user)}
                            className="p-1.5 bg-indigo-500/20 rounded-lg text-indigo-400 hover:text-indigo-300"
                            title="Edit"
                          >
                            <FiEdit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-1.5 bg-red-500/20 rounded-lg text-red-400 hover:text-red-300"
                            title="Delete"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ),
                  filteredUsers,
                  "No employees found",
                  loading.users
                )}
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden">
                {loading.users ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">No employees found</div>
                ) : (
                  <div className="space-y-4">
                    {filteredUsers.map((user) => (
                      <div key={user.id} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="text-white font-medium">{user.name}</h4>
                            <p className="text-sm text-purple-300">ID: {user.id}</p>
                          </div>
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${user.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                            {user.active ? 'Active' : 'Inactive'}
                          </span>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-gray-300">
                            <FiMail className="mr-2 h-4 w-4 text-gray-500" />
                            <span className="truncate">{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="flex items-center text-gray-300">
                              <FiPhone className="mr-2 h-4 w-4 text-gray-500" />
                              {user.phone}
                            </div>
                          )}
                          <div className="flex items-center text-gray-300">
                            <FiUsers className="mr-2 h-4 w-4 text-gray-500" />
                            {getDepartmentName(user.departmentId)}
                          </div>
                          {user.joinDate && (
                            <div className="flex items-center text-gray-300">
                              <FiCalendar className="mr-2 h-4 w-4 text-gray-500" />
                              {new Date(user.joinDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-700">
                          <button
                            onClick={() => openModal('editUser', user)}
                            className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-indigo-500/20 rounded-lg text-indigo-400 hover:text-indigo-300 text-sm"
                          >
                            <FiEdit className="mr-2 h-4 w-4" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-red-500/20 rounded-lg text-red-400 hover:text-red-300 text-sm"
                          >
                            <FiTrash2 className="mr-2 h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20">
            <div className="px-4 py-4 border-b border-gray-700"><h3 className="text-lg font-medium text-white">Attendance Monitoring</h3></div>
            <div className="p-4">
              {errors.attendance && <ErrorMessage message={errors.attendance} onRetry={fetchAttendance} />}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Month</label>
                  <select value={filters.month} onChange={(e) => setFilters({ ...filters, month: parseInt(e.target.value) })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">
                    {MONTHS.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Year</label>
                  <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: parseInt(e.target.value) })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Department</label>
                  <select value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">
                    <option value="all">All Departments</option>
                    {departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                  <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">
                    <option value="all">All Status</option>
                    <option value={AttendanceStatus.PRESENT}>Present</option>
                    <option value={AttendanceStatus.ABSENT}>Absent</option>
                    <option value={AttendanceStatus.HALF_DAY}>Half Day</option>
                    <option value={AttendanceStatus.LEAVE}>Leave</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button onClick={() => handleExport('attendance')} className="bg-gray-900/50 border border-gray-700 hover:bg-gray-700 text-gray-300 px-4 py-2.5 rounded-lg flex items-center w-full justify-center">
                    <FiDownload className="mr-2 h-5 w-5" /> Export Data
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                {loading.attendance ? <LoadingSpinner /> : (
                  attendanceData.length ? (
                    <table className="min-w-full divide-y divide-gray-700">
                      <thead>
                        <tr>
                          <th className="py-3 px-6 text-left text-xs font-medium text-gray-400 uppercase">Employee</th>
                          {Array.from({ length: new Date(filters.year, filters.month + 1, 0).getDate() }, (_, i) => <th key={i + 1} className="p-1 text-center text-xs font-medium text-gray-400">{i + 1}</th>)}
                          <th className="py-3 px-6 text-center text-xs font-medium text-gray-400 uppercase">Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {attendanceData.map(record => (
                          <tr key={record.userId} className="hover:bg-gray-700/30">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">{record.user.name}</td>
                            {record.days.map((day, idx) => (
                              <td key={idx} className="p-1 text-center">
                                <span title={day.notes || day.status} className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs cursor-pointer ${day.status === AttendanceStatus.PRESENT ? 'bg-green-900/30 text-green-400' : day.status === AttendanceStatus.HALF_DAY ? 'bg-yellow-900/30 text-yellow-400' : day.status === AttendanceStatus.LEAVE ? 'bg-blue-900/30 text-blue-400' : 'bg-red-900/20 text-red-400'}`}>
                                  {day.status === AttendanceStatus.PRESENT ? '✓' : day.status === AttendanceStatus.HALF_DAY ? 'H' : day.status === AttendanceStatus.LEAVE ? 'L' : '✗'}
                                </span>
                              </td>
                            ))}
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${record.presentPercentage >= 90 ? 'bg-green-100 text-green-800' : record.presentPercentage >= 70 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                {record.presentDays}/{record.totalDays} ({record.presentPercentage}%)
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <div className="p-4 text-center">No attendance data</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20">
            <div className="px-4 py-4 border-b border-gray-700"><h3 className="text-lg font-medium text-white">Work Report Review</h3></div>
            <div className="p-4">
              {errors.reports && <ErrorMessage message={errors.reports} onRetry={fetchWorkReports} />}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div><label className="block text-sm font-medium text-gray-300 mb-1">Month</label><select value={filters.month} onChange={(e) => setFilters({ ...filters, month: parseInt(e.target.value) })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">{MONTHS.map((month, idx) => <option key={month} value={idx}>{month}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-300 mb-1">Year</label><select value={filters.year} onChange={(e) => setFilters({ ...filters, year: parseInt(e.target.value) })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full">{YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-300 mb-1">Department</label><select value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg p-2.5 w-full"><option value="all">All Departments</option>{departments.map(dept => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-300 mb-1">Search Reports</label><div className="relative"><input type="text" placeholder="Search in reports..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="bg-gray-900/50 border border-gray-700 text-gray-300 text-sm rounded-lg block w-full p-2.5 pl-10" /><FiSearch className="absolute left-3 top-2.5 h-5 w-5 text-gray-500" /></div></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {loading.reports ? <div className="col-span-full"><LoadingSpinner /></div> : workReports.length > 0 ? workReports.map(report => (
                  <div key={report.id} className="bg-gray-900/30 rounded-lg p-4 hover:bg-gray-800/50 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-medium text-white">{report.user.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs text-gray-400">{new Date(report.date).toLocaleDateString()}</p>
                          <span className="px-2 py-0.5 bg-purple-500/20 rounded-full text-xs text-purple-300">{report.user.department?.name || 'No Department'}</span>
                        </div>
                      </div>
                      <button onClick={() => openModal('viewReport', report)} className="p-1.5 bg-gray-800/50 rounded-lg text-purple-400 hover:text-purple-300">
                        <FiEye className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-300 line-clamp-4 h-20 overflow-hidden">{report.summary}</p>
                    <div className="mt-2 flex justify-between text-xs text-gray-500">
                      <span>Hours: {formatMinutesToHours(report.totalMinutes)}</span>
                      <span>{formatDateTime(report.createdAt)}</span>
                    </div>
                  </div>
                )) : <div className="col-span-full text-center py-8 text-gray-400">No work reports found for the selected criteria</div>}
              </div>
            </div>
          </div>
        )}

        {/* Modal */}
        {showModal && ReactDOM.createPortal(
          <div className="fixed inset-0 z-[9999] overflow-hidden">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-gray-900/75"
              onClick={closeModal}
              aria-hidden="true"
            ></div>

            {/* Modal Container */}
            <div className="relative flex items-center justify-center min-h-screen p-4">
              {/* Modal Content Box */}
              <div
                className="bg-gray-800 rounded-lg shadow-xl border border-purple-500/20 w-full max-w-lg mx-auto"
                onClick={(e) => e.stopPropagation()}
                style={{ maxHeight: 'calc(100vh - 40px)', overflow: 'auto' }}
              >
                {/* Add/Edit User Modal */}
                {(modalType === 'addUser' || modalType === 'editUser') && (
                  <form onSubmit={handleSubmitUser}>
                    <div className="p-6">
                      <h3 className="text-lg font-medium text-white mb-4">
                        {modalType === 'addUser' ? 'Add New Employee' : 'Edit Employee'}
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                            placeholder="John Doe"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                            placeholder="john@example.com"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Phone
                          </label>
                          <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                            placeholder="+1 234 567 8900"
                          />
                        </div>

                        {modalType === 'addUser' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">
                              Password <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="password"
                              required
                              value={formData.password}
                              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                              className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                              placeholder="••••••••"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Role <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          >
                            <option value={Role.EMPLOYEE}>Employee</option>
                            <option value={Role.ADMIN}>Admin</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Department <span className="text-red-500">*</span>
                          </label>
                          <select
                            required
                            value={formData.departmentId}
                            onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          >
                            <option value="">Select Department</option>
                            {departments.map(dept => (
                              <option key={dept.id} value={dept.id}>{dept.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Join Date
                          </label>
                          <input
                            type="date"
                            value={formData.joinDate}
                            onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            id="active"
                            checked={formData.active}
                            onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                            className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-700 rounded bg-gray-900"
                          />
                          <label htmlFor="active" className="ml-2 block text-sm text-gray-300">
                            Active Employee
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-900/50 px-6 py-4 flex flex-col-reverse sm:flex-row-reverse sm:justify-start gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-transparent bg-purple-600 text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <>
                            <FiRefreshCw className="animate-spin -ml-1 mr-2 h-4 w-4" />
                            Saving...
                          </>
                        ) : (
                          modalType === 'addUser' ? 'Add Employee' : 'Update Employee'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Add Department Modal */}
                {modalType === 'addDepartment' && (
                  <form onSubmit={handleSubmitDepartment}>
                    <div className="p-6">
                      <h3 className="text-lg font-medium text-white mb-4">
                        Add New Department
                      </h3>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                          Department Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          placeholder="e.g., Engineering, Sales, HR"
                        />
                      </div>
                    </div>

                    <div className="bg-gray-900/50 px-6 py-4 flex flex-col-reverse sm:flex-row-reverse sm:justify-start gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-transparent bg-purple-600 text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <>
                            <FiRefreshCw className="animate-spin -ml-1 mr-2 h-4 w-4" />
                            Creating...
                          </>
                        ) : (
                          'Create Department'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Mark Attendance Modal */}
                {modalType === 'markAttendance' && (
                  <form onSubmit={handleSubmitAttendance}>
                    <div className="p-6">
                      <h3 className="text-lg font-medium text-white mb-4">
                        Mark Attendance for {selectedUser?.name}
                      </h3>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="date"
                            required
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Status <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                          >
                            <option value={AttendanceStatus.PRESENT}>Present</option>
                            <option value={AttendanceStatus.ABSENT}>Absent</option>
                            <option value={AttendanceStatus.HALF_DAY}>Half Day</option>
                            <option value={AttendanceStatus.LEAVE}>Leave</option>
                          </select>
                        </div>

                        {(formData.status === AttendanceStatus.PRESENT || formData.status === AttendanceStatus.HALF_DAY) && (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-1">
                                Check In Time
                              </label>
                              <div className="flex space-x-2">
                                <input
                                  type="time"
                                  value={formData.checkIn ? new Date(formData.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : ''}
                                  onChange={(e) => {
                                    // Combine date and time properly
                                    const [hours, minutes] = e.target.value.split(':').map(Number);
                                    const date = formData.date ? new Date(formData.date) : new Date();
                                    date.setHours(hours, minutes, 0, 0);
                                    setFormData({ ...formData, checkIn: date.toISOString() });
                                  }}
                                  className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-1">
                                Check Out Time
                              </label>
                              <div className="flex space-x-2">
                                <input
                                  type="time"
                                  value={formData.checkOut ? new Date(formData.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : ''}
                                  onChange={(e) => {
                                    // Combine date and time properly
                                    const [hours, minutes] = e.target.value.split(':').map(Number);
                                    const date = formData.date ? new Date(formData.date) : new Date();
                                    date.setHours(hours, minutes, 0, 0);
                                    setFormData({ ...formData, checkOut: date.toISOString() });
                                  }}
                                  className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                                />
                              </div>
                            </div>
                          </>
                        )}

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Notes
                          </label>
                          <textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            rows="3"
                            className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                            placeholder="Any additional notes..."
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-900/50 px-6 py-4 flex flex-col-reverse sm:flex-row-reverse sm:justify-start gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-transparent bg-purple-600 text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <>
                            <FiRefreshCw className="animate-spin -ml-1 mr-2 h-4 w-4" />
                            Saving...
                          </>
                        ) : (
                          'Mark Attendance'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* View Report Modal */}
                {modalType === 'viewReport' && selectedReport && (
                  <div>
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="text-lg font-medium text-white">
                          Work Report Details
                        </h3>
                        <button
                          onClick={closeModal}
                          className="p-1.5 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                        >
                          <FiX className="h-5 w-5 text-gray-300" />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <div className="bg-gray-900/30 rounded-lg p-4">
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className="text-sm text-gray-400">Employee</p>
                              <p className="text-white font-medium">{selectedReport.user.name}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Department</p>
                              <p className="text-white font-medium">{selectedReport.user.department?.name || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Date</p>
                              <p className="text-white font-medium">{new Date(selectedReport.date).toLocaleDateString()}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-400">Total Hours</p>
                              <p className="text-white font-medium">{formatMinutesToHours(selectedReport.totalMinutes)}</p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium text-gray-300 mb-2">Summary</h4>
                          <div className="bg-gray-900/30 rounded-lg p-4">
                            <p className="text-gray-300 whitespace-pre-wrap">{selectedReport.summary}</p>
                          </div>
                        </div>

                        {selectedReport.tasks && selectedReport.tasks.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-300 mb-2">Tasks Completed</h4>
                            <div className="bg-gray-900/30 rounded-lg p-4">
                              <ul className="space-y-2">
                                {selectedReport.tasks.map((task, index) => (
                                  <li key={index} className="flex items-start">
                                    <FiCheckCircle className="h-4 w-4 text-green-400 mt-0.5 mr-2 flex-shrink-0" />
                                    <span className="text-gray-300">{task}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {selectedReport.challenges && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-300 mb-2">Challenges</h4>
                            <div className="bg-gray-900/30 rounded-lg p-4">
                              <p className="text-gray-300 whitespace-pre-wrap">{selectedReport.challenges}</p>
                            </div>
                          </div>
                        )}

                        {selectedReport.notes && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-300 mb-2">Additional Notes</h4>
                            <div className="bg-gray-900/30 rounded-lg p-4">
                              <p className="text-gray-300 whitespace-pre-wrap">{selectedReport.notes}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-gray-900/50 px-6 py-4 flex flex-col-reverse sm:flex-row-reverse sm:justify-start gap-2 border-t border-gray-700">
                      <button
                        onClick={() => handleDeleteReport(selectedReport.id)}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-red-800 bg-red-900/30 text-red-400 hover:bg-red-900/50 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <FiTrash2 className="mr-2 h-4 w-4" />
                        Delete
                      </button>
                      <button
                        onClick={closeModal}
                        className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 rounded-md border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      </div>
    </div>
  );
};

export default Admin;
