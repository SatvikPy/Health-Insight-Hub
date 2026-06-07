import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, prescriptionsTable, appointmentsTable, patientsTable, doctorsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getPrescriptionWithRelations(prescriptionId: number) {
  const [prescription] = await db.select().from(prescriptionsTable).where(eq(prescriptionsTable.id, prescriptionId));
  if (!prescription) return null;

  const [appt] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, prescription.appointmentId));
  let appointment = null;
  if (appt) {
    let patientUser = null;
    let doctorUser = null;
    if (appt.patientId) {
      const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, appt.patientId));
      if (patient) {
        const [u] = await db.select().from(usersTable).where(eq(usersTable.id, patient.userId));
        patientUser = u ? { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt } : null;
        appointment = { ...appt, patient: { ...patient, user: patientUser }, doctor: null };
      }
    }
    if (appt.doctorId) {
      const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
      if (doctor) {
        const [u] = await db.select().from(usersTable).where(eq(usersTable.id, doctor.userId));
        doctorUser = u ? { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt } : null;
        appointment = { ...appointment, doctor: { ...doctor, user: doctorUser } };
      }
    }
  }

  return { ...prescription, appointment };
}

router.get("/prescriptions", authenticate, async (req, res): Promise<void> => {
  const { appointmentId, patientId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  let allPrescriptions = await db.select().from(prescriptionsTable);

  if (appointmentId) {
    allPrescriptions = allPrescriptions.filter(p => p.appointmentId === parseInt(appointmentId, 10));
  }

  if (patientId) {
    const patientAppointments = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.patientId, parseInt(patientId, 10)));
    const apptIds = new Set(patientAppointments.map(a => a.id));
    allPrescriptions = allPrescriptions.filter(p => apptIds.has(p.appointmentId));
  }

  const total = allPrescriptions.length;
  const paginated = allPrescriptions.slice(offset, offset + limitNum);

  const data = await Promise.all(paginated.map(p => getPrescriptionWithRelations(p.id)));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/prescriptions", authenticate, async (req, res): Promise<void> => {
  const { appointmentId, medicines, instructions, diagnosis } = req.body;

  if (!appointmentId || !medicines) {
    res.status(400).json({ error: "appointmentId and medicines are required" });
    return;
  }

  const [prescription] = await db.insert(prescriptionsTable).values({
    appointmentId,
    medicines,
    instructions: instructions ?? null,
    diagnosis: diagnosis ?? null,
  }).returning();

  const result = await getPrescriptionWithRelations(prescription.id);
  res.status(201).json(result);
});

router.get("/prescriptions/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getPrescriptionWithRelations(id);
  if (!result) { res.status(404).json({ error: "Prescription not found" }); return; }

  res.json(result);
});

router.patch("/prescriptions/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { medicines, instructions, diagnosis } = req.body;

  const [prescription] = await db
    .update(prescriptionsTable)
    .set({
      ...(medicines !== undefined && { medicines }),
      ...(instructions !== undefined && { instructions }),
      ...(diagnosis !== undefined && { diagnosis }),
    })
    .where(eq(prescriptionsTable.id, id))
    .returning();

  if (!prescription) { res.status(404).json({ error: "Prescription not found" }); return; }

  const result = await getPrescriptionWithRelations(prescription.id);
  res.json(result);
});

export default router;
