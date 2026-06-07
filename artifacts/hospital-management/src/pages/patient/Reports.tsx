import { useState } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListMedicalReports, useListPatients, useCreateMedicalReport, useAnalyzeReport } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus, AlertTriangle, CheckCircle } from "lucide-react";
import { format } from "date-fns";

export default function PatientReports() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [analysisForm, setAnalysisForm] = useState({ reportText: "", reportType: "" });
  const [form, setForm] = useState({ reportType: "", summary: "" });

  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const { data: reportsData, isLoading } = useListMedicalReports(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );
  const createMut = useCreateMedicalReport();
  const analyzeMut = useAnalyzeReport();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myPatient) return;
    await createMut.mutateAsync({
      data: { patientId: myPatient.id, reportType: form.reportType || null, summary: form.summary || null }
    });
    qc.invalidateQueries({ queryKey: ["/api/medical-reports"] });
    setShowAdd(false);
    setForm({ reportType: "", summary: "" });
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await analyzeMut.mutateAsync({
      data: { reportText: analysisForm.reportText, reportType: analysisForm.reportType || undefined }
    });
    setAnalysisResult(result);
  };

  const URGENCY_COLOR: Record<string, string> = {
    low: "text-green-600 bg-green-50",
    medium: "text-yellow-600 bg-yellow-50",
    high: "text-red-600 bg-red-50",
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Medical Reports</h1>
            <p className="text-muted-foreground text-sm mt-1">View and analyze your medical reports</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAnalysis(true)} className="gap-2 text-sm">
              AI Analysis
            </Button>
            <Button onClick={() => setShowAdd(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Add Report
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : (reportsData?.data ?? []).length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <ClipboardList className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No medical reports yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {(reportsData?.data ?? []).map(report => (
              <Card key={report.id} className="border-border/60">
                <CardContent className="p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-foreground">{report.reportType ?? "Medical Report"}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(report.uploadedAt), "MMM d, yyyy")}
                      </p>
                    </div>
                    {report.summary && <p className="text-sm text-muted-foreground">{report.summary}</p>}
                    {report.abnormalValues && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(Array.isArray(report.abnormalValues) ? report.abnormalValues : []).map((val: any, i: number) => (
                          <span key={i} className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded">
                            {typeof val === "string" ? val : `${val.parameter}: ${val.value}`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Report Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Medical Report</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Report Type</Label>
              <Input placeholder="e.g. Blood Test, X-Ray, MRI" value={form.reportType} onChange={e => setForm(f => ({ ...f, reportType: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Summary</Label>
              <textarea
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[80px] resize-none"
                placeholder="Report summary..."
                value={form.summary}
                onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
              />
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={createMut.isPending}>
                {createMut.isPending ? "Adding..." : "Add Report"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* AI Analysis Dialog */}
      <Dialog open={showAnalysis} onOpenChange={setShowAnalysis}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>AI Report Analysis</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Report Type</Label>
              <Input placeholder="e.g. Blood Test" value={analysisForm.reportType} onChange={e => setAnalysisForm(f => ({ ...f, reportType: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Paste your report text <span className="text-destructive">*</span></Label>
              <textarea
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[120px] resize-none"
                placeholder="Paste your lab report text here, e.g. Hemoglobin: 10.5, Glucose: 115..."
                value={analysisForm.reportText}
                onChange={e => setAnalysisForm(f => ({ ...f, reportText: e.target.value }))}
              />
            </div>
            <Button onClick={handleAnalyze} className="w-full" disabled={analyzeMut.isPending || !analysisForm.reportText}>
              {analyzeMut.isPending ? "Analyzing..." : "Analyze Report"}
            </Button>

            {analysisResult && (
              <div className="space-y-4 mt-2 p-4 bg-muted/50 rounded-xl border border-border">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-foreground">Analysis Result</p>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${URGENCY_COLOR[analysisResult.urgencyLevel] ?? ""}`}>
                    {analysisResult.urgencyLevel} urgency
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{analysisResult.summary}</p>
                {analysisResult.abnormalValues?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Abnormal Values</p>
                    <div className="space-y-1.5">
                      {analysisResult.abnormalValues.map((val: any, i: number) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                          <span className="font-medium">{val.parameter}:</span>
                          <span className="text-red-600">{val.value}</span>
                          <span className="text-muted-foreground">(Normal: {val.normalRange})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {analysisResult.recommendations?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Recommendations</p>
                    <ul className="space-y-1.5">
                      {analysisResult.recommendations.map((rec: string, i: number) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
