// src/Dashboard.jsx
import React, { useState, useEffect } from "react";
import axiosInstance from "../../utils/axiosInstance";
import Logout from "../components/Logout";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FiCalendar, FiClock, FiFileText, FiCheck, FiX, FiUser } from "react-icons/fi";
import Logo from "../assets/aimlogo.png"

const Dashboard = () => {
  const [currentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [attendanceData, setAttendanceData] = useState({});
  const [workReports, setWorkReports] = useState({});
  const [currentReport, setCurrentReport] = useState("");
  const [viewMode, setViewMode] = useState("today");
  const { user } = useSelector((state) => state.auth);

  const formatDate = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Fetch attendance & reports
  const fetchDashboardData = async () => {
    try {
      const [attRes, reportRes] = await Promise.all([
        axiosInstance.get("/api/attendance"),
        axiosInstance.get("/api/reports"),
      ]);

      const attendanceNormalized = Object.fromEntries(
        attRes.data.map((a) => [a.date.split("T")[0], a])
      );

      // Keep workReports in state but do NOT prefill textarea
      const reportsNormalized = Object.fromEntries(
        reportRes.data.map((r) => [r.date.split("T")[0], r])
      );

      setAttendanceData(attendanceNormalized);
      setWorkReports(reportsNormalized);
      setCurrentReport(""); // Always start with empty textarea
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    }
  };

  useEffect(() => {
    if (user?.id) fetchDashboardData();
  }, [user]);

  const calculateWorkHours = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return "0h 0m";
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    let diff = end - start;
    if (diff < 0) diff += 24 * 60 * 60 * 1000;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const officeLocation = { lat: 17.438432, lng: 78.445261 };

  // Calculate distance between two coordinates using Haversine formula
  const getDistanceFromOffice = (lat, lng) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371e3; // meters
    const φ1 = toRad(officeLocation.lat);
    const φ2 = toRad(lat);
    const Δφ = toRad(lat - officeLocation.lat);
    const Δλ = toRad(lng - officeLocation.lng);

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) *
      Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // in meters
    return distance;
  };

  const handleMarkAttendance = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const distance = getDistanceFromOffice(latitude, longitude);

        // Allow extra buffer based on GPS accuracy
        const allowedRadius = 150; // meters
        if (distance > allowedRadius + accuracy) {
          alert("❌ You are not at the office. Attendance can only be marked on-site.");
          return;
        }

        const dateKey = formatDate(selectedDate);
        if (dateKey > formatDate(new Date())) {
          return alert("Future dates not allowed!");
        }

        try {
          const res = await axiosInstance.post("/api/attendance");
          setAttendanceData((prev) => ({
            ...prev,
            [dateKey]: res.data.attendance
          }));
        } catch (err) {
          alert("Error marking attendance. You might have already marked it.");
          console.error("Error marking attendance:", err);
        }
      },
      () => {
        alert("❌ Unable to fetch your location. Please allow location access.");
      }
    );
  };

  const handleCheckIn = async () => {
    const dateKey = formatDate(new Date());

    try {
      const res = await axiosInstance.post("/api/attendance");

      // Update local state with the returned attendance
      setAttendanceData((prev) => ({
        ...prev,
        [dateKey]: res.data.attendance,
      }));
    } catch (err) {
      console.error("Error during check-in:", err);
      alert("Unable to check in. You might have already checked in today.");
    }
  };

  const handleCheckOut = async () => {
    const dateKey = formatDate(new Date());

    const checkIn = attendanceData[dateKey]?.checkIn;
    if (!checkIn) return alert("You must check in first!");

    try {
      const res = await axiosInstance.post("/api/attendance");

      // Update local state with the returned attendance
      setAttendanceData((prev) => ({
        ...prev,
        [dateKey]: res.data.attendance,
      }));
    } catch (err) {
      console.error("Error during check-out:", err);
      alert("Unable to check out. You might have already checked out today.");
    }
  };

  const handleSubmitReport = async () => {
    const dateKey = formatDate(selectedDate);
    if (!currentReport.trim()) return alert("Please write a work report!");

    try {
      const checkIn = attendanceData[dateKey]?.checkIn;
      const checkOut = attendanceData[dateKey]?.checkOut;
      let totalMinutes = 0;

      if (checkIn && checkOut) {
        totalMinutes = Math.floor((new Date(checkOut) - new Date(checkIn)) / 60000);
      }

      const res = await axiosInstance.post("/api/reports", {
        date: dateKey,
        summary: currentReport,
        totalMinutes,
      });

      setWorkReports((prev) => ({ ...prev, [dateKey]: res.data.report }));
      setCurrentReport(""); // Clear textarea
    } catch (err) {
      console.error("Error submitting report:", err);
      alert("Unable to submit report. Try again.");
    }
  };

  const getMonthDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
    return days;
  };

  const getMonthlyStats = () => {
    const days = getMonthDays(selectedDate);
    let presentDays = 0;
    let totalHours = 0;
    let reportsSubmitted = 0;

    days.forEach((day) => {
      const dateKey = formatDate(day);
      if (attendanceData[dateKey]?.status === "PRESENT") presentDays++;
      if (workReports[dateKey]?.summary) reportsSubmitted++;
      if (attendanceData[dateKey]?.checkIn && attendanceData[dateKey]?.checkOut) {
        const workTime = calculateWorkHours(attendanceData[dateKey].checkIn, attendanceData[dateKey].checkOut);
        const hours = parseInt(workTime.split("h")[0]);
        totalHours += hours;
      }
    });

    return { presentDays, totalHours, reportsSubmitted, totalDays: days.length };
  };

  const stats = getMonthlyStats();
  const dateKey = formatDate(selectedDate);
  const isToday = dateKey === formatDate(new Date());
  const isFutureDate = dateKey > formatDate(new Date());

  const hasCheckedOut = attendanceData[dateKey]?.checkOut;

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white">
      <div className="relative z-10 px-4 py-6 sm:px-6 sm:py-8 max-w-7xl mx-auto">
        {/* Responsive Header */}
        <header className="mb-8">
          {/* Large Screens (md and up) */}
          <div className="hidden md:flex items-center justify-between">
            {/* Left: Logo */}
            <div>
              <img
                src={Logo}
                alt="AIM Technologies"
                className=" rounded-md h-18"
              />
            </div>

            {/* Center: Welcome Message */}
            <div className="text-center">
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Welcome, {user?.name || 'Employee'}
              </h1>
              <p className="text-gray-300 text-sm mt-1">
                Track your attendance, time, and work reports
              </p>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center space-x-4">
              <Link
                to="/profile"
                className="w-10 h-10 rounded-full bg-gray-800/70 hover:bg-gray-700/70 flex items-center justify-center transition-colors"
                title="My Profile"
              >
                <FiUser className="h-5 w-5 text-purple-400" />
              </Link>
              <Logout />
            </div>
          </div>

          {/* Small Screens (mobile) */}
          <div className="md:hidden">
            {/* Top Row: Logo and Actions */}
            <div className="flex items-center justify-between mb-4">
                <img
                src={Logo}
                alt="AIM Technologies"
                className=" rounded-md h-18"
              />

              <div className="flex items-center space-x-2">
                <Link
                  to="/profile"
                  className="w-9 h-9 rounded-full bg-gray-800/70 hover:bg-gray-700/70 flex items-center justify-center transition-colors"
                  title="My Profile"
                >
                  <FiUser className="h-4 w-4 text-purple-400" />
                </Link>
                <Logout />
              </div>
            </div>

            {/* Bottom Row: Welcome Message */}
            <div className="text-center">
              <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Welcome, {user?.name || 'Employee'}
              </h1>
              <p className="text-gray-300 text-xs mt-1">
                Track your attendance, time, and work reports
              </p>
            </div>
          </div>
        </header>

        {/* View Toggle */}
        <div className="flex justify-center mb-6">
          <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-1 inline-flex">
            <button
              onClick={() => setViewMode('today')}
              className={`px-4 py-2.5 rounded-lg transition-all font-medium ${viewMode === 'today'
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              Today's View
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-4 py-2.5 rounded-lg transition-all font-medium ${viewMode === 'month'
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              Monthly View
            </button>
          </div>
        </div>

{viewMode === 'today' && (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
    {/* Attendance Card */}
    <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-5 border border-purple-500/20">
      <div className="flex items-center mb-4">
        <FiCalendar className="h-5 w-5 text-purple-400 mr-2" />
        <h2 className="text-lg font-semibold">Attendance</h2>
      </div>
      
      <input
        type="date"
        value={formatDate(selectedDate)}
        onChange={(e) => setSelectedDate(new Date(e.target.value))}
        max={formatDate(new Date())}
        className="w-full mb-4 p-2.5 rounded-lg bg-gray-900/50 border border-purple-500/20 focus:border-purple-500 focus:outline-none"
      />
      
      <div className="mb-4 p-4 bg-gray-900/50 rounded-lg">
        <p className="text-sm text-gray-400 mb-1">Status for {selectedDate.toLocaleDateString()}</p>
        <p className={`text-lg font-semibold flex items-center ${attendanceData[dateKey]?.status === "PRESENT" ? 'text-green-400' : 'text-gray-500'}`}>
          {attendanceData[dateKey]?.status === "PRESENT" ? (
            <>
              <FiCheck className="mr-2" /> Present
            </>
          ) : (
            <>
              <FiX className="mr-2" /> Absent
            </>
          )}
        </p>
      </div>
      
      {/* Warning for past dates */}
      {!isToday && !isFutureDate && (
        <div className="p-3 mb-4 bg-yellow-900/20 border border-yellow-800/30 rounded-lg">
          <p className="text-sm text-yellow-300 flex items-start">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>You cannot mark attendance for past dates.</span>
          </p>
        </div>
      )}
      
      <button
        onClick={handleMarkAttendance}
        disabled={attendanceData[dateKey]?.status === "PRESENT" || isFutureDate || !isToday}
        className={`w-full py-3 rounded-lg font-medium transition-all ${
          attendanceData[dateKey]?.status === "PRESENT" || isFutureDate || !isToday
            ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
            : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700'
        }`}
      >
        {attendanceData[dateKey]?.status === "PRESENT" 
          ? 'Already Marked' 
          : !isToday && !isFutureDate 
            ? 'Past Date - Cannot Mark' 
            : isFutureDate 
              ? 'Future Date - Cannot Mark' 
              : 'Mark Present'
        }
      </button>
    </div>

    {/* Time Tracking Card */}
    <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-5 border border-purple-500/20">
      <div className="flex items-center mb-4">
        <FiClock className="h-5 w-5 text-purple-400 mr-2" />
        <h2 className="text-lg font-semibold">Time Tracking</h2>
      </div>
      
      {/* Warning for non-today dates */}
      {!isToday && (
        <div className="p-3 mb-4 bg-yellow-900/20 border border-yellow-800/30 rounded-lg">
          <p className="text-sm text-yellow-300 flex items-start">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>Time tracking is only available for today's date.</span>
          </p>
        </div>
      )}
      
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleCheckIn}
            disabled={!isToday || attendanceData[dateKey]?.status !== "PRESENT" || attendanceData[dateKey]?.checkIn || hasCheckedOut}
            className={`py-3 rounded-lg font-medium transition-all ${
              !isToday || attendanceData[dateKey]?.status !== "PRESENT" || attendanceData[dateKey]?.checkIn || hasCheckedOut
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            Check In
          </button>
          <button
            onClick={handleCheckOut}
            disabled={!isToday || !attendanceData[dateKey]?.checkIn || attendanceData[dateKey]?.checkOut}
            className={`py-3 rounded-lg font-medium transition-all ${
              !isToday || !attendanceData[dateKey]?.checkIn || attendanceData[dateKey]?.checkOut
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            Check Out
          </button>
        </div>

        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Check In:</span>
            <span className="font-mono bg-gray-800/50 px-3 py-1 rounded-md">
              {attendanceData[dateKey]?.checkIn 
                ? new Date(attendanceData[dateKey].checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : '--:--'
              }
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Check Out:</span>
            <span className="font-mono bg-gray-800/50 px-3 py-1 rounded-md">
              {attendanceData[dateKey]?.checkOut 
                ? new Date(attendanceData[dateKey].checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : '--:--'
              }
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-gray-700">
            <span className="text-gray-400">Work Hours:</span>
            <span className="font-semibold text-purple-400 bg-purple-900/20 px-3 py-1 rounded-md">
              {attendanceData[dateKey]?.checkIn && attendanceData[dateKey]?.checkOut
                ? calculateWorkHours(attendanceData[dateKey].checkIn, attendanceData[dateKey].checkOut)
                : '0h 0m'
              }
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* Work Report Card */}
    <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-5 border border-purple-500/20">
      <div className="flex items-center mb-4">
        <FiFileText className="h-5 w-5 text-purple-400 mr-2" />
        <h2 className="text-lg font-semibold">Work Report</h2>
      </div>
      
      {/* Warning for past dates with no attendance */}
      {(!isToday && !attendanceData[dateKey]?.status === "PRESENT") && (
        <div className="p-3 mb-4 bg-yellow-900/20 border border-yellow-800/30 rounded-lg">
          <p className="text-sm text-yellow-300 flex items-start">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>
              {!isToday ? "Work reports for past dates can only be viewed, not edited." : "Reports can only be submitted for days you were present."}
            </span>
          </p>
        </div>
      )}
      
      <textarea
        value={currentReport}
        onChange={(e) => setCurrentReport(e.target.value)}
        placeholder={!isToday ? "Reports for past dates cannot be edited" : "Describe your work activities..."}
        disabled={!isToday}
        className={`w-full h-36 p-3 rounded-lg bg-gray-900/50 border border-purple-500/20 focus:border-purple-500 focus:outline-none resize-none ${!isToday ? 'opacity-70 cursor-not-allowed' : ''}`}
      />
      
      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-gray-400">
          {currentReport.length} characters
        </span>
        <button
          onClick={handleSubmitReport}
          disabled={attendanceData[dateKey]?.status !== "PRESENT" || !currentReport.trim() || !isToday}
          className={`px-5 py-2.5 rounded-lg font-medium transition-all ${
            attendanceData[dateKey]?.status !== "PRESENT" || !currentReport.trim() || !isToday
              ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700'
          }`}
        >
          {!isToday ? "Past Date - Cannot Submit" : "Submit Report"}
        </button>
      </div>
    </div>
  </div>
)}

        {viewMode === 'month' && (
          <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-5 border border-purple-500/20">
            <div className="flex items-center mb-5">
              <FiCalendar className="h-5 w-5 text-purple-400 mr-2" />
              <h2 className="text-lg font-semibold">Monthly View - {selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
            </div>

            <div className="mb-5">
              <input
                type="month"
                value={`${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`}
                onChange={(e) => {
                  const [year, month] = e.target.value.split('-');
                  setSelectedDate(new Date(year, month - 1, 1));
                }}
                className="p-2.5 rounded-lg bg-gray-900/50 border border-purple-500/20 focus:border-purple-500 focus:outline-none"
              />
            </div>

            {/* Desktop View (md and up) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-900/70 text-gray-300">
                    <th className="p-2.5 border border-gray-700 text-left">Date</th>
                    <th className="p-2.5 border border-gray-700 text-left">Attendance</th>
                    <th className="p-2.5 border border-gray-700 text-left">Work Hours</th>
                    <th className="p-2.5 border border-gray-700 text-left">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {getMonthDays(selectedDate).map((day) => {
                    const dateKey = formatDate(day);
                    const attendance = attendanceData[dateKey];
                    const report = workReports[dateKey];
                    const isSunday = day.getDay() === 0;

                    return (
                      <tr
                        key={dateKey}
                        className={`
                  hover:bg-gray-900/70 transition-colors 
                  ${isSunday ? 'bg-red-900/20 text-red-200' : 'odd:bg-gray-900/50 even:bg-gray-900/30'}
                `}
                      >
                        <td className="p-2.5 border border-gray-700">
                          {day.getDate()} {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day.getDay()]}
                          {isSunday && <span className="ml-2 text-xs bg-red-900/40 px-1.5 py-0.5 rounded">Weekend</span>}
                        </td>
                        <td className={`p-2.5 border border-gray-700 ${attendance?.status === "PRESENT" ? 'text-green-400' : 'text-gray-500'}`}>
                          {attendance?.status === "PRESENT" ? (
                            <div className="flex items-center">
                              <FiCheck className="mr-2" /> Present
                            </div>
                          ) : (
                            <div className="flex items-center">
                              <FiX className="mr-2" /> Absent
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 border border-gray-700 font-mono">
                          {attendance?.checkIn && attendance?.checkOut
                            ? calculateWorkHours(attendance.checkIn, attendance.checkOut)
                            : '--:--'}
                        </td>
                        <td className="p-2.5 border border-gray-700">
                          {report?.summary ? (
                            <div className="max-h-20 overflow-y-auto">
                              <p className="text-sm">{report.summary}</p>
                            </div>
                          ) : (
                            <span className="text-gray-500">--</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile View (small screens) */}
            <div className="md:hidden">
              <div className="space-y-3">
                {getMonthDays(selectedDate).map((day) => {
                  const dateKey = formatDate(day);
                  const attendance = attendanceData[dateKey];
                  const report = workReports[dateKey];
                  const isSunday = day.getDay() === 0;

                  return (
                    <div
                      key={dateKey}
                      className={`p-3 rounded-lg ${isSunday ? 'bg-red-900/20 text-red-200' : 'bg-gray-900/50'
                        }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center">
                          <span className="text-lg font-bold">{day.getDate()}</span>
                          <span className="ml-2 text-sm">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day.getDay()]}
                          </span>
                          {isSunday && (
                            <span className="ml-2 text-xs bg-red-900/40 px-1.5 py-0.5 rounded">
                              Weekend
                            </span>
                          )}
                        </div>
                        <span className={`text-sm font-medium ${attendance?.status === "PRESENT" ? 'text-green-400' : 'text-gray-500'
                          }`}>
                          {attendance?.status === "PRESENT" ? (
                            <div className="flex items-center">
                              <FiCheck className="mr-1" /> Present
                            </div>
                          ) : (
                            <div className="flex items-center">
                              <FiX className="mr-1" /> Absent
                            </div>
                          )}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                        <div className="bg-gray-900/50 p-2 rounded">
                          <p className="text-xs text-gray-400">Work Hours</p>
                          <p className="font-mono">
                            {attendance?.checkIn && attendance?.checkOut
                              ? calculateWorkHours(attendance.checkIn, attendance.checkOut)
                              : '--:--'}
                          </p>
                        </div>

                        {report?.summary && (
                          <div className="bg-gray-900/50 p-2 rounded">
                            <p className="text-xs text-gray-400">Report</p>
                            <p className="truncate">{report.summary}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 p-4 bg-gray-900/50 rounded-lg">
              <h3 className="text-md font-medium text-purple-400 mb-2">Month Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-900/50 p-3 rounded-lg text-center">
                  <p className="text-xs text-gray-400 mb-1">Attendance</p>
                  <p className="text-lg font-bold">{stats.presentDays} / {stats.totalDays} days</p>
                  <p className="text-xs text-gray-400">
                    {Math.round((stats.presentDays / stats.totalDays) * 100)}% present
                  </p>
                </div>
                <div className="bg-gray-900/50 p-3 rounded-lg text-center">
                  <p className="text-xs text-gray-400 mb-1">Work Hours</p>
                  <p className="text-lg font-bold">{stats.totalHours} hours</p>
                  <p className="text-xs text-gray-400">
                    {stats.presentDays > 0 ? Math.round((stats.totalHours / stats.presentDays) * 10) / 10 : 0} hours/day
                  </p>
                </div>
                <div className="bg-gray-900/50 p-3 rounded-lg text-center">
                  <p className="text-xs text-gray-400 mb-1">Reports</p>
                  <p className="text-lg font-bold">{stats.reportsSubmitted} submitted</p>
                  <p className="text-xs text-gray-400">
                    {stats.presentDays > 0 ? Math.round((stats.reportsSubmitted / stats.presentDays) * 100) : 0}% completion
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;