// src/components/EmployeeProfile.jsx
import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from 'react-router-dom';
import axiosInstance from "../../utils/axiosInstance";
import { FiUser, FiMail, FiPhone, FiCalendar, FiUsers, FiEdit, FiSave, FiX, FiCheckCircle } from "react-icons/fi";

const EmployeeProfile = () => {
  const { user } = useSelector((state) => state.auth);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [stats, setStats] = useState({
    totalPresent: 0,
    totalWorkHours: 0,
    avgDailyHours: 0,
    reportCount: 0
  });

  // Fetch employee profile data
  const fetchProfile = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const response = await axiosInstance.get(`/api/users/${user.id}`);
      setProfile(response.data);
      setFormData({
        name: response.data.name || "",
        email: response.data.email || "",
        phone: response.data.phone || "",
      });
      
      // Fetch statistics
      fetchStatistics();
    } catch (err) {
      console.error("Error fetching profile:", err);
      setError("Failed to load your profile information");
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics from attendance and reports
  const fetchStatistics = async () => {
    try {
      // Fetch all attendance records for this user
      const attendanceRes = await axiosInstance.get("/api/attendance", {
        params: { userId: user.id }
      });
      
      // Fetch all reports for this user
      const reportsRes = await axiosInstance.get("/api/reports", {
        params: { userId: user.id }
      });
      
      // Calculate stats manually
      const attendance = attendanceRes.data || [];
      const reports = reportsRes.data || [];
      
      // Count present days
      const presentDays = attendance.filter(a => a.status === "PRESENT").length;
      
      // Calculate total work hours
      let totalMinutes = 0;
      attendance.forEach(day => {
        if (day.checkIn && day.checkOut) {
          const start = new Date(day.checkIn);
          const end = new Date(day.checkOut);
          totalMinutes += Math.max(0, Math.floor((end - start) / 60000));
        }
      });
      const totalHours = Math.floor(totalMinutes / 60);
      
      // Calculate average daily hours
      const avgHours = presentDays > 0 ? totalHours / presentDays : 0;
      
      setStats({
        totalPresent: presentDays,
        totalWorkHours: totalHours,
        avgDailyHours: avgHours,
        reportCount: reports.length
      });
    } catch (err) {
      console.error("Error fetching statistics:", err);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchProfile();
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };
const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  
  try {
    // Make sure to preserve the departmentId
    const updateData = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      departmentId: profile.departmentId // Keep the original departmentId
    };
    
    const response = await axiosInstance.put(`/api/users/${user.id}`, updateData);
    
    // Handle the nested response structure
    if (response.data.user) {
      // If response has { message, user } structure
      setProfile(response.data.user);
    } else {
      // Fallback if response is just the user object
      setProfile(response.data);
    }
    
    
    
    setEditing(false);
    await fetchProfile();
    alert("Profile updated successfully!");
  } catch (err) {
    console.error("Error updating profile:", err);
    alert("Failed to update profile. Please try again.");
  } finally {
    setLoading(false);
  }
};

  if (loading && !profile) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-center">
        <p className="text-red-300">{error}</p>
        <button 
          onClick={fetchProfile} 
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white">
      <div className="relative z-10 px-4 py-6 sm:px-6 sm:py-8 max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Employee Profile
          </h1>
          <p className="text-gray-300 text-sm sm:text-base">View and manage your profile information</p>
        </div>
        
        {/* Back button */}
        <div className="mb-6">
          <Link 
            to="/dashboard" 
            className="inline-flex items-center text-purple-400 hover:text-purple-300"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </Link>
        </div>

        <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl border border-purple-500/20 overflow-hidden">
          <div className="px-4 py-4 border-b border-gray-700 flex justify-between items-center">
            <h2 className="text-lg font-medium text-white">Employee Profile</h2>
            {!editing ? (
              <button 
                onClick={() => setEditing(true)}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm flex items-center"
              >
                <FiEdit className="mr-1" /> Edit Profile
              </button>
            ) : (
              <button 
                onClick={() => setEditing(false)}
                className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm flex items-center"
              >
                <FiX className="mr-1" /> Cancel
              </button>
            )}
          </div>

          <div className="p-4 md:p-6">
            {!editing ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Profile Image and Personal Info */}
                <div className="md:col-span-1">
                  <div className="flex flex-col items-center">
                    <div className="h-32 w-32 rounded-full overflow-hidden bg-gray-700 mb-4">
                      <div className="h-full w-full flex items-center justify-center bg-purple-900/50">
                        <FiUser className="h-16 w-16 text-gray-400" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-white">{profile.name}</h3>
                    <p className="text-purple-400">{profile.role}</p>
                    <p className="text-gray-400 text-sm mt-1">
                      ID: {profile.id}
                    </p>
                    <div className="mt-2 px-2 py-1 bg-green-900/30 rounded-full flex items-center">
                      <FiCheckCircle className="h-4 w-4 text-green-400 mr-1" />
                      <span className="text-green-400 text-xs">{profile.active ? 'Active' : 'Inactive'}</span>
                    </div>
                  </div>
                </div>

                {/* Employment Details */}
                <div className="md:col-span-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-gray-900/30 p-4 rounded-lg">
                      <div className="flex items-center mb-1">
                        <FiMail className="mr-2 text-gray-400" />
                        <span className="text-gray-300 text-sm">Email</span>
                      </div>
                      <p className="text-white">{profile.email}</p>
                    </div>

                    <div className="bg-gray-900/30 p-4 rounded-lg">
                      <div className="flex items-center mb-1">
                        <FiPhone className="mr-2 text-gray-400" />
                        <span className="text-gray-300 text-sm">Phone</span>
                      </div>
                      <p className="text-white">{profile.phone || "Not provided"}</p>
                    </div>

                    <div className="bg-gray-900/30 p-4 rounded-lg">
                      <div className="flex items-center mb-1">
                        <FiCalendar className="mr-2 text-gray-400" />
                        <span className="text-gray-300 text-sm">Join Date</span>
                      </div>
                      <p className="text-white">
                        {profile.joinDate ? new Date(profile.joinDate).toLocaleDateString() : "Not available"}
                      </p>
                    </div>

                    <div className="bg-gray-900/30 p-4 rounded-lg">
                      <div className="flex items-center mb-1">
                        <FiUsers className="mr-2 text-gray-400" />
                        <span className="text-gray-300 text-sm">Department</span>
                      </div>
                      <p className="text-white">{profile.department?.name || "Not assigned"}</p>
                    </div>
                  </div>

                  {/* Performance Metrics */}
                  <div className="mt-6">
                    <h4 className="text-gray-300 mb-3 text-sm font-medium">Performance Statistics</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-gray-900/30 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-400">{stats.totalPresent}</p>
                        <p className="text-xs text-gray-400">Days Present</p>
                      </div>
                      <div className="bg-gray-900/30 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-400">{stats.totalWorkHours}</p>
                        <p className="text-xs text-gray-400">Total Hours</p>
                      </div>
                      <div className="bg-gray-900/30 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-400">{stats.avgDailyHours.toFixed(1)}</p>
                        <p className="text-xs text-gray-400">Avg Hours/Day</p>
                      </div>
                      <div className="bg-gray-900/30 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-400">{stats.reportCount}</p>
                        <p className="text-xs text-gray-400">Reports Submitted</p>
                      </div>
                    </div>
                  </div>

                  {/* Created and Updated dates */}
                  <div className="mt-6 bg-gray-900/30 p-4 rounded-lg">
                    <h4 className="text-gray-300 mb-2 text-sm font-medium">Account Information</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400">Created At</p>
                        <p className="text-white">{new Date(profile.createdAt).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Last Updated</p>
                        <p className="text-white">{new Date(profile.updatedAt).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Edit Form */
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg flex items-center"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <FiSave className="mr-2" /> Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;