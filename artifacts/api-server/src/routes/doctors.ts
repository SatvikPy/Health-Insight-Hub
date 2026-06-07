import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, doctorsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getDoctorWithUser(doctorId: number) {
  const rows = await db
    .select()
    .from(doctorsTable)
    .leftJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, doctorId));
  if (!rows[0]) return null;
  const { doctors, users } = rows[0];
  return {
    ...doctors,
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

router.get("/doctors", async (req, res): Promise<void> => {
  const { search, specialization, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  const allRows = await db
    .select()
    .from(doctorsTable)
    .leftJoin(usersTable, eq(doctorsTable.userId, usersTable.id));

  let filtered = allRows;
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(row =>
      row.users?.username?.toLowerCase().includes(s) ||
      row.users?.firstName?.toLowerCase().includes(s) ||
      row.users?.lastName?.toLowerCase().includes(s) ||
      row.doctors.specialization?.toLowerCase().includes(s)
    );
  }
  if (specialization) {
    filtered = filtered.filter(row =>
      row.doctors.specialization?.toLowerCase().includes(specialization.toLowerCase())
    );
  }

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limitNum);

  const data = paginated.map(row => ({
    ...row.doctors,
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

router.post("/doctors", authenticate, async (req, res): Promise<void> => {
  const { userId, specialization, experience, qualification, availability, consultationFee, bio } = req.body;

  if (!userId || !specialization) {
    res.status(400).json({ error: "userId and specialization are required" });
    return;
  }

  const [doctor] = await db.insert(doctorsTable).values({
    userId,
    specialization,
    experience: experience ?? null,
    qualification: qualification ?? null,
    availability: availability ?? null,
    consultationFee: consultationFee?.toString() ?? null,
    bio: bio ?? null,
  }).returning();

  const result = await getDoctorWithUser(doctor.id);
  res.status(201).json(result);
});

router.get("/doctors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getDoctorWithUser(id);
  if (!result) { res.status(404).json({ error: "Doctor not found" }); return; }

  res.json(result);
});

router.patch("/doctors/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { specialization, experience, qualification, availability, consultationFee, bio } = req.body;

  const [doctor] = await db
    .update(doctorsTable)
    .set({
      ...(specialization !== undefined && { specialization }),
      ...(experience !== undefined && { experience }),
      ...(qualification !== undefined && { qualification }),
      ...(availability !== undefined && { availability }),
      ...(consultationFee !== undefined && { consultationFee: consultationFee?.toString() }),
      ...(bio !== undefined && { bio }),
    })
    .where(eq(doctorsTable.id, id))
    .returning();

  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }

  const result = await getDoctorWithUser(doctor.id);
  res.json(result);
});

router.delete("/doctors/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [doctor] = await db.delete(doctorsTable).where(eq(doctorsTable.id, id)).returning();
  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }

  res.sendStatus(204);
});

export default router;
