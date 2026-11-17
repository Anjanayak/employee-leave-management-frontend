
import React, { useContext } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import { AuthProvider, AuthContext } from './context/AuthContext';

import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';

// Authentication
import { Login } from './pages/Login';

// Admin pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { EmployeeManagement } from './pages/admin/EmployeeManagement';
import { ManagerManagement } from './pages/admin/ManagerManagement';
import { Holidays } from './pages/admin/Holidays';
import { AuditLogs } from './pages/admin/AuditLogs';

// Manager pages
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { ManagerDecisions } from './pages/manager/ManagerDecisions';
import { Notifications } from './pages/manager/Notifications';

// Employee pages
import { EmployeeDashboard } from './pages/employee/EmployeeDashboard';
import { ApplyLeave } from './pages/employee/ApplyLeave';
import { LeaveHistory } from './pages/employee/LeaveHistory';
import EmployeeLeaveHistory from './pages/manager/EmployeeLeaveHistory';
import ManagerLeaveRequestsPage from './pages/manager/ManagerLeaveRequestsPage';
import EmployeeNotifications from './pages/employee/EmployeeNotifications';
import EmployeeDetailsPage from './pages/manager/EmployeeDetailsPage';


// Redirect according to logged-in user's role
const RootRedirect = () => {
  const { user } = useContext(AuthContext);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case 'ADMIN':
      return <Navigate to="/admin/dashboard" replace />;

    case 'MANAGER':
      return <Navigate to="/manager/dashboard" replace />;

    case 'EMPLOYEE':
      return <Navigate to="/employee/dashboard" replace />;

    default:
      return <Navigate to="/login" replace />;
  }
};


function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>

          {/* ================= AUTHENTICATION ================= */}

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/"
            element={<RootRedirect />}
          />


          {/* ================= ADMIN ROUTES ================= */}

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/employees"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <EmployeeManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/managers"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <ManagerManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/holidays"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Holidays />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AuditLogs />
              </ProtectedRoute>
            }
          />


          {/* ================= MANAGER ROUTES ================= */}

          <Route
            path="/manager/dashboard"
            element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/manager/decisions"
            element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <ManagerDecisions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/manager/notifications"
            element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Notifications />
              </ProtectedRoute>
            }
          />


          {/* ================= EMPLOYEE ROUTES ================= */}

          <Route
            path="/employee/dashboard"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE']}>
                <EmployeeDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee/apply"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE']}>
                <ApplyLeave />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee/history"
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE']}>
                <LeaveHistory />
              </ProtectedRoute>
            }
          />


          {/* ================= INVALID ROUTES ================= */}

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

          <Route
            path="/manager/employees/:employeeUserId/leaves"
            element={<EmployeeLeaveHistory />}
          />

          <Route
            path="/manager/leave-requests"
            element={<ManagerLeaveRequestsPage />}
          />
        
          <Route
            path="/employee/notifications"
            element={<EmployeeNotifications />}
          />

          <Route
            path="/manager/employees"
            element={<EmployeeDetailsPage />}
          />
        </Routes>

        
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
