import { useState } from "react";
import Layout from "@/components/Layout";
import { usePredictDisease, useRecommendDoctor } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Brain, Plus, X, AlertCircle, CheckCircle, Stethoscope, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const COMMON_SYMPTOMS = [
  "Fever", "Cough", "Headache", "Fatigue", "Nausea", "Vomiting",
  "Body Ache", "Shortness of Breath", "Chest Pain", "Dizziness",
  "Sore Throat", "Runny Nose", "Diarrhea", "Loss of Appetite",
  "Joint Pain", "Rash", "Swelling", "Blurred Vision", "Chills",
];

export default function SymptomChecker() {
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [prediction, setPrediction] = useState<any>(null);
  const [recommendation, setRecommendation] = useState<any>(null);

  const predictMut = usePredictDisease();
  const recommendMut = useRecommendDoctor();

  const addSymptom = (s: string) => {
    const trimmed = s.trim();
    if (trimmed && !symptoms.includes(trimmed)) {
      setSymptoms(prev => [...prev, trimmed]);
    }
    setInput("");
  };

  const handlePredict = async () => {
    if (symptoms.length === 0) return;
    const result = await predictMut.mutateAsync({ data: { symptoms } });
    setPrediction(result);
    setRecommendation(null);
    if (result.disease) {
      const rec = await recommendMut.mutateAsync({ data: { disease: result.disease } });
      setRecommendation(rec);
    }
  };

  const confidenceColor = (c: number) => {
    if (c >= 0.7) return "text-green-600";
    if (c >= 0.5) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Symptom Checker</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Enter your symptoms to get an AI-powered disease prediction and specialist recommendation.
          </p>
        </div>

        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex gap-2">
          <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-yellow-700">
            <strong>Disclaimer:</strong> This tool provides general information only and is not a substitute for professional medical advice. Always consult a qualified doctor for diagnosis and treatment.
          </p>
        </div>

        {/* Symptom Input */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Your Symptoms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type a symptom and press Enter..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSymptom(input); } }}
                className="flex-1"
              />
              <Button variant="outline" onClick={() => addSymptom(input)} disabled={!input.trim()}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* Common symptoms */}
            <div>
              <p className="text-xs text-muted-foreground mb-2 font-medium">Common symptoms (click to add):</p>
              <div className="flex flex-wrap gap-2">
                {COMMON_SYMPTOMS.map(s => (
                  <button
                    key={s}
                    onClick={() => addSymptom(s)}
                    disabled={symptoms.includes(s)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      symptoms.includes(s)
                        ? "bg-primary text-white border-primary"
                        : "bg-background border-border text-muted-foreground hover:border-primary hover:text-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected symptoms */}
            {symptoms.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2 font-medium">Selected symptoms ({symptoms.length}):</p>
                <div className="flex flex-wrap gap-2">
                  {symptoms.map(s => (
                    <span key={s} className="flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm">
                      {s}
                      <button onClick={() => setSymptoms(prev => prev.filter(x => x !== s))}>
                        <X className="w-3 h-3 hover:text-primary/70" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Button
              onClick={handlePredict}
              disabled={symptoms.length === 0 || predictMut.isPending}
              className="w-full gap-2"
            >
              <Brain className="w-4 h-4" />
              {predictMut.isPending ? "Analyzing..." : "Analyze Symptoms"}
            </Button>
          </CardContent>
        </Card>

        {/* Prediction Result */}
        {prediction && (
          <Card className="border-primary/30 bg-primary/3">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">Prediction Result</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xl font-bold text-foreground">{prediction.disease}</p>
                  <p className="text-sm text-muted-foreground mt-1">{prediction.description}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-muted-foreground">Confidence</p>
                  <p className={`text-2xl font-bold ${confidenceColor(prediction.confidence)}`}>
                    {Math.round(prediction.confidence * 100)}%
                  </p>
                </div>
              </div>

              {prediction.recommendedSpecialist && (
                <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                  <Stethoscope className="w-4 h-4 text-primary" />
                  <span className="text-sm">Recommended Specialist: <strong>{prediction.recommendedSpecialist}</strong></span>
                </div>
              )}

              {prediction.precautions?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-foreground mb-2">Precautions & Recommendations:</p>
                  <ul className="space-y-2">
                    {prediction.precautions.map((p: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Doctor Recommendation */}
        {recommendation && (
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">Recommended Doctors</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{recommendation.reasoning}</p>
              {recommendation.matchingDoctors?.length > 0 ? (
                <div className="grid gap-3">
                  {recommendation.matchingDoctors.map((doc: any) => (
                    <div key={doc.id} className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-primary">
                          {(doc.user?.firstName || doc.user?.username || "D").charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground text-sm">
                          Dr. {doc.user?.firstName && doc.user?.lastName ? `${doc.user.firstName} ${doc.user.lastName}` : doc.user?.username}
                        </p>
                        <p className="text-xs text-muted-foreground">{doc.specialization}</p>
                        {doc.experience && <p className="text-xs text-muted-foreground">{doc.experience} years experience</p>}
                      </div>
                      {doc.consultationFee && (
                        <p className="text-sm font-semibold text-primary">${doc.consultationFee}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No {recommendation.specialist} available yet. Please contact the hospital.</p>
              )}

              <Link href="/patient/appointments">
                <Button className="w-full gap-2">
                  Book Appointment <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
