import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/auth/LoginPage';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage';
import EmployeeDashboard from '../pages/employee/EmployeeDashboard';
import MyAttendancePage from '../pages/employee/MyAttendancePage';
import AttendanceHistoryPage from '../pages/employee/AttendanceHistoryPage';
import ApplyLeavePage from '../pages/employee/ApplyLeavePage';
import MyLeavesPage from '../pages/employee/MyLeavesPage';
import LeaveBalancePage from '../pages/employee/LeaveBalancePage';
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import TeamMembersPage from '../pages/manager/TeamMembersPage';
import TeamMemberDetailPage from '../pages/manager/TeamMemberDetailPage';
import AttendanceReportsPage from '../pages/manager/AttendanceReportsPage';
import AdminDashboard from '../pages/admin/AdminDashboard';
import EmployeesPage from '../pages/admin/EmployeesPage';
import EmployeeFormPage from '../pages/admin/EmployeeFormPage';
import DepartmentsPage from '../pages/admin/DepartmentsPage';
import LeaveTypesPage from '../pages/admin/LeaveTypesPage';
import ReportsAnalyticsPage from '../pages/admin/ReportsAnalyticsPage';
import SettingsPage from '../pages/admin/SettingsPage';
import AttendanceManagementPage from '../pages/shared/AttendanceManagementPage';
import LeaveManagementPage from '../pages/shared/LeaveManagementPage';
import NotificationsPage from '../pages/shared/NotificationsPage';
import ProfilePage from '../pages/shared/ProfilePage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import useAuth from '../hooks/useAuth';

const RoleHomeRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'manager') return <Navigate to="/manager/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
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

        {/* Employee / Personal Routes */}
        <Route path="/dashboard" element={<EmployeeDashboard />} />
        <Route path="/attendance/my" element={<MyAttendancePage />} />
        <Route path="/attendance/history" element={<AttendanceHistoryPage />} />
        <Route path="/leaves/apply" element={<ApplyLeavePage />} />
        <Route path="/leaves" element={<MyLeavesPage />} />
        <Route path="/leaves/balance" element={<LeaveBalancePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        {/* Manager Routes */}
        <Route
          path="/manager/dashboard"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <ManagerDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/manager/attendance"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <AttendanceManagementPage mode="manager" />
            </RoleRoute>
          }
        />
        <Route
          path="/manager/attendance-reports"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <AttendanceReportsPage />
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
          path="/manager/team"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <TeamMembersPage />
            </RoleRoute>
          }
        />
        <Route
          path="/manager/team/:id"
          element={
            <RoleRoute allowedRoles={['manager']}>
              <TeamMemberDetailPage />
            </RoleRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <AdminDashboard />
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
          path="/admin/employees/new"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <EmployeeFormPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/employees/:id/edit"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <EmployeeFormPage />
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
        <Route
          path="/admin/leave-types"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <LeaveTypesPage />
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
          path="/admin/reports"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <ReportsAnalyticsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RoleRoute allowedRoles={['admin']}>
              <SettingsPage />
            </RoleRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
