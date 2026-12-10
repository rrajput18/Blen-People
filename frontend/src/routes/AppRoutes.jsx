import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import MyAttendancePage from '../pages/employee/MyAttendancePage';
import AttendanceManagementPage from '../pages/shared/AttendanceManagementPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import useAuth from '../hooks/useAuth';

const RoleHomeRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin/attendance" replace />;
  if (user?.role === 'manager') return <Navigate to="/manager/attendance" replace />;
  return <Navigate to="/attendance/my" replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<RoleHomeRedirect />} />
        <Route path="/attendance/my" element={<MyAttendancePage />} />
        <Route
          path="/manager/attendance"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <AttendanceManagementPage mode="manager" />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/attendance"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <AttendanceManagementPage mode="admin" />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
