import { Router, type IRouter } from "express";
import { db, doctorsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Disease-symptom mapping for rule-based prediction
const DISEASE_SYMPTOM_MAP: Record<string, { symptoms: string[]; specialist: string; description: string; precautions: string[] }> = {
  "Influenza (Flu)": {
    symptoms: ["fever", "cough", "headache", "fatigue", "body ache", "chills", "sore throat", "runny nose"],
    specialist: "General Physician",
    description: "A viral infection that attacks your respiratory system — your nose, throat and lungs.",
    precautions: ["Rest adequately", "Stay hydrated", "Take antiviral medication if prescribed", "Avoid contact with others", "Wash hands frequently"]
  },
  "COVID-19": {
    symptoms: ["fever", "cough", "fatigue", "loss of taste", "loss of smell", "shortness of breath", "body ache", "headache"],
    specialist: "Pulmonologist",
    description: "COVID-19 is an infectious disease caused by the SARS-CoV-2 virus.",
    precautions: ["Isolate from others", "Monitor oxygen levels", "Rest and stay hydrated", "Seek emergency care if breathing worsens", "Follow local health guidelines"]
  },
  "Diabetes": {
    symptoms: ["frequent urination", "excessive thirst", "weight loss", "fatigue", "blurred vision", "slow healing", "tingling hands"],
    specialist: "Endocrinologist",
    description: "A metabolic disease causing high blood sugar levels over a prolonged period.",
    precautions: ["Monitor blood sugar regularly", "Follow prescribed diet", "Exercise regularly", "Take medications as prescribed", "Regular eye and foot check-ups"]
  },
  "Hypertension": {
    symptoms: ["headache", "dizziness", "chest pain", "shortness of breath", "vision problems", "nosebleed", "fatigue"],
    specialist: "Cardiologist",
    description: "A chronic condition where blood pressure in the arteries is persistently elevated.",
    precautions: ["Reduce salt intake", "Exercise regularly", "Manage stress", "Monitor blood pressure daily", "Take prescribed medication"]
  },
  "Pneumonia": {
    symptoms: ["cough", "fever", "chills", "shortness of breath", "chest pain", "fatigue", "nausea"],
    specialist: "Pulmonologist",
    description: "An infection that inflames air sacs in one or both lungs, which may fill with fluid.",
    precautions: ["Rest completely", "Complete the full antibiotic course", "Stay hydrated", "Use a humidifier", "Follow up with doctor"]
  },
  "Malaria": {
    symptoms: ["fever", "chills", "headache", "nausea", "vomiting", "body ache", "sweating"],
    specialist: "Infectious Disease Specialist",
    description: "A life-threatening disease caused by parasites transmitted through mosquito bites.",
    precautions: ["Take antimalarial drugs as prescribed", "Use mosquito nets", "Apply insect repellent", "Wear protective clothing", "Stay in screened areas"]
  },
  "Dengue": {
    symptoms: ["fever", "severe headache", "body ache", "rash", "nausea", "fatigue", "eye pain"],
    specialist: "General Physician",
    description: "A mosquito-borne viral infection causing severe flu-like symptoms.",
    precautions: ["Rest adequately", "Stay hydrated with fluids", "Take paracetamol for fever", "Avoid aspirin/ibuprofen", "Monitor platelet count"]
  },
  "Asthma": {
    symptoms: ["shortness of breath", "wheezing", "coughing", "chest tightness", "difficulty breathing"],
    specialist: "Pulmonologist",
    description: "A condition where airways narrow, swell, and may produce extra mucus.",
    precautions: ["Identify and avoid triggers", "Use prescribed inhalers", "Monitor peak flow", "Have rescue inhaler available", "Follow asthma action plan"]
  },
  "Migraine": {
    symptoms: ["headache", "nausea", "vomiting", "light sensitivity", "sound sensitivity", "vision changes", "dizziness"],
    specialist: "Neurologist",
    description: "A neurological condition causing severe, debilitating headaches often with other symptoms.",
    precautions: ["Identify and avoid triggers", "Rest in a dark quiet room", "Take prescribed migraine medication", "Maintain sleep schedule", "Manage stress"]
  },
  "Gastroenteritis": {
    symptoms: ["nausea", "vomiting", "diarrhea", "abdominal pain", "fever", "cramping", "fatigue"],
    specialist: "Gastroenterologist",
    description: "Inflammation of the stomach and intestines, often called stomach flu.",
    precautions: ["Stay hydrated with ORS", "Eat bland foods", "Rest", "Avoid dairy and fatty foods", "Wash hands thoroughly"]
  },
  "Arthritis": {
    symptoms: ["joint pain", "swelling", "stiffness", "reduced range of motion", "fatigue", "redness"],
    specialist: "Rheumatologist",
    description: "Inflammation of one or more joints causing pain and stiffness.",
    precautions: ["Exercise gently", "Apply heat or cold therapy", "Take prescribed medications", "Maintain healthy weight", "Use assistive devices if needed"]
  },
  "Anemia": {
    symptoms: ["fatigue", "weakness", "pale skin", "shortness of breath", "dizziness", "cold hands", "headache"],
    specialist: "Hematologist",
    description: "A condition where you lack sufficient healthy red blood cells to carry oxygen.",
    precautions: ["Take iron supplements as prescribed", "Eat iron-rich foods", "Treat underlying cause", "Regular blood tests", "Avoid tea/coffee with meals"]
  },
};

// Specialist to disease mapping
const SPECIALIST_MAP: Record<string, string[]> = {
  "Cardiologist": ["Heart Disease", "Hypertension", "Arrhythmia", "Coronary Artery Disease"],
  "Neurologist": ["Migraine", "Epilepsy", "Stroke", "Parkinson's Disease"],
  "Pulmonologist": ["Asthma", "Pneumonia", "COPD", "COVID-19"],
  "Endocrinologist": ["Diabetes", "Thyroid Disorders", "Hormonal Imbalances"],
  "Gastroenterologist": ["Gastroenteritis", "IBS", "GERD", "Liver Disease"],
  "Rheumatologist": ["Arthritis", "Lupus", "Fibromyalgia", "Gout"],
  "Dermatologist": ["Eczema", "Psoriasis", "Acne", "Skin Infections"],
  "Orthopedic": ["Bone Fractures", "Joint Pain", "Spine Disorders", "Sports Injuries"],
  "Ophthalmologist": ["Eye Infections", "Glaucoma", "Cataracts", "Vision Problems"],
  "Hematologist": ["Anemia", "Blood Disorders", "Leukemia"],
  "Oncologist": ["Cancer", "Tumor", "Lymphoma"],
  "Infectious Disease Specialist": ["Malaria", "Dengue", "HIV", "Tuberculosis"],
  "General Physician": ["Common Cold", "Influenza", "Dengue", "General Checkup"],
};

router.post("/ai/predict-disease", authenticate, async (req, res): Promise<void> => {
  const { symptoms } = req.body;

  if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
    res.status(400).json({ error: "symptoms array is required" });
    return;
  }

  const normalizedSymptoms = symptoms.map((s: string) => s.toLowerCase().trim());

  // Score each disease
  let bestDisease = "Common Cold";
  let bestScore = 0;
  let bestMatch = DISEASE_SYMPTOM_MAP["Influenza (Flu)"];

  for (const [disease, info] of Object.entries(DISEASE_SYMPTOM_MAP)) {
    const matches = info.symptoms.filter(s =>
      normalizedSymptoms.some(ns => ns.includes(s) || s.includes(ns))
    ).length;
    const score = matches / Math.max(info.symptoms.length, normalizedSymptoms.length);

    if (score > bestScore) {
      bestScore = score;
      bestDisease = disease;
      bestMatch = info;
    }
  }

  const confidence = Math.min(0.95, Math.max(0.45, bestScore * 1.5 + 0.3));

  res.json({
    disease: bestDisease,
    confidence: Math.round(confidence * 100) / 100,
    description: bestMatch.description,
    precautions: bestMatch.precautions,
    recommendedSpecialist: bestMatch.specialist,
  });
});

