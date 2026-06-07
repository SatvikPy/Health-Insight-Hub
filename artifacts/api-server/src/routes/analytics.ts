import { Router, type IRouter } from "express";
import { db, patientsTable, doctorsTable, appointmentsTable, billsTable, usersTable } from "@workspace/db";
import { eq, sql, and, gte } from "drizzle-orm";
import { authenticate } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/analytics/dashboard", authenticate, async (req, res): Promise<void> => {
  const [allPatients, allDoctors, allAppointments, allBills] = await Promise.all([
    db.select().from(patientsTable),
    db.select().from(doctorsTable),
    db.select().from(appointmentsTable),
    db.select().from(billsTable),
  ]);

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const appointmentsToday = allAppointments.filter(a => {
    const d = new Date(a.appointmentDate);
    return d >= today && d < new Date(today.getTime() + 86400000);
  }).length;

  const pendingAppointments = allAppointments.filter(a => a.status === "PENDING").length;
  const completedAppointments = allAppointments.filter(a => a.status === "COMPLETED").length;

  const totalRevenue = allBills
    .filter(b => b.status === "PAID")
    .reduce((sum, b) => sum + parseFloat(b.amount), 0);

  const revenueThisMonth = allBills
    .filter(b => b.status === "PAID" && new Date(b.createdAt) >= firstOfMonth)
    .reduce((sum, b) => sum + parseFloat(b.amount), 0);

  const newPatientsThisMonth = allPatients.filter(p => new Date(p.createdAt) >= firstOfMonth).length;

  const statusCounts: Record<string, number> = {};
  for (const a of allAppointments) {
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
  }
  const appointmentsByStatus = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

  // Top doctors by appointment count
  const doctorApptCounts: Record<number, number> = {};
  for (const a of allAppointments) {
    doctorApptCounts[a.doctorId] = (doctorApptCounts[a.doctorId] || 0) + 1;
  }

  const topDoctorEntries = Object.entries(doctorApptCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topDoctors = await Promise.all(
    topDoctorEntries.map(async ([doctorId, count]) => {
      const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, parseInt(doctorId, 10)));
      const [user] = doctor ? await db.select().from(usersTable).where(eq(usersTable.id, doctor.userId)) : [null];
      return {
        doctorId: parseInt(doctorId, 10),
        name: user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.username : `Doctor #${doctorId}`,
        specialization: doctor?.specialization ?? "General",
        appointmentCount: count,
      };
    })
  );

  res.json({
    totalPatients: allPatients.length,
    totalDoctors: allDoctors.length,
    totalAppointments: allAppointments.length,
    appointmentsToday,
    pendingAppointments,
    completedAppointments,
    totalRevenue,
    revenueThisMonth,
    newPatientsThisMonth,
    appointmentsByStatus,
    topDoctors,
  });
});

router.get("/analytics/revenue", authenticate, async (req, res): Promise<void> => {
  const { period = "month" } = req.query as Record<string, string>;
  const allBills = await db.select().from(billsTable);
  const paidBills = allBills.filter(b => b.status === "PAID");
  const pendingBills = allBills.filter(b => b.status === "PENDING");

  const totalRevenue = paidBills.reduce((sum, b) => sum + parseFloat(b.amount), 0);
  const now = new Date();

  let data: { label: string; revenue: number; count: number }[] = [];

  if (period === "week") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dayEnd = new Date(dayStart.getTime() + 86400000);
      const dayBills = paidBills.filter(b => {
        const t = new Date(b.createdAt);
        return t >= dayStart && t < dayEnd;
      });
      data.push({
        label: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        revenue: dayBills.reduce((s, b) => s + parseFloat(b.amount), 0),
        count: dayBills.length,
      });
    }
  } else if (period === "month") {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const monthBills = paidBills.filter(b => {
        const t = new Date(b.createdAt);
        return t >= d && t < nextMonth;
      });
      data.push({
        label: d.toLocaleDateString("en-US", { month: "short" }),
        revenue: monthBills.reduce((s, b) => s + parseFloat(b.amount), 0),
        count: monthBills.length,
      });
    }
  } else {
    for (let i = 4; i >= 0; i--) {
      const year = now.getFullYear() - i;
      const yearBills = paidBills.filter(b => new Date(b.createdAt).getFullYear() === year);
      data.push({
        label: year.toString(),
        revenue: yearBills.reduce((s, b) => s + parseFloat(b.amount), 0),
        count: yearBills.length,
      });
    }
  }

  res.json({
    period,
    totalRevenue,
    paidCount: paidBills.length,
    pendingCount: pendingBills.length,
    data,
  });
});

router.get("/analytics/appointments-summary", authenticate, async (req, res): Promise<void> => {
  const [allAppointments, allDoctors] = await Promise.all([
    db.select().from(appointmentsTable),
    db.select().from(doctorsTable),
  ]);

  // By status
  const statusCounts: Record<string, number> = {};
  for (const a of allAppointments) {
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
  }
  const byStatus = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

  // By month (last 12 months)
  const now = new Date();
  const byMonth = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const count = allAppointments.filter(a => {
      const t = new Date(a.appointmentDate);
      return t >= d && t < nextMonth;
    }).length;
    byMonth.push({ month: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }), count });
  }

  // By specialization
  const specCounts: Record<string, number> = {};
  for (const a of allAppointments) {
    const doctor = allDoctors.find(d => d.id === a.doctorId);
    const spec = doctor?.specialization ?? "General";
    specCounts[spec] = (specCounts[spec] || 0) + 1;
  }
  const bySpecialization = Object.entries(specCounts).map(([specialization, count]) => ({ specialization, count }));

  res.json({ byStatus, byMonth, bySpecialization });
});

export default router;
