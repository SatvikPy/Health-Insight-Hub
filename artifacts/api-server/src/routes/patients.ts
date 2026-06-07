import { Router, type IRouter } from "express";
import { eq, ilike, or, and, sql } from "drizzle-orm";
import { db, patientsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getPatientWithUser(patientId: number) {
  const rows = await db
    .select()
    .from(patientsTable)
    .leftJoin(usersTable, eq(patientsTable.userId, usersTable.id))
    .where(eq(patientsTable.id, patientId));
  if (!rows[0]) return null;
  const { patients, users } = rows[0];
  return {
    ...patients,
    user: users ? {
      id: users.id,
      username: users.username,
      email: users.email,
      role: users.role,
      phone: users.phone,
      firstName: users.firstName,
      lastName: users.lastName,
      createdAt: users.createdAt,
    } : null,
  };
}

router.get("/patients", authenticate, async (req, res): Promise<void> => {
  const { search, page = "1", limit = "20", bloodGroup } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (bloodGroup) conditions.push(eq(patientsTable.bloodGroup, bloodGroup));

  let query = db
    .select()
    .from(patientsTable)
    .leftJoin(usersTable, eq(patientsTable.userId, usersTable.id));

  const allRows = await query;

  let filtered = allRows;
  if (search) {
    const s = search.toLowerCase();
    filtered = allRows.filter(row =>
      row.users?.username?.toLowerCase().includes(s) ||
      row.users?.email?.toLowerCase().includes(s) ||
      row.users?.firstName?.toLowerCase().includes(s) ||
      row.users?.lastName?.toLowerCase().includes(s)
    );
  }
  if (bloodGroup) {
    filtered = filtered.filter(row => row.patients.bloodGroup === bloodGroup);
  }

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limitNum);

  const data = paginated.map(row => ({
    ...row.patients,
    user: row.users ? {
      id: row.users.id,
      username: row.users.username,
      email: row.users.email,
      role: row.users.role,
      phone: row.users.phone,
      firstName: row.users.firstName,
      lastName: row.users.lastName,
      createdAt: row.users.createdAt,
    } : null,
  }));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/patients", authenticate, async (req, res): Promise<void> => {
  const { userId, age, gender, bloodGroup, address, medicalHistory, emergencyContact } = req.body;

  if (!userId) {
    res.status(400).json({ error: "userId is required" });
    return;
  }

  const [patient] = await db.insert(patientsTable).values({
    userId,
    age: age ?? null,
    gender: gender ?? null,
    bloodGroup: bloodGroup ?? null,
    address: address ?? null,
    medicalHistory: medicalHistory ?? null,
    emergencyContact: emergencyContact ?? null,
  }).returning();

  const result = await getPatientWithUser(patient.id);
  res.status(201).json(result);
});

router.get("/patients/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getPatientWithUser(id);
  if (!result) { res.status(404).json({ error: "Patient not found" }); return; }

  res.json(result);
});

router.patch("/patients/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { age, gender, bloodGroup, address, medicalHistory, emergencyContact } = req.body;

  const [patient] = await db
    .update(patientsTable)
    .set({ age, gender, bloodGroup, address, medicalHistory, emergencyContact })
    .where(eq(patientsTable.id, id))
    .returning();

  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }

  const result = await getPatientWithUser(patient.id);
  res.json(result);
});

router.delete("/patients/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [patient] = await db.delete(patientsTable).where(eq(patientsTable.id, id)).returning();
  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }

  res.sendStatus(204);
});

export default router;
