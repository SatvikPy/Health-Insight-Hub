import { drizzle } from "drizzle-orm/node-postgres";
import pkg from "pg";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  usersTable, patientsTable, doctorsTable, appointmentsTable,
  prescriptionsTable, medicalReportsTable, billsTable,
} from "@workspace/db";

const { Pool } = pkg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
const hash = (pw: string) => bcrypt.hash(pw, 10);

async function upsertUser(values: typeof usersTable.$inferInsert) {
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, values.email!));
  if (existing) return existing;
  const [created] = await db.insert(usersTable).values(values).returning();
  return created;
}
async function upsertDoctor(userId: number, values: Omit<typeof doctorsTable.$inferInsert, "userId">) {
  const [existing] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, userId));
  if (existing) return existing;
  const [created] = await db.insert(doctorsTable).values({ userId, ...values }).returning();
  return created;
}
async function upsertPatient(userId: number, values: Omit<typeof patientsTable.$inferInsert, "userId">) {
  const [existing] = await db.select().from(patientsTable).where(eq(patientsTable.userId, userId));
  if (existing) return existing;
  const [created] = await db.insert(patientsTable).values({ userId, ...values }).returning();
  return created;
}

async function seed() {
  console.log("🌱 Seeding demo data...");

  const schools = ["Yale", "Duke", "Columbia", "Penn", "UCSF"];

  // ── Users & profiles ───────────────────────────────────────────────────────
  const adminUser    = await upsertUser({ username: "admin",         email: "admin@demo.com",    passwordHash: await hash("password123"), role: "ADMIN",   firstName: "Sarah",   lastName: "Admin" });
  const doctorUser1  = await upsertUser({ username: "dr_johnson",    email: "doctor@demo.com",   passwordHash: await hash("password123"), role: "DOCTOR",  firstName: "Michael", lastName: "Johnson",  phone: "+1-555-000-0002" });
  const doctorUser2  = await upsertUser({ username: "dr_patel",      email: "doctor2@demo.com",  passwordHash: await hash("password123"), role: "DOCTOR",  firstName: "Priya",   lastName: "Patel",    phone: "+1-555-000-0003" });
  const doctorUser3  = await upsertUser({ username: "dr_chen",       email: "doctor3@demo.com",  passwordHash: await hash("password123"), role: "DOCTOR",  firstName: "David",   lastName: "Chen",     phone: "+1-555-000-0004" });
  const patientUser  = await upsertUser({ username: "patient_demo",  email: "patient@demo.com",  passwordHash: await hash("password123"), role: "PATIENT", firstName: "John",    lastName: "Doe",      phone: "+1-555-000-0010" });
  const patientUser2 = await upsertUser({ username: "jane_smith",    email: "patient2@demo.com", passwordHash: await hash("password123"), role: "PATIENT", firstName: "Jane",    lastName: "Smith",    phone: "+1-555-000-0011" });
  const patientUser3 = await upsertUser({ username: "robert_brown",  email: "patient3@demo.com", passwordHash: await hash("password123"), role: "PATIENT", firstName: "Robert",  lastName: "Brown",    phone: "+1-555-000-0012" });

  const extraDoctors = [
    { firstName: "Lisa",   lastName: "Wang",     email: "dr_wang@demo.com",     spec: "Endocrinologist",    exp: 10, fee: "170.00" },
    { firstName: "James",  lastName: "Rivera",   email: "dr_rivera@demo.com",   spec: "Gastroenterologist", exp: 7,  fee: "155.00" },
    { firstName: "Emma",   lastName: "Kim",      email: "dr_kim@demo.com",      spec: "Dermatologist",      exp: 5,  fee: "130.00" },
    { firstName: "Carlos", lastName: "Martinez", email: "dr_martinez@demo.com", spec: "Orthopedic",         exp: 11, fee: "175.00" },
    { firstName: "Aisha",  lastName: "Okafor",   email: "dr_okafor@demo.com",   spec: "Ophthalmologist",    exp: 9,  fee: "145.00" },
  ];
  for (let i = 0; i < extraDoctors.length; i++) {
    const d = extraDoctors[i];
    const u = await upsertUser({ username: d.email.split("@")[0], email: d.email, passwordHash: await hash("password123"), role: "DOCTOR", firstName: d.firstName, lastName: d.lastName });
    await upsertDoctor(u.id, { specialization: d.spec, experience: d.exp, qualifications: `MD – ${schools[i]}`, consultationFee: d.fee, availability: "Mon-Fri" });
  }

  const doctor1 = await upsertDoctor(doctorUser1.id, { specialization: "Cardiologist",  experience: 12, qualifications: "MD, FACC – Harvard Medical School", consultationFee: "150.00", availability: "Mon-Fri 9am-5pm" });
  const doctor2 = await upsertDoctor(doctorUser2.id, { specialization: "Neurologist",   experience: 8,  qualifications: "MD, PhD – Johns Hopkins",            consultationFee: "180.00", availability: "Mon-Thu 10am-4pm" });
  const doctor3 = await upsertDoctor(doctorUser3.id, { specialization: "Pulmonologist", experience: 15, qualifications: "MD – Stanford School of Medicine",   consultationFee: "160.00", availability: "Tue-Sat 8am-3pm" });
  const patient1 = await upsertPatient(patientUser.id,  { dateOfBirth: "1985-06-15", gender: "MALE",   address: "123 Main St, Springfield, IL 62701",  bloodGroup: "O+", allergies: "Penicillin",  medicalHistory: "Hypertension (controlled), Mild asthma" });
  const patient2 = await upsertPatient(patientUser2.id, { dateOfBirth: "1990-03-22", gender: "FEMALE", address: "456 Oak Ave, Chicago, IL 60601",       bloodGroup: "A+", allergies: "Sulfa drugs", medicalHistory: "Type 2 Diabetes (managed)" });
  const patient3 = await upsertPatient(patientUser3.id, { dateOfBirth: "1975-11-08", gender: "MALE",   address: "789 Pine Rd, Naperville, IL 60540",    bloodGroup: "B-", allergies: "None known",  medicalHistory: "Hyperlipidemia" });

  console.log("✅ Users, doctors, patients ready");

  // ── Date helpers ───────────────────────────────────────────────────────────
  const now = new Date();
  const future = (days: number, hour = 10) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };
  const past   = (days: number, hour = 14) => { const d = new Date(now); d.setDate(d.getDate() - days); d.setHours(hour, 0, 0, 0); return d; };
  const dateStr = (d: Date) => d.toISOString().split("T")[0];

  // ── Appointments (idempotent per patient) ──────────────────────────────────
  let allAppts = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, patient1.id));
  let insertedAppts: typeof allAppts = [];

  if (allAppts.length === 0) {
    insertedAppts = await db.insert(appointmentsTable).values([
      { patientId: patient1.id, doctorId: doctor1.id, appointmentDate: future(3, 10),  status: "APPROVED",  reason: "Routine cardiac check-up",   notes: "Bring previous ECG results" },
      { patientId: patient1.id, doctorId: doctor2.id, appointmentDate: future(7, 14),  status: "PENDING",   reason: "Recurring headaches",         notes: null },
      { patientId: patient1.id, doctorId: doctor1.id, appointmentDate: past(10, 10),   status: "COMPLETED", reason: "Hypertension follow-up",      notes: "BP was 138/88" },
      { patientId: patient1.id, doctorId: doctor3.id, appointmentDate: past(30, 9),    status: "COMPLETED", reason: "Asthma review",               notes: "Lung function improved" },
    ] as any).returning();
    allAppts = insertedAppts;
    console.log(`✅ ${insertedAppts.length} appointments created for patient1`);
  } else {
    console.log(`ℹ️  ${allAppts.length} appointments already exist for patient1`);
  }

  // patient2 & patient3 appointments
  const p2appts = await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, patient2.id));
  let appt_p2_card: (typeof allAppts)[0] | undefined;
  let appt_p2_neuro: (typeof allAppts)[0] | undefined;
  if (p2appts.length === 0) {
    const rows = await db.insert(appointmentsTable).values([
      { patientId: patient2.id, doctorId: doctor1.id, appointmentDate: future(2, 11),  status: "APPROVED",  reason: "Diabetes and heart check",  notes: null },
      { patientId: patient2.id, doctorId: doctor2.id, appointmentDate: past(5, 15),    status: "COMPLETED", reason: "Memory concerns",           notes: "MRI ordered" },
    ] as any).returning();
    appt_p2_card  = rows[0];
    appt_p2_neuro = rows[1];
    console.log(`✅ 2 appointments created for patient2`);
  } else {
    appt_p2_card  = p2appts.find(a => a.doctorId === doctor1.id) ?? p2appts[0];
    appt_p2_neuro = p2appts.find(a => a.doctorId === doctor2.id) ?? p2appts[0];
    console.log(`ℹ️  ${p2appts.length} appointments already exist for patient2`);
  }

  if ((await db.select().from(appointmentsTable).where(eq(appointmentsTable.patientId, patient3.id))).length === 0) {
    await db.insert(appointmentsTable).values([
      { patientId: patient3.id, doctorId: doctor2.id, appointmentDate: future(14, 9), status: "PENDING",   reason: "Sleep problems",            notes: null },
      { patientId: patient3.id, doctorId: doctor1.id, appointmentDate: past(20, 11), status: "CANCELLED", reason: "Chest pain screening",      notes: "Patient rescheduled" },
    ] as any);
    console.log("✅ 2 appointments created for patient3");
  }

  // ── Prescriptions (idempotent) ─────────────────────────────────────────────
  const existingRx = await db.select().from(prescriptionsTable);
  if (existingRx.length === 0) {
    const comp1 = allAppts.find(a => a.status === "COMPLETED" && a.doctorId === doctor1.id);
    const comp2 = allAppts.find(a => a.status === "COMPLETED" && a.doctorId === doctor3.id);
    const comp_neuro = appt_p2_neuro?.status === "COMPLETED" ? appt_p2_neuro : undefined;

    const rxValues = [
      ...(comp1  ? [{ appointmentId: comp1.id,      medicines: "Amlodipine 5mg once daily, Lisinopril 10mg once daily",               instructions: "Take in the morning with food. Monitor blood pressure daily. Avoid excessive salt.",      diagnosis: "Essential Hypertension" }] : []),
      ...(comp2  ? [{ appointmentId: comp2.id,      medicines: "Salbutamol 100mcg inhaler PRN, Budesonide 200mcg twice daily",         instructions: "Use salbutamol only when needed. Rinse mouth after budesonide.",                          diagnosis: "Mild Persistent Asthma" }] : []),
      ...(comp_neuro ? [{ appointmentId: comp_neuro.id, medicines: "Memantine 10mg once daily, Aspirin 81mg once daily",              instructions: "Take with evening meal. Report any confusion or dizziness.",                               diagnosis: "Memory Support + Cardiovascular Prevention" }] : []),
      ...(appt_p2_card ? [{ appointmentId: appt_p2_card.id, medicines: "Metformin 500mg twice daily, Atorvastatin 20mg at bedtime",   instructions: "Take Metformin with meals. Regular blood sugar monitoring. Avoid alcohol.",                diagnosis: "Type 2 Diabetes + Dyslipidemia" }] : []),
    ];

    if (rxValues.length > 0) {
      const inserted = await db.insert(prescriptionsTable).values(rxValues as any).returning();
      console.log(`✅ ${inserted.length} prescriptions created`);
    }
  } else {
    console.log(`ℹ️  ${existingRx.length} prescriptions already exist`);
  }

  // ── Medical Reports (idempotent) ───────────────────────────────────────────
  const existingReports = await db.select().from(medicalReportsTable).where(eq(medicalReportsTable.patientId, patient1.id));
  if (existingReports.length === 0) {
    const reports = [
      { patientId: patient1.id, doctorId: doctor1.id, reportType: "Blood Test",              description: "CBC — Hemoglobin: 13.8 g/dL (Normal), WBC: 7,200/μL (Normal), Platelets: 245,000/μL (Normal). Cholesterol: 210 mg/dL (Borderline). LDL: 135 mg/dL (High). HDL: 42 mg/dL (Low).", fileUrl: null },
      { patientId: patient1.id, doctorId: doctor1.id, reportType: "ECG",                     description: "12-lead ECG — Normal sinus rhythm 72 bpm. No ST-segment changes. PR interval: 164ms (Normal). QRS: 88ms (Normal). No evidence of ischemia or arrhythmia.",                          fileUrl: null },
      { patientId: patient1.id, doctorId: doctor3.id, reportType: "Pulmonary Function Test", description: "Spirometry — FEV1: 78% predicted (mild obstruction). FVC: 88% predicted. FEV1/FVC: 0.72. Post-bronchodilator FEV1: 85% (reversibility). Consistent with mild asthma.",             fileUrl: null },
      { patientId: patient2.id, doctorId: doctor1.id, reportType: "HbA1c Test",              description: "Glycated Hemoglobin: 7.2% (Above target <7%). Fasting Glucose: 126 mg/dL. eGFR: 82 mL/min (Normal). Microalbumin: 28 mg/g (Slightly elevated — monitor).",                          fileUrl: null },
      { patientId: patient3.id, doctorId: doctor2.id, reportType: "MRI Brain",               description: "MRI Brain without contrast — Normal brain parenchyma. No acute infarct, hemorrhage, or mass lesion. Ventricles normal in size. No significant pathology.",                             fileUrl: null },
    ];
    const inserted = await db.insert(medicalReportsTable).values(reports as any).returning();
    console.log(`✅ ${inserted.length} medical reports created`);
  } else {
    console.log(`ℹ️  ${existingReports.length} reports already exist`);
  }

  // ── Bills (idempotent) ────────────────────────────────────────────────────
  const existingBills = await db.select().from(billsTable).where(eq(billsTable.patientId, patient1.id));
  if (existingBills.length === 0) {
    const comp1 = allAppts.find(a => a.status === "COMPLETED" && a.doctorId === doctor1.id);
    const comp2 = allAppts.find(a => a.status === "COMPLETED" && a.doctorId === doctor3.id);
    const appr1 = allAppts.find(a => a.status === "APPROVED");

    const bills = [
      ...(comp1  ? [{ patientId: patient1.id, appointmentId: comp1.id,  amount: "150.00", status: "PAID",    description: "Cardiology consultation + ECG interpretation",    dueDate: dateStr(past(3))  }] : []),
      ...(comp2  ? [{ patientId: patient1.id, appointmentId: comp2.id,  amount: "160.00", status: "PAID",    description: "Pulmonology consultation + PFT",                  dueDate: dateStr(past(25)) }] : []),
      ...(appr1  ? [{ patientId: patient1.id, appointmentId: appr1.id,  amount: "150.00", status: "PENDING", description: "Upcoming cardiology consultation",                dueDate: dateStr(future(5))}] : []),
                  { patientId: patient1.id, appointmentId: null,        amount: "85.00",  status: "PENDING", description: "CBC + Lipid panel lab work",                      dueDate: dateStr(future(10))},
      ...(appt_p2_card  ? [{ patientId: patient2.id, appointmentId: appt_p2_card.id,  amount: "150.00", status: "PENDING", description: "Cardiology consultation",           dueDate: dateStr(future(4)) }] : []),
      ...(appt_p2_neuro ? [{ patientId: patient2.id, appointmentId: appt_p2_neuro.id, amount: "180.00", status: "PAID",    description: "Neurology consultation + MRI referral", dueDate: dateStr(past(2)) }] : []),
                          { patientId: patient3.id, appointmentId: null, amount: "95.00", status: "PENDING", description: "Lipid panel and metabolic panel",                dueDate: dateStr(future(7)) },
    ];
    const inserted = await db.insert(billsTable).values(bills as any).returning();
    console.log(`✅ ${inserted.length} bills created`);
  } else {
    console.log(`ℹ️  ${existingBills.length} bills already exist`);
  }

  console.log("\n🎉 Seed complete! Demo accounts:");
  console.log("   Patient:  patient@demo.com  / password123");
  console.log("   Doctor:   doctor@demo.com   / password123");
  console.log("   Admin:    admin@demo.com    / password123");

  await pool.end();
}

seed().catch(err => {
  console.error("Seed error:", err.message ?? err);
  process.exit(1);
});
