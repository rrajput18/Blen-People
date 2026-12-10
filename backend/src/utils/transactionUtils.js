import mongoose from 'mongoose';

const supportsTransactions = async () => {
  try {
    const admin = mongoose.connection.db?.admin();
    if (!admin) return false;
    const info = await admin.command({ hello: 1 });
    return Boolean(info?.setName || info?.msg === 'isdbgrid');
  } catch {
    return false;
  }
};

export const runInTransaction = async (work) => {
  const canUseTxn = await supportsTransactions();
  if (!canUseTxn) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
