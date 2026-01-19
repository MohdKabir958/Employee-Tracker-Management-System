// src/components/LogoutButton.jsx
import React, { useState } from "react";
import axiosInstance from "../../utils/axiosInstance";
import { useNavigate } from "react-router-dom";

const Logout = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    setLoading(true);
    setError("");

    try {
      // No need to send token; cookie will be sent automatically
      const res = await axiosInstance.post("/api/auth/logout");

      if (res.status === 200) {
        // Remove access token from localStorage
        localStorage.removeItem("accessToken");

        // Navigate to login or home
        navigate("/");
      }
    } catch (err) {
      console.error("Logout error:", err);
      setError("Something went wrong while logging out.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
      <button
        onClick={handleLogout}
        disabled={loading}
        className={`px-4 py-2 rounded-lg text-white font-semibold transition-all
          ${loading ? "bg-gray-500 cursor-not-allowed" : "bg-red-600 hover:bg-red-700"}`}
      >
        {loading ? "Logging out..." : "Logout"}
      </button>
    </div>
  );
};

export default Logout;
