// src/pages/Login.jsx
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { setUser } from "../store/authSlice";
import axiosInstance from "../../utils/axiosInstance.js";
import { useNavigate } from "react-router-dom";
import Logo from "../assets/aimlogo.png"

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError("Email and password are required!");
      return;
    }

    setLoading(true);
    try {
      const response = await axiosInstance.post("/api/auth/login", formData);
      const { user, accessToken } = response.data;

      // Update Redux store
      dispatch(setUser({ user, accessToken }));
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("accessToken", accessToken);

      // Navigate based on role
      if (user.role === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-black flex items-center justify-center overflow-hidden">
      {/* Purple Glow */}
      <div className="absolute bottom-0 w-full h-64 bg-purple-700 opacity-30 blur-2xl"></div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-6xl flex flex-col md:flex-row rounded-2xl shadow-lg shadow-purple-500/30 overflow-hidden">
        {/* Left Side - Branding */}
        <div className="w-full md:w-5/12 bg-gray-900 p-8 flex flex-col items-center justify-center">
          <img 
            src={Logo}
            alt="AIM Technologies" 
            className="h-25 mb-8" 
          />
          <h1 className="text-3xl sm:text-4xl font-bold text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
            Employee Tracker System
          </h1>
          <p className="text-gray-300 text-center max-w-md">
            Manage attendance, track time, and submit work reports efficiently with our comprehensive tracking solution.
          </p>
        </div>

        {/* Right Side - Login Form */}
        <div className="w-full md:w-7/12 bg-black bg-opacity-90 border-t md:border-l md:border-t-0 border-purple-600/30 p-8 md:p-12">
          <h2 className="text-2xl font-bold text-purple-400 mb-8 text-center md:text-left">
            Login to Your Account
          </h2>

          {error && (
            <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3 mb-6">
              <p className="text-red-400 text-sm text-center">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Email Address</label>
              <input
                type="email"
                name="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-gray-900/70 border border-purple-500/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Password</label>
              <input
                type="password"
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-gray-900/70 border border-purple-500/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
              />
            </div>

            {/* Buttons */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white
                cursor-pointer font-semibold rounded-lg shadow-md transition disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Logging in...
                  </span>
                ) : (
                  "Login"
                )}
              </button>

              <div className="mt-4 text-center">
                <span className="text-gray-400">Don't have an account ?</span>
                <p className="text-gray-400">Contact Kiran Sir</p>
              </div>
              
              {/* <button
                type="button"
                className="mt-3 w-full py-3 bg-gray-700 hover:bg-gray-600
                cursor-pointer text-white font-semibold rounded-lg transition"
                onClick={() => window.location.href = '/signup'}
              >
                Create Account
              </button> */}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;