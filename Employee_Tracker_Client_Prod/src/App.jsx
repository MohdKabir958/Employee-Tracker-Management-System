import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Admin from "./pages/Admin";
import EmployeeProfile from "./components/EmployeeProfile";
import ErrorFound from "./components/ErrorFound";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      {/* <Route path="/signup" element={<Signup />} /> */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
           </ProtectedRoute>
        }
      />
         <Route path="/admin" element={
           <ProtectedRoute>
          <Admin />
          </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
            <EmployeeProfile />
            </ProtectedRoute>
            } />

            <Route
            path="*"
            element={
           <ErrorFound />
            }
            />
    </Routes>
  );
}

export default App;
