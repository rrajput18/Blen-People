import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

dotenv.config({ path: new URL('../.env', import.meta.url) });

if (!process.env.MONGO_URI) {
  throw new Error('MONGO_URI must be set in backend/.env to run integration tests');
}

process.env.MONGO_URI = process.env.MONGO_URI.replace(
  /\/blen_people(\?|$)/,
  '/blen_people_qa_test$1'
);
process.env.VERCEL = '1';

const { default: env } = await import('../src/config/env.js');
const { default: app } = await import('../src/server.js');
const {
  Attendance,
  Department,
  LeaveRequest,
  LeaveType,
  Notification,
  User,
} = await import('../src/models/index.js');

let server;
let baseUrl;
let ctx = {};

const apiCall = async (method, urlPath, token, body) => {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, body: json };
};

const loginUser = async (email) => {
  const res = await apiCall('POST', '/auth/login', null, {
    email,
    password: 'TestPassword@1',
  });
  assert.equal(res.status, 200);
  return res.body.data;
};

describe('BLEN People - Deep RBAC, Leave, Attendance, Validation & Concurrency Suite', () => {
  before(async () => {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
    await Promise.all([
      Notification.deleteMany({}),
      LeaveRequest.deleteMany({}),
      Attendance.deleteMany({}),
      User.deleteMany({}),
      LeaveType.deleteMany({}),
      Department.deleteMany({}),
    ]);
    await Promise.all([
      Department.syncIndexes(),
      LeaveType.syncIndexes(),
      User.syncIndexes(),
      Attendance.syncIndexes(),
      LeaveRequest.syncIndexes(),
      Notification.syncIndexes(),
    ]);

    const [deptEng, deptOps] = await Department.create([
      { name: 'QA Engineering', code: 'QAE' },
      { name: 'QA Operations', code: 'QAO' },
    ]);
    const [clType, slType, elType, ulType] = await LeaveType.create([
      { name: 'Casual Leave', code: 'CL', yearlyLimit: 12, isPaid: true },
      { name: 'Sick Leave', code: 'SL', yearlyLimit: 10, isPaid: true },
      { name: 'Earned Leave', code: 'EL', yearlyLimit: 15, isPaid: true },
      { name: 'Unpaid Leave', code: 'UL', yearlyLimit: 0, isPaid: false },
    ]);

    const mkBal = (year) => [
      { leaveType: clType._id, year, allocated: 12, used: 0 },
      { leaveType: slType._id, year, allocated: 10, used: 0 },
      { leaveType: elType._id, year, allocated: 15, used: 0 },
      { leaveType: ulType._id, year, allocated: 0, used: 0 },
    ];
    const leaveBalances = [...mkBal(2026), ...mkBal(2027)];

    const adminA = await User.create({
      name: 'Admin A',
      email: 'admin.a@qa-blen.test',
      password: 'TestPassword@1',
      department: deptEng._id,
      role: 'admin',
      leaveBalances,
    });
    const mgrA = await User.create({
      name: 'Manager A',
      email: 'manager.a@qa-blen.test',
      password: 'TestPassword@1',
      department: deptEng._id,
      role: 'manager',
      manager: adminA._id,
      leaveBalances,
    });
    const mgrB = await User.create({
      name: 'Manager B',
      email: 'manager.b@qa-blen.test',
      password: 'TestPassword@1',
      department: deptOps._id,
      role: 'manager',
      manager: adminA._id,
      leaveBalances,
    });
    const empA = await User.create({
      name: 'Employee A',
      email: 'emp.a@qa-blen.test',
      password: 'TestPassword@1',
      department: deptEng._id,
      role: 'employee',
      manager: mgrA._id,
      leaveBalances,
    });
    const empB = await User.create({
      name: 'Employee B',
      email: 'emp.b@qa-blen.test',
      password: 'TestPassword@1',
      department: deptEng._id,
      role: 'employee',
      manager: mgrA._id,
      leaveBalances,
    });
    const empC = await User.create({
      name: 'Employee C',
      email: 'emp.c@qa-blen.test',
      password: 'TestPassword@1',
      department: deptOps._id,
      role: 'employee',
      manager: mgrB._id,
      leaveBalances,
    });
    const empD = await User.create({
      name: 'Employee D Inactive',
      email: 'emp.d.inactive@qa-blen.test',
      password: 'TestPassword@1',
      department: deptEng._id,
      role: 'employee',
      manager: mgrA._id,
      status: 'inactive',
      leaveBalances,
    });

    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    ctx = {
      clType,
      slType,
      elType,
      ulType,
      adminA,
      mgrA,
      mgrB,
      empA,
      empB,
      empC,
      empD,
      tokAdmin: (await loginUser('admin.a@qa-blen.test')).token,
      tokMgrA: (await loginUser('manager.a@qa-blen.test')).token,
      tokMgrB: (await loginUser('manager.b@qa-blen.test')).token,
      tokEmpA: (await loginUser('emp.a@qa-blen.test')).token,
      tokEmpB: (await loginUser('emp.b@qa-blen.test')).token,
      tokEmpC: (await loginUser('emp.c@qa-blen.test')).token,
    };
  });

  after(async () => {
    if (mongoose.connection.name === 'blen_people_qa_test') {
      await mongoose.connection.dropDatabase();
    }
    if (server) server.close();
    await mongoose.disconnect();
  });

  test('RBAC: isolates employees, managers, inactive users, and validates JWTs', async () => {
    const crossEmp = await apiCall('GET', `/employees/${ctx.empB._id}`, ctx.tokEmpA);
    assert.equal(crossEmp.status, 403);

    const mgrCross = await apiCall('GET', `/employees/${ctx.empC._id}`, ctx.tokMgrA);
    assert.equal(mgrCross.status, 403);

    const mgrInactive = await apiCall('GET', '/employees?status=inactive', ctx.tokMgrA);
    assert.equal(mgrInactive.status, 200);
    assert.ok(mgrInactive.body.data.every((u) => u.status === 'active'));

    const expiredJwt = jwt.sign(
      { id: ctx.empA._id, role: 'employee', tokenVersion: 0 },
      env.jwtSecret,
      { expiresIn: -10 }
    );
    const expRes = await apiCall('GET', '/auth/me', expiredJwt);
    assert.equal(expRes.status, 401);
  });

  test('Attendance: prevents invalid/duplicate actions under concurrency', async () => {
    const coBefore = await apiCall('POST', '/attendance/check-out', ctx.tokEmpA, {});
    assert.equal(coBefore.status, 400);

    const [ci1, ci2] = await Promise.all([
      apiCall('POST', '/attendance/check-in', ctx.tokEmpA, { employee: ctx.empB._id }),
      apiCall('POST', '/attendance/check-in', ctx.tokEmpA, {}),
    ]);
    assert.deepEqual([ci1.status, ci2.status].sort(), [201, 409]);

    const [co1, co2] = await Promise.all([
      apiCall('POST', '/attendance/check-out', ctx.tokEmpA, {}),
      apiCall('POST', '/attendance/check-out', ctx.tokEmpA, {}),
    ]);
    assert.deepEqual([co1.status, co2.status].sort(), [200, 409]);

    const docs = await Attendance.find({ employee: ctx.empA._id }).lean();
    assert.equal(docs.length, 1);
    assert.equal(docs[0].employee.toString(), ctx.empA._id.toString());
    assert.equal(docs[0].status, 'Half Day');
  });

  test('Leave Overlap & Balance Concurrency: serializes simultaneous applications & approvals', async () => {
    // Two simultaneous Sick Leave applications totaling 14d > 10d limit
    const [sl1, sl2] = await Promise.all([
      apiCall('POST', '/leaves', ctx.tokEmpA, {
        leaveType: ctx.slType._id,
        startDate: '2027-09-01',
        endDate: '2027-09-07',
        reason: 'Concurrent Sick A',
      }),
      apiCall('POST', '/leaves', ctx.tokEmpA, {
        leaveType: ctx.slType._id,
        startDate: '2027-09-10',
        endDate: '2027-09-16',
        reason: 'Concurrent Sick B',
      }),
    ]);
    assert.deepEqual([sl1.status, sl2.status].sort(), [201, 400]);

    // Two simultaneous overlapping applications for Emp C
    const [ov1, ov2] = await Promise.all([
      apiCall('POST', '/leaves', ctx.tokEmpC, {
        leaveType: ctx.clType._id,
        startDate: '2027-11-10',
        endDate: '2027-11-12',
        reason: 'Overlap A',
      }),
      apiCall('POST', '/leaves', ctx.tokEmpC, {
        leaveType: ctx.clType._id,
        startDate: '2027-11-11',
        endDate: '2027-11-13',
        reason: 'Overlap B',
      }),
    ]);
    assert.deepEqual([ov1.status, ov2.status].sort(), [201, 409]);

    // Concurrent Manager Approve vs Employee Edit race on same leave
    const created = await apiCall('POST', '/leaves', ctx.tokEmpA, {
      leaveType: ctx.clType._id,
      startDate: '2027-10-04',
      endDate: '2027-10-05',
      reason: 'Race test',
    });
    assert.equal(created.status, 201);
    const leaveId = created.body.data._id;

    const [appRes, editRes] = await Promise.all([
      apiCall('PATCH', `/leaves/${leaveId}/approve`, ctx.tokMgrA, {
        reviewComment: 'Approved',
      }),
      apiCall('PUT', `/leaves/${leaveId}`, ctx.tokEmpA, {
        startDate: '2027-10-04',
        endDate: '2027-10-08',
        reason: 'Edit to 5d',
      }),
    ]);
    assert.equal([appRes.status, editRes.status].includes(200), true);

    const dbLeave = await LeaveRequest.findById(leaveId).lean();
    const dbEmpA = await User.findById(ctx.empA._id).lean();
    const cl2027 = dbEmpA.leaveBalances.find(
      (b) => b.leaveType.toString() === ctx.clType._id.toString() && b.year === 2027
    );
    if (dbLeave.status === 'Approved') {
      assert.equal(cl2027.used, dbLeave.totalDays);
    } else {
      assert.equal(cl2027.used, 0);
    }
  });

  test('Validation: rejects impossible calendar dates (2027-02-30) and NoSQL injection', async () => {
    const feb30 = await apiCall('POST', '/leaves', ctx.tokEmpB, {
      leaveType: ctx.clType._id,
      startDate: '2027-02-30',
      endDate: '2027-02-31',
      reason: 'Impossible date',
    });
    assert.equal(feb30.status, 400);

    const nosql = await apiCall('POST', '/auth/login', null, {
      email: { $ne: '' },
      password: { $ne: '' },
    });
    assert.equal(nosql.status, 400);
  });
});
