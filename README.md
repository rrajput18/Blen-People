# BLEN People - Employee Leave & Attendance Management System

A full-stack HR SaaS web application built with **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB + Mongoose** for managing employee attendance, leave workflows, team approvals, and organization analytics.

---

## Features

### Employee
- **Dashboard:** Today's check-in/check-out status, working hours, current-month attendance percentage, leave balance summary, and recent leave requests.
- **Attendance Console & History:** One-click daily Check In / Check Out, live working-hour counter, and paginated attendance history with exact-date, date-range, and status filters.
- **Leave Management:** Apply for leave with live duration calculation and available balance preview, edit pending requests, cancel eligible pending/future-approved requests, and view yearly balance ledger.
- **Notifications & Profile:** In-app notification bell + inbox (mark single/all read), profile details, and password update.

### Manager
- **Team Dashboard:** Live team headcount, present/late/absent today counts, today's team attendance roster, and one-click pending leave approvals.
- **Team Operations:** View and filter team attendance, review team leave requests (approve/reject with mandatory rejection reason), and inspect assigned team member details (profile, balances, recent attendance).
- **Attendance Reports & Excel Export:** Dedicated Manager reporting page (`/manager/attendance-reports`) with custom date range, team employee, department (shown when team spans multiple departments), and status filters, sortable/paginated preview, and two-sheet `.xlsx` download (`Attendance Details` + `Attendance Summary` via streaming ExcelJS).
- **Strict Team Scoping:** Backend RBAC restricts managers solely to active employees directly assigned to them.

### Admin
- **Organization Dashboard & Analytics:** Org-wide KPIs (`Total Employees`, `Present`, `Absent`, `Late`, `Pending/Approved/Rejected Leaves`) plus 5 interactive Recharts visualizations (`Monthly Attendance`, `Department-wise Employees`, `Leave Distribution`, `Attendance Status`, `Leave Usage vs Allocation`) and CSV exports.
- **Employee Management:** Add, edit, view, search (name/email), filter (department/role/status), paginate, assign department/manager/role, and soft-deactivate/reactivate employees (preserving historical records).
- **Department & Leave Type Management:** Full CRUD, yearly limits, paid/unpaid policy configuration, and active/inactive toggles.
- **Workspace Settings:** Read-only inspection of active shift/timezone policy configuration.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, React Router v7, Tailwind CSS v4, Axios, Lucide React, Recharts, React Hook Form
- **Backend:** Node.js, Express.js, `express-validator`, `exceljs`, REST API
- **Database:** MongoDB, Mongoose ODM
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, CORS, backend RBAC & session `tokenVersion` invalidation

---

## Architecture & Project Structure

```text
assignment/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/          # db.js, env.js, seed.js
│       ├── controllers/     # Route request/response handlers
│       ├── middleware/      # protect (JWT), authorize (RBAC), validateRequest, errorHandler
│       ├── models/          # User, Attendance, LeaveRequest, LeaveType, Department, Notification
│       ├── routes/          # Modular Express routers (/api/*)
│       ├── services/        # Business logic, aggregations, atomic/transaction operations
│       ├── utils/           # AppError, apiResponse, asyncHandler, dateUtils, paginationUtils, transactionUtils, validationUtils
│       ├── validators/      # express-validator schemas
│       └── server.js        # Express app bootstrap
└── frontend/
    ├── .env.example
    ├── package.json
    └── src/
        ├── components/      # Reusable UI primitives, charts, attendance & leave components
        ├── context/         # AuthContext, NotificationContext, ToastContext
        ├── hooks/           # useAuth, useToast, useDebounce
        ├── layouts/         # MainLayout (collapsible sidebar, breadcrumbs, notification bell, profile menu)
        ├── pages/           # Role-specific pages for Employee, Manager, Admin, and Shared views
        ├── routes/          # AppRoutes, ProtectedRoute, RoleRoute
        ├── services/        # Axios instance & domain API clients
        └── utils/           # Date/duration formatters & status badge helpers
```

---

## Database Schema & Relationships

