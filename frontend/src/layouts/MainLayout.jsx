import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  SlidersHorizontal,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { useNotifications } from '../context/NotificationContext';

const getNavSectionsForRole = (role) => {
  if (role === 'admin') {
    return [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
        ],
      },
      {
        title: 'Organization',
        items: [
          { label: 'Employees', to: '/admin/employees', icon: Users },
          { label: 'Departments', to: '/admin/departments', icon: FolderKanban },
          { label: 'Leave Types', to: '/admin/leave-types', icon: SlidersHorizontal },
        ],
      },
      {
        title: 'Operations',
        items: [
          { label: 'Attendance', to: '/admin/attendance', icon: Building2 },
          { label: 'Leave Requests', to: '/admin/leaves', icon: ClipboardCheck },
        ],
      },
      {
        title: 'Workspace',
        items: [
          { label: 'Notifications', to: '/notifications', icon: Bell },
          { label: 'Settings', to: '/admin/settings', icon: Settings },
        ],
      },
    ];
  }

  if (role === 'manager') {
    return [
      {
        title: 'Overview',
        items: [
          { label: 'Dashboard', to: '/manager/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Team',
        items: [
          { label: 'Team Attendance', to: '/manager/attendance', icon: Users },
          { label: 'Attendance Reports', to: '/manager/attendance-reports', icon: FileSpreadsheet },
          { label: 'Team Leaves', to: '/manager/leaves', icon: ClipboardCheck },
          { label: 'Team Members', to: '/manager/team', icon: FolderKanban },
        ],
      },
      {
        title: 'Personal',
        items: [
          { label: 'My Attendance', to: '/attendance/my', icon: CalendarClock },
          { label: 'Attendance History', to: '/attendance/history', icon: History },
          { label: 'Apply for Leave', to: '/leaves/apply', icon: CalendarPlus },
          { label: 'My Leaves', to: '/leaves', icon: CalendarDays },
          { label: 'Leave Balance', to: '/leaves/balance', icon: CalendarCheck2 },
        ],
      },
    ];
  }

  return [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      title: 'Attendance',
      items: [
        { label: 'My Attendance', to: '/attendance/my', icon: CalendarClock },
        { label: 'Attendance History', to: '/attendance/history', icon: History },
      ],
    },
    {
      title: 'Time Off',
      items: [
        { label: 'Apply for Leave', to: '/leaves/apply', icon: CalendarPlus },
        { label: 'My Leave Requests', to: '/leaves', icon: CalendarDays },
        { label: 'Leave Balance', to: '/leaves/balance', icon: CalendarCheck2 },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Notifications', to: '/notifications', icon: Bell },
        { label: 'Profile', to: '/profile', icon: UserCircle },
      ],
    },
  ];
};

const BREADCRUMB_LABELS = {
  dashboard: 'Dashboard',
  attendance: 'Attendance',
  my: 'My Attendance',
  history: 'Attendance History',
  leaves: 'Leave Requests',
  apply: 'Apply for Leave',
  balance: 'Leave Balance',
  notifications: 'Notifications',
  profile: 'Profile',
  manager: 'Manager',
  'attendance-reports': 'Attendance Reports',
  team: 'Team Members',
  admin: 'Admin',
  employees: 'Employee Management',
  new: 'Add Employee',
  edit: 'Edit Employee',
  departments: 'Departments',
  'leave-types': 'Leave Types',
  reports: 'Reports & Analytics',
  settings: 'Settings',
};

const getInitials = (name = '') => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
};

const MainLayout = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    fetchNotifications,
  } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const sections = getNavSectionsForRole(user?.role);

  const pathSegments = location.pathname.split('/').filter(Boolean);
  const breadcrumbs = pathSegments
    .filter((seg) => !/^[a-f0-9]{24}$/i.test(seg))
    .map((seg) => BREADCRUMB_LABELS[seg] || seg);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  };

  const renderSidebarInner = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-white">
        {/* Brand Header */}
        <div
          className={`h-14 flex items-center border-b border-slate-200 px-3.5 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="h-7 w-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <rect x="4" y="4" width="7" height="7" rx="1.5" />
                <rect x="13" y="4" width="7" height="7" rx="1.5" />
                <rect x="4" y="13" width="16" height="7" rx="1.5" />
              </svg>
            </div>
            {!isCollapsed && (
              <div className="truncate">
                <span className="text-sm font-semibold tracking-tight text-slate-900">
                  BLEN People
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {isCollapsed && !isMobile && (
            <div className="flex justify-center pb-1">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {sections.map((section) => (
            <div key={section.title}>
              {!isCollapsed && (
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {section.title}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/leaves' || item.to === '/admin/employees'}
                      onClick={() => setMobileOpen(false)}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                          isCollapsed ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 [&>svg]:text-indigo-600'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}
                      {!isCollapsed &&
                        item.to === '/notifications' &&
                        unreadCount > 0 && (
                          <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                            {unreadCount}
                          </span>
                        )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact Sidebar Footer */}
        <div className="border-t border-slate-200 p-2.5">
          <div
            className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <div className="h-7 w-7 rounded-full bg-slate-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-900 truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 capitalize truncate">
                  {user?.role}
                  {user?.department?.name ? ` · ${user.department.name}` : ''}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 bg-white transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarInner(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] h-full shadow-xl z-10 border-r border-slate-200">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      {/* Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-slate-500 truncate"
            >
              <span className="font-medium text-slate-700 hidden sm:inline">
                BLEN People
              </span>
              {breadcrumbs.map((crumb, idx) => (
                <span key={`${crumb}-${idx}`} className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 hidden sm:inline" />
                  <span
                    className={
                      idx === breadcrumbs.length - 1
                        ? 'font-medium text-slate-900'
                        : 'text-slate-500 hidden sm:inline'
                    }
                  >
                    {crumb}
                  </span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  setProfileOpen(false);
                  if (next) fetchNotifications({ limit: 6, page: 1 });
                }}
                className="relative h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-indigo-600 text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden z-40">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-slate-500">
                        You&apos;re all caught up.
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((item) => (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => {
                            if (!item.isRead) markAsRead(item._id);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                            item.isRead ? 'bg-white' : 'bg-indigo-50/40'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                              item.isRead ? 'bg-slate-200' : 'bg-indigo-600'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-slate-900">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                              {item.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="border-t border-slate-100 px-4 py-2 bg-slate-50/70 text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white pl-1.5 pr-2.5 py-1 hover:bg-slate-50"
              >
                <div className="h-6 w-6 rounded-md bg-indigo-600 text-white text-[11px] font-semibold flex items-center justify-center">
                  {getInitials(user?.name)}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-slate-700 max-w-[120px] truncate">
                  {user?.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-40">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {user?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {user?.email}
                    </p>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <UserCircle className="h-4 w-4 text-slate-400" />
                    Profile &amp; Security
                  </Link>

                  {user?.role === 'admin' && (
                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Workspace Settings
                    </Link>
                  )}

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