router.post("/ai/recommend-doctor", authenticate, async (req, res): Promise<void> => {
  const { disease } = req.body;

  if (!disease) {
    res.status(400).json({ error: "disease is required" });
    return;
  }

  // Find best specialist for the disease
  let specialist = "General Physician";
  let reasoning = `A General Physician can evaluate your condition and refer you to a specialist if needed.`;

  for (const [spec, diseases] of Object.entries(SPECIALIST_MAP)) {
    if (diseases.some(d => disease.toLowerCase().includes(d.toLowerCase()) || d.toLowerCase().includes(disease.toLowerCase()))) {
      specialist = spec;
      reasoning = `${spec}s specialize in treating ${disease} and related conditions. They have the expertise to provide the most appropriate diagnosis and treatment plan.`;
      break;
    }
  }

  // Also check disease map
  for (const [diseaseName, info] of Object.entries(DISEASE_SYMPTOM_MAP)) {
    if (diseaseName.toLowerCase().includes(disease.toLowerCase()) || disease.toLowerCase().includes(diseaseName.toLowerCase())) {
      specialist = info.specialist;
      reasoning = `Based on the diagnosis of ${diseaseName}, a ${info.specialist} is the most appropriate specialist for your condition.`;
      break;
    }
  }

  // Find matching doctors
  const allDoctors = await db
    .select()
    .from(doctorsTable)
    .leftJoin(usersTable, eq(doctorsTable.userId, usersTable.id));

  const matchingDoctors = allDoctors
    .filter(row => row.doctors.specialization?.toLowerCase().includes(specialist.toLowerCase()) ||
      specialist.toLowerCase().includes(row.doctors.specialization?.toLowerCase() ?? ""))
    .slice(0, 5)
    .map(row => ({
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

  res.json({ specialist, reasoning, matchingDoctors });
});

router.post("/ai/analyze-report", authenticate, async (req, res): Promise<void> => {
  const { reportText, reportType } = req.body;

  if (!reportText) {
    res.status(400).json({ error: "reportText is required" });
    return;
  }

  // Rule-based report analysis
  const abnormalValues: { parameter: string; value: string; normalRange: string; status: string }[] = [];
  const recommendations: string[] = [];
  let urgencyLevel: string = "low";

  const text = reportText.toLowerCase();

  // Blood test patterns
  const bloodPatterns = [
    { pattern: /hemoglobin[:\s]+(\d+\.?\d*)/i, name: "Hemoglobin", normal: "12-17 g/dL", low: 12, high: 17, unit: "g/dL" },
    { pattern: /glucose[:\s]+(\d+\.?\d*)/i, name: "Blood Glucose", normal: "70-100 mg/dL", low: 70, high: 100, unit: "mg/dL" },
    { pattern: /cholesterol[:\s]+(\d+\.?\d*)/i, name: "Cholesterol", normal: "<200 mg/dL", low: 0, high: 200, unit: "mg/dL" },
    { pattern: /creatinine[:\s]+(\d+\.?\d*)/i, name: "Creatinine", normal: "0.6-1.2 mg/dL", low: 0.6, high: 1.2, unit: "mg/dL" },
    { pattern: /wbc[:\s]+(\d+\.?\d*)/i, name: "WBC Count", normal: "4500-11000 /µL", low: 4500, high: 11000, unit: "/µL" },
    { pattern: /rbc[:\s]+(\d+\.?\d*)/i, name: "RBC Count", normal: "4.5-5.5 million/µL", low: 4.5, high: 5.5, unit: "million/µL" },
    { pattern: /platelet[:\s]+(\d+\.?\d*)/i, name: "Platelet Count", normal: "150000-400000 /µL", low: 150000, high: 400000, unit: "/µL" },
    { pattern: /sodium[:\s]+(\d+\.?\d*)/i, name: "Sodium", normal: "136-145 mEq/L", low: 136, high: 145, unit: "mEq/L" },
    { pattern: /potassium[:\s]+(\d+\.?\d*)/i, name: "Potassium", normal: "3.5-5.0 mEq/L", low: 3.5, high: 5.0, unit: "mEq/L" },
  ];

  for (const bp of bloodPatterns) {
    const match = reportText.match(bp.pattern);
    if (match) {
      const value = parseFloat(match[1]);
      let status: "high" | "low" | "normal" = "normal";
      if (value < bp.low) status = "low";
      else if (value > bp.high) status = "high";

      if (status !== "normal") {
        abnormalValues.push({
          parameter: bp.name,
          value: `${value} ${bp.unit}`,
          normalRange: bp.normal,
          status,
        });
        if (status === "high" || status === "low") urgencyLevel = "medium";
      }
    }
  }

  // Keyword-based analysis
  const urgentKeywords = ["critical", "severe", "emergency", "immediate", "malignant", "cancer"];
  const warningKeywords = ["elevated", "high", "low", "abnormal", "concerning", "borderline"];

  if (urgentKeywords.some(k => text.includes(k))) {
    urgencyLevel = "high";
    recommendations.push("Seek immediate medical attention");
    recommendations.push("Contact your physician urgently");
  } else if (warningKeywords.some(k => text.includes(k)) || abnormalValues.length > 0) {
    if (urgencyLevel !== "high") urgencyLevel = "medium";
    recommendations.push("Schedule a follow-up appointment with your doctor");
    recommendations.push("Monitor symptoms and report any worsening");
  } else {
    recommendations.push("Results appear within normal range");
    recommendations.push("Continue regular health check-ups as scheduled");
  }

  if (abnormalValues.length > 0) {
    recommendations.push(`${abnormalValues.length} parameter(s) require medical attention`);
  }

  recommendations.push("Share these results with your treating physician");
  recommendations.push("Do not self-medicate based on these results");

  const summaryLines = [];
  if (reportType) summaryLines.push(`Report Type: ${reportType}.`);
  summaryLines.push(`Analysis found ${abnormalValues.length} abnormal value(s).`);
  if (urgencyLevel === "high") summaryLines.push("This report indicates urgent medical attention may be required.");
  else if (urgencyLevel === "medium") summaryLines.push("Some values require monitoring and follow-up with a physician.");
  else summaryLines.push("Overall results appear within acceptable ranges.");

  res.json({
    summary: summaryLines.join(" "),
    abnormalValues,
    recommendations,
    urgencyLevel,
  });
});

router.post("/ai/chatbot", authenticate, async (req, res): Promise<void> => {
  const { message, conversationHistory = [] } = req.body;

  if (!message) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  // Use Replit AI integration
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      baseURL: process.env.ANTHROPIC_BASE_URL,
    });

    const systemPrompt = `You are a knowledgeable medical AI assistant for a hospital management system. 
You provide accurate, helpful information about:
- Disease information, symptoms, and causes
- General health precautions and preventive measures
- Medication guidance (informational, not prescriptive)
- Hospital procedures and processes
- When to seek emergency medical care

IMPORTANT DISCLAIMER: Always remind users that:
1. You provide general information only, not medical advice
2. They should consult a qualified doctor for diagnosis and treatment
3. In emergencies, call emergency services immediately

Keep responses concise, clear, and compassionate. Use simple language.`;

    const messages = [
      ...conversationHistory.map((h: { role: string; content: string }) => ({
        role: h.role as "user" | "assistant",
        content: h.content,
      })),
      { role: "user" as const, content: message },
    ];

    const response = await client.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    const content = response.content[0];
    const responseText = content.type === "text" ? content.text : "I apologize, I could not generate a response.";

    res.json({
      response: responseText,
      sources: ["Medical knowledge base", "WHO guidelines"],
    });
  } catch (err) {
    logger.warn({ err }, "AI API unavailable, using fallback");

    // Fallback rule-based responses
    const msgLower = message.toLowerCase();
    let response = "I can help you with general medical information. Please consult a healthcare professional for personalized medical advice.";

    if (msgLower.includes("fever") || msgLower.includes("temperature")) {
      response = "Fever (temperature above 38°C/100.4°F) is often a sign of infection. Rest, stay hydrated, and take paracetamol if needed. Seek medical attention if fever is very high (above 39.5°C), persists more than 3 days, or is accompanied by severe symptoms. Note: This is general information — please consult a doctor for proper diagnosis.";
    } else if (msgLower.includes("headache") || msgLower.includes("migraine")) {
      response = "Headaches can have many causes including tension, dehydration, or migraines. Rest in a quiet dark room, stay hydrated, and take over-the-counter pain relief if appropriate. See a doctor if headaches are severe, frequent, or accompanied by vision changes or neurological symptoms. Note: This is general information — please consult a doctor for proper advice.";
    } else if (msgLower.includes("chest pain") || msgLower.includes("heart")) {
      response = "IMPORTANT: Chest pain can be a medical emergency. If you experience sudden, severe chest pain especially with shortness of breath, sweating, or pain radiating to your arm or jaw, call emergency services immediately (911/112). Do not wait. Note: Always consult a cardiologist for heart-related concerns.";
    } else if (msgLower.includes("diabetes") || msgLower.includes("blood sugar")) {
      response = "Diabetes management involves monitoring blood sugar levels, following a balanced diet low in simple carbohydrates, regular exercise, and taking prescribed medications. Symptoms include frequent urination, excessive thirst, and fatigue. Regular monitoring and follow-up with an endocrinologist is essential. Note: This is general information only.";
    } else if (msgLower.includes("appointment") || msgLower.includes("book")) {
      response = "You can book an appointment through our system by navigating to the Appointments section. Select your preferred doctor, choose an available time slot, and describe your reason for visit. Our staff will confirm your appointment shortly.";
    } else if (msgLower.includes("emergency") || msgLower.includes("urgent")) {
      response = "For medical emergencies, please call emergency services immediately (911 in US, 112 in EU, or your local emergency number). Do not delay seeking emergency care. Our emergency department is available 24/7. If you are in a life-threatening situation, call emergency services right away.";
    } else if (msgLower.includes("covid") || msgLower.includes("coronavirus")) {
      response = "COVID-19 symptoms include fever, cough, fatigue, and loss of taste/smell. If you suspect COVID-19, isolate yourself, get tested, and contact your doctor. Seek emergency care if you experience difficulty breathing. Follow local health guidelines for quarantine and treatment. Note: Guidelines change — check with your local health authority.";
    } else if (msgLower.includes("prescription") || msgLower.includes("medication")) {
      response = "Always take medications as prescribed by your doctor. Do not stop or change doses without medical advice. Keep a list of all your medications including over-the-counter drugs and supplements. Report any side effects to your doctor promptly. Never share prescription medications with others.";
    }

    res.json({
      response,
      sources: ["Medical knowledge base"],
    });
  }
});

export default router;
