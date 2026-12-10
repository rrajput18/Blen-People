import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FolderKanban,
  LogOut,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';

const getNavItemsForRole = (role) => {
  if (role === 'admin') {
    return [
      { label: 'Employees', to: '/admin/employees', icon: Users },
      { label: 'Departments', to: '/admin/departments', icon: FolderKanban },
      { label: 'Leave Types', to: '/admin/leave-types', icon: SlidersHorizontal },
      { label: 'All Attendance', to: '/admin/attendance', icon: Building2 },
      { label: 'All Leave Requests', to: '/admin/leaves', icon: ClipboardCheck },
      { label: 'My Attendance', to: '/attendance/my', icon: CalendarClock },
      { label: 'My Leaves', to: '/leaves', icon: CalendarDays },
    ];
  }

  if (role === 'manager') {
    return [
      { label: 'Team Attendance', to: '/manager/attendance', icon: Users },
      { label: 'Team Leave Requests', to: '/manager/leaves', icon: ClipboardCheck },
      { label: 'My Attendance', to: '/attendance/my', icon: CalendarClock },
      { label: 'My Leaves', to: '/leaves', icon: CalendarDays },
    ];
  }

  return [
    { label: 'My Attendance', to: '/attendance/my', icon: CalendarClock },
    { label: 'My Leaves', to: '/leaves', icon: CalendarDays },
  ];
};

const MainLayout = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = getNavItemsForRole(user?.role);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
            BP
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">
              BLEN People
            </p>
            <p className="text-[11px] text-slate-500">HR Attendance Suite</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-slate-500 hover:text-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 mb-3">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {user?.name}
          </p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
              {user?.role}
            </span>
            {user?.department?.name && (
              <span className="text-[11px] text-slate-500 truncate">
                {user.department.name}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full shadow-xl z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden lg:block text-sm text-slate-500">
            Welcome back,{' '}
            <span className="font-semibold text-slate-900">{user?.name}</span>
          </div>

          <div className="text-xs font-medium text-slate-500">
            {user?.designation || user?.role}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
