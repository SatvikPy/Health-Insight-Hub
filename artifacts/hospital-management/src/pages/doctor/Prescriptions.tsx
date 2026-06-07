import { useState } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListPrescriptions, useListAppointments, useListDoctors, useCreatePrescription } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Plus, Pill } from "lucide-react";
import { format } from "date-fns";

export default function DoctorPrescriptions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ appointmentId: "", medicines: "", diagnosis: "", instructions: "" });

  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const myDoctor = doctorsData?.data.find(d => d.user?.id === user?.id);

  const { data: appointmentsData } = useListAppointments(
    { doctorId: myDoctor?.id },
    { query: { enabled: !!myDoctor } }
  );

  const completedAppts = (appointmentsData?.data ?? []).filter(a => a.status === "COMPLETED" || a.status === "APPROVED");

  const { data: prescriptionsData, isLoading } = useListPrescriptions({});
  const prescriptions = (prescriptionsData?.data ?? []).filter(p =>
    completedAppts.some(a => a.id === p.appointmentId)
  );

  const createMut = useCreatePrescription();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const medicines = form.medicines.split(",").map(m => m.trim()).filter(Boolean);
    await createMut.mutateAsync({
      data: {
        appointmentId: parseInt(form.appointmentId),
        medicines,
        diagnosis: form.diagnosis || null,
        instructions: form.instructions || null,
      }
    });
    qc.invalidateQueries({ queryKey: ["/api/prescriptions"] });
    setShowAdd(false);
    setForm({ appointmentId: "", medicines: "", diagnosis: "", instructions: "" });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Prescriptions</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage prescriptions for your patients</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Prescription
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : prescriptions.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No prescriptions yet</p>
              <Button onClick={() => setShowAdd(true)} className="mt-4 gap-2">
                <Plus className="w-4 h-4" /> Create First Prescription
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {prescriptions.map(presc => (
              <Card key={presc.id} className="border-border/60">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">
                        Patient: {presc.appointment?.patient?.user?.firstName && presc.appointment?.patient?.user?.lastName
                          ? `${presc.appointment.patient.user.firstName} ${presc.appointment.patient.user.lastName}`
                          : presc.appointment?.patient?.user?.username ?? "Unknown"}
                      </p>
                      {presc.diagnosis && <p className="text-sm text-primary font-medium mt-0.5">Diagnosis: {presc.diagnosis}</p>}
                      <p className="text-xs text-muted-foreground">{format(new Date(presc.createdAt), "MMM d, yyyy")}</p>
                    </div>
                  </div>
                  {presc.medicines && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {(Array.isArray(presc.medicines) ? presc.medicines : []).map((med: any, i: number) => (
                        <span key={i} className="flex items-center gap-1.5 bg-muted px-3 py-1.5 rounded-lg text-sm">
                          <Pill className="w-3.5 h-3.5 text-muted-foreground" />
                          {typeof med === "string" ? med : JSON.stringify(med)}
                        </span>
                      ))}
                    </div>
                  )}
                  {presc.instructions && (
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{presc.instructions}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Prescription</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Select Appointment <span className="text-destructive">*</span></Label>
              <select
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={form.appointmentId} onChange={e => setForm(f => ({ ...f, appointmentId: e.target.value }))} required
              >
                <option value="">Choose appointment...</option>
                {completedAppts.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.patient?.user?.firstName && a.patient?.user?.lastName
                      ? `${a.patient.user.firstName} ${a.patient.user.lastName}`
                      : a.patient?.user?.username} — {format(new Date(a.appointmentDate), "MMM d, yyyy")}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Diagnosis</Label>
              <Input placeholder="Primary diagnosis" value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Medicines <span className="text-destructive">*</span></Label>
              <Input placeholder="Paracetamol 500mg, Amoxicillin 250mg (comma-separated)" value={form.medicines} onChange={e => setForm(f => ({ ...f, medicines: e.target.value }))} required />
            </div>
            <div className="space-y-1.5">
              <Label>Instructions</Label>
              <textarea
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[80px] resize-none"
                placeholder="Dosage instructions, diet restrictions, follow-up..."
                value={form.instructions}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
              />
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={createMut.isPending}>
                {createMut.isPending ? "Creating..." : "Create Prescription"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