| Model | Key Fields & Relationships | Indexes & Constraints |
| :--- | :--- | :--- |
| **User** | `name`, `email`, `password` (`select: false`), `phone`, `department` (`ObjectId -> Department`), `designation`, `role` (`employee`/`manager`/`admin`), `manager` (`ObjectId -> User`), `joiningDate`, `status` (`active`/`inactive`), `tokenVersion`, `leaveBalances[]` (`leaveType`, `year`, `allocated`, `used`) | Unique `email`; `{ manager, status }`, `{ department, status }`, `{ role, status }`; self-manager blocked |
| **Department** | `name`, `code`, `description`, `isActive` | Unique `name`; `{ isActive }` |
| **LeaveType** | `name`, `code`, `yearlyLimit`, `isPaid`, `description`, `isActive` | Unique `name`; `{ isActive }`, `{ isPaid, isActive }` |
| **Attendance** | `employee` (`ObjectId -> User`), `date` (`YYYY-MM-DD`), `checkInTime`, `checkOutTime`, `workingMinutes`, `status` (`Present`/`Absent`/`Late`/`Half Day`), `notes` | **Unique `{ employee: 1, date: 1 }`**; `{ date, status }`, `{ employee, date: -1 }` |
| **LeaveRequest** | `employee` (`ObjectId -> User`), `leaveType` (`ObjectId -> LeaveType`), `startDate`, `endDate`, `totalDays`, `year`, `reason`, `status` (`Pending`/`Approved`/`Rejected`/`Cancelled`), `reviewedBy` (`ObjectId -> User`), `reviewComment`, `reviewedAt` | `{ employee, status, startDate, endDate }`, `{ employee, year, status }`, `{ status, createdAt }`; `endDate >= startDate` & `reviewedBy !== employee` |
| **Notification** | `recipient` (`ObjectId -> User`), `title`, `message`, `type`, `relatedId`, `relatedModel`, `isRead` | `{ recipient, isRead, createdAt: -1 }` |

---

## Installation & Setup

### 1. Prerequisites
- Node.js v18+ (tested on Node v24)
- MongoDB (Local Community Server on `127.0.0.1:27017` or MongoDB Atlas URI)

### 2. Environment Variables

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/blen_people
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COMPANY_TIMEZONE=Asia/Kolkata
SHIFT_START_HOUR=9
SHIFT_START_MINUTE=30
LATE_GRACE_MINUTES=15
HALF_DAY_MAX_MINUTES=240
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=BLEN People
```

### 3. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend (in a separate terminal)
cd frontend
npm install
```

### 4. MongoDB Setup & Seed Data
Ensure MongoDB is running (or your Atlas URI is set in `backend/.env`), then run:
```bash
cd backend
npm run seed
```
This syncs all indexes and seeds 4 departments, 4 leave types, 8 users (Admin, 2 Managers, 4 active Employees, 1 inactive Employee), sample attendance records, leave requests, and notifications.

### 5. Run the Application
```bash
# Terminal 1 - Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 - Frontend (http://localhost:5173)
cd frontend
npm run dev
```

---

## Demo Credentials

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@blenpeople.com` | `Admin@123` | Full system access |
| **Manager** | `manager@blenpeople.com` | `Manager@123` | Manages Karthik, Priya, Arjun |
| **Manager** | `meera.manager@blenpeople.com` | `Manager@123` | Manages Sneha |
| **Employee** | `employee@blenpeople.com` | `Employee@123` | Karthik Nair (Engineering) |
| **Employee** | `priya@blenpeople.com` | `Employee@123` | Priya Sharma (Engineering) |
| **Inactive** | `inactive@blenpeople.com` | `Employee@123` | Blocked login (`403`) |

---

## API Documentation

All responses follow a consistent JSON envelope:
- **Success:** `{ "success": true, "message": "...", "data": ..., "pagination": { ... } }`
- **Error:** `{ "success": false, "message": "..." }`

### Authentication (`/api/auth`)
- `POST /api/auth/login` - Public. Returns `{ token, user }`.
- `POST /api/auth/logout` - Protected. Increments `tokenVersion` to invalidate the active JWT.
- `GET /api/auth/me` - Protected. Returns the authenticated user's profile.
- `PATCH /api/auth/profile` - Protected. Update own `name` and `phone`.
- `PATCH /api/auth/change-password` - Protected. Verifies current password and updates hash.
- `GET /api/auth/system-settings` - Admin only. Returns active shift/timezone settings.

### Employees (`/api/employees`)
- `GET /api/employees` - Admin (all) / Manager (active assigned team only). Supports `search`, `department`, `role`, `status`, `page`, `limit`.
- `POST /api/employees` - Admin only. Creates employee and initializes yearly `leaveBalances`.
- `GET /api/employees/:id` - Admin or assigned Manager.
- `PUT /api/employees/:id` - Admin only. Updates profile, department, manager, role.
- `PATCH /api/employees/:id/status` - Admin only. Soft activate/deactivate (`active` / `inactive`).

### Attendance (`/api/attendance`)
- `POST /api/attendance/check-in` - Protected (self). Marks today's check-in.
- `POST /api/attendance/check-out` - Protected (self). Marks check-out and calculates working minutes.
- `GET /api/attendance/my/today` - Protected (self). Returns today's attendance status & shift rules.
- `GET /api/attendance/my` - Protected (self). Paginated personal history with `date`, `startDate`, `endDate`, `status`.
- `GET /api/attendance` - Admin (all) / Manager (assigned team). Supports `employee`, `search`, `department`, `date`, `startDate`, `endDate`, `status`, `page`, `limit`.
- `GET /api/attendance/report` - Manager only. Generates paginated preview + team/employee summary matching `startDate`, `endDate`, `employeeId`, `departmentId`, `status`, `sortBy`, `sortOrder`, `page`, `limit`.
- `GET /api/attendance/export` - Manager only. Streams a formatted two-worksheet Excel workbook (`BLEN_Attendance_Report_<start>_to_<end>.xlsx`, MIME `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) with `Attendance Details` (frozen header, autofilter, status styling) and `Attendance Summary` (KPI formulas & employee-wise breakdown) matching the same team scoping and filters.

