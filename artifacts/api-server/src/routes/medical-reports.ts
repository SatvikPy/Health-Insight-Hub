import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, medicalReportsTable, patientsTable, usersTable } from "@workspace/db";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

async function getReportWithPatient(reportId: number) {
  const rows = await db
    .select()
    .from(medicalReportsTable)
    .leftJoin(patientsTable, eq(medicalReportsTable.patientId, patientsTable.id))
    .where(eq(medicalReportsTable.id, reportId));
  if (!rows[0]) return null;
  const row = rows[0];

  let patientUser = null;
  if (row.patients?.userId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, row.patients.userId));
    if (u) patientUser = { id: u.id, username: u.username, email: u.email, role: u.role, phone: u.phone, firstName: u.firstName, lastName: u.lastName, createdAt: u.createdAt };
  }

  return {
    ...row.medical_reports,
    patient: row.patients ? { ...row.patients, user: patientUser } : null,
  };
}

router.get("/medical-reports", authenticate, async (req, res): Promise<void> => {
  const { patientId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);
  const offset = (pageNum - 1) * limitNum;

  let all = await db.select().from(medicalReportsTable);
  if (patientId) {
    all = all.filter(r => r.patientId === parseInt(patientId, 10));
  }

  const total = all.length;
  const paginated = all.slice(offset, offset + limitNum);
  const data = await Promise.all(paginated.map(r => getReportWithPatient(r.id)));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/medical-reports", authenticate, async (req, res): Promise<void> => {
  const { patientId, reportType, reportFile, summary, abnormalValues } = req.body;

  if (!patientId) {
    res.status(400).json({ error: "patientId is required" });
    return;
  }

  const [report] = await db.insert(medicalReportsTable).values({
    patientId,
    reportType: reportType ?? null,
    reportFile: reportFile ?? null,
    summary: summary ?? null,
    abnormalValues: abnormalValues ? JSON.stringify(abnormalValues) : null,
  }).returning();

  const result = await getReportWithPatient(report.id);
  res.status(201).json(result);
});

router.get("/medical-reports/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await getReportWithPatient(id);
  if (!result) { res.status(404).json({ error: "Report not found" }); return; }
  res.json(result);
});

router.delete("/medical-reports/:id", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [report] = await db.delete(medicalReportsTable).where(eq(medicalReportsTable.id, id)).returning();
  if (!report) { res.status(404).json({ error: "Report not found" }); return; }
  res.sendStatus(204);
});

export default router;
