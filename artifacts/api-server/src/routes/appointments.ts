import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, appointmentsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getAppointmentWithRelations(appointmentId: number) {
  const rows = await db
    .select()
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(doctorsTable, eq(appointmentsTable.doctorId, doctorsTable.id))
    .where(eq(appointmentsTable.id, appointmentId));

  if (!rows[0]) return null;
  const row = rows[0];

  let patientUser = null;
  let doctorUser = null;

  if (row.patients?.userId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, row.patients.userId));
    if (u) patientUser = { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt };
  }
  if (row.doctors?.userId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, row.doctors.userId));
    if (u) doctorUser = { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt };
  }

  return {
    ...row.appointments,
    patient: row.patients ? { ...row.patients, user: patientUser } : null,
    doctor: row.doctors ? { ...row.doctors, user: doctorUser } : null,
  };
}

router.get("/appointments", authenticate, async (req, res): Promise<void> => {
  const { status, patientId, doctorId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  let query = db.select().from(appointmentsTable).$dynamic();

  const conds = [];
  if (status) conds.push(eq(appointmentsTable.status, status as any));
  if (patientId) conds.push(eq(appointmentsTable.patientId, parseInt(patientId, 10)));
  if (doctorId) conds.push(eq(appointmentsTable.doctorId, parseInt(doctorId, 10)));
  if (conds.length) query = query.where(and(...conds));

  const all = await query;
  const total = all.length;
  const paginated = all.slice(offset, offset + limitNum);

  const data = await Promise.all(paginated.map(a => getAppointmentWithRelations(a.id)));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/appointments", authenticate, async (req, res): Promise<void> => {
  const { patientId, doctorId, appointmentDate, notes, reason } = req.body;

  if (!patientId || !doctorId || !appointmentDate) {
    res.status(400).json({ error: "patientId, doctorId, and appointmentDate are required" });
    return;
  }

  const [appointment] = await db.insert(appointmentsTable).values({
    patientId,
    doctorId,
    appointmentDate: new Date(appointmentDate),
    notes: notes ?? null,
    reason: reason ?? null,
    status: "PENDING",
  }).returning();

  const result = await getAppointmentWithRelations(appointment.id);
  res.status(201).json(result);
});

router.get("/appointments/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getAppointmentWithRelations(id);
  if (!result) { res.status(404).json({ error: "Appointment not found" }); return; }

  res.json(result);
});

router.patch("/appointments/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, notes, reason, appointmentDate } = req.body;

  const [appointment] = await db
    .update(appointmentsTable)
    .set({
      ...(status !== undefined && { status }),
      ...(notes !== undefined && { notes }),
      ...(reason !== undefined && { reason }),
      ...(appointmentDate !== undefined && { appointmentDate: new Date(appointmentDate) }),
    })
    .where(eq(appointmentsTable.id, id))
    .returning();

  if (!appointment) { res.status(404).json({ error: "Appointment not found" }); return; }

  const result = await getAppointmentWithRelations(appointment.id);
  res.json(result);
});

router.delete("/appointments/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [appt] = await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id)).returning();
  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }

  res.sendStatus(204);
});

export default router;