### Leaves (`/api/leaves`)
- `POST /api/leaves` - Protected. Validates dates, overlap, and paid balance; notifies manager/admin.
- `GET /api/leaves` - Role-scoped (`Employee`=self, `Manager`=team/self, `Admin`=all) with `search`, `leaveType`, `status`, `date`, `scope`, `page`, `limit`.
- `GET /api/leaves/:id` - Owner, assigned Manager, or Admin.
- `PUT /api/leaves/:id` - Owner only while `Pending`.
- `PATCH /api/leaves/:id/approve` - Manager (team only) or Admin (never self). Atomic approval + balance deduction.
- `PATCH /api/leaves/:id/reject` - Manager (team only) or Admin (never self). Requires rejection reason.
- `PATCH /api/leaves/:id/cancel` - Owner only (`Pending` or future `Approved` leave, restoring balance).

### Leave Types, Departments, Dashboards & Notifications
- `GET /api/leave-types` (Authenticated), `POST /api/leave-types`, `PUT /api/leave-types/:id`, `PATCH /api/leave-types/:id/status` (Admin)
- `GET /api/departments` (Authenticated), `GET /api/departments/:id`, `POST /api/departments`, `PUT /api/departments/:id`, `PATCH /api/departments/:id/status` (Admin)
- `GET /api/dashboard/employee` (Authenticated), `GET /api/dashboard/manager` (Manager/Admin), `GET /api/dashboard/admin` (Admin)
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` (Authenticated)
- `GET /api/health` - Public API & MongoDB health check.

---

## Business Rules & Documented Assumptions

1. **Attendance Classification:**
   - Shift starts at `09:30` (`COMPANY_TIMEZONE=Asia/Kolkata`) with a `15`-minute grace window (`<= 09:45` $\rightarrow$ `Present`, `> 09:45` $\rightarrow$ `Late`).
   - On check-out, total working minutes `< 240` (`< 4 hours`) reclassifies the day as `Half Day`.
   - Active employees with no check-in record for today are counted as `Absent` in Manager/Admin dashboard summaries.
   - Manager Attendance Reports & Excel Exports derive daily `Absent` rows (without writing fabricated rows to MongoDB) for elapsed Monday-Friday working days from each employee's joining date through today when no check-in record exists, using `COMPANY_TIMEZONE` (`Asia/Kolkata`).
   - Attendance percentage uses `Applicable Working Days` as its explicit denominator: `((Present + Late + 0.5 * Half Day) / Applicable Working Days) * 100`.
2. **Duplicate & Concurrent Attendance:**
   - Enforced at both service level and MongoDB unique index `{ employee: 1, date: 1 }`. Check-out uses an atomic conditional update (`checkOutTime: null`) to prevent race conditions.
3. **Leave Duration & Balance Rules:**
   - Leave days are calculated as inclusive calendar days `(endDate - startDate) + 1`.
   - Overlapping requests are checked against `Pending` and `Approved` leaves; `Rejected` and `Cancelled` leaves do not block re-application.
   - Leave balances are tracked per `leaveType` and `year`. Paid leave submission checks `allocated - used - pendingPaidDays`; `Unpaid Leave` (`isPaid: false`) requires no paid balance.
   - Approvals and cancellations execute inside MongoDB transactions when connected to a replica set/Atlas, paired with atomic `findOneAndUpdate` state/balance guards so concurrent requests cannot cause double balance deductions.
4. **Deactivated Users:**
   - Soft deactivation (`status: 'inactive'`) blocks login (`403`), invalidates live JWTs via `tokenVersion`, and excludes the user from active manager team rosters while preserving historical attendance and leave records.
