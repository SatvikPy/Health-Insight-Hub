import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, billsTable, patientsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getBillWithPatient(billId: number) {
  const rows = await db
    .select()
    .from(billsTable)
    .leftJoin(patientsTable, eq(billsTable.patientId, patientsTable.id))
    .where(eq(billsTable.id, billId));
  if (!rows[0]) return null;
  const row = rows[0];

  let patientUser = null;
  if (row.patients?.userId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, row.patients.userId));
    if (u) patientUser = { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt };
  }

  return {
    ...row.bills,
    patient: row.patients ? { ...row.patients, user: patientUser } : null,
  };
}

router.get("/billing", authenticate, async (req, res): Promise<void> => {
  const { patientId, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(billsTable);
  if (patientId) all = all.filter(b => b.patientId === parseInt(patientId, 10));
  if (status) all = all.filter(b => b.status === status);

  const total = all.length;
  const paginated = all.slice(offset, offset + limitNum);
  const data = await Promise.all(paginated.map(b => getBillWithPatient(b.id)));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/billing", authenticate, async (req, res): Promise<void> => {
  const { patientId, appointmentId, amount, description, dueDate } = req.body;

  if (!patientId || amount === undefined) {
    res.status(400).json({ error: "patientId and amount are required" });
    return;
  }

  const [bill] = await db.insert(billsTable).values({
    patientId,
    appointmentId: appointmentId ?? null,
    amount: amount.toString(),
    description: description ?? null,
    dueDate: dueDate ?? null,
    status: "PENDING",
  }).returning();

  const result = await getBillWithPatient(bill.id);
  res.status(201).json(result);
});

router.get("/billing/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getBillWithPatient(id);
  if (!result) { res.status(404).json({ error: "Bill not found" }); return; }
  res.json(result);
});

router.patch("/billing/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, amount, description, paidAt } = req.body;

  const [bill] = await db
    .update(billsTable)
    .set({
      ...(status !== undefined && { status }),
      ...(amount !== undefined && { amount: amount.toString() }),
      ...(description !== undefined && { description }),
      ...(paidAt !== undefined && { paidAt }),
    })
    .where(eq(billsTable.id, id))
    .returning();

  if (!bill) { res.status(404).json({ error: "Bill not found" }); return; }

  const result = await getBillWithPatient(bill.id);
  res.json(result);
});

export default router;
