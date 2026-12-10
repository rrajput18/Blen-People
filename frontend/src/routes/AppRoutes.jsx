import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import MyAttendancePage from '../pages/employee/MyAttendancePage';
import MyLeavesPage from '../pages/employee/MyLeavesPage';
import AttendanceManagementPage from '../pages/shared/AttendanceManagementPage';
import LeaveManagementPage from '../pages/shared/LeaveManagementPage';
import EmployeesPage from '../pages/admin/EmployeesPage';
import DepartmentsPage from '../pages/admin/DepartmentsPage';
import LeaveTypesPage from '../pages/admin/LeaveTypesPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import useAuth from '../hooks/useAuth';

const RoleHomeRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin/employees" replace />;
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
        <Route path="/leaves" element={<MyLeavesPage />} />

        <Route
          path="/manager/attendance"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <AttendanceManagementPage mode="manager" />
            </RoleRoute>
          }
        />
        <Route
          path="/manager/leaves"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <LeaveManagementPage mode="manager" />
            </RoleRoute>
          }
        />

        <Route
          path="/admin/employees"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <EmployeesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/departments"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <DepartmentsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/leave-types"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <LeaveTypesPage />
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
        <Route
          path="/admin/leaves"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <LeaveManagementPage mode="admin" />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
