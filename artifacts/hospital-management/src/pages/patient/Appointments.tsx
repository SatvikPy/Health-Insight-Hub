import { useState } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import {
  useListAppointments, useListPatients, useListDoctors,
  useCreateAppointment, useUpdateAppointment
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Calendar, X } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function PatientAppointments() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showBook, setShowBook] = useState(false);
  const [form, setForm] = useState({ doctorId: "", appointmentDate: "", reason: "", notes: "" });
  const [error, setError] = useState("");

  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const { data: appointmentsData, isLoading } = useListAppointments(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );
  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const createMut = useCreateAppointment();
  const cancelMut = useUpdateAppointment();

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myPatient) { setError("Please complete your patient profile first."); return; }
    setError("");
    try {
      await createMut.mutateAsync({
        data: {
          patientId: myPatient.id,
          doctorId: parseInt(form.doctorId),
          appointmentDate: form.appointmentDate,
          reason: form.reason || null,
          notes: form.notes || null,
        }
      });
      qc.invalidateQueries({ queryKey: ["/api/appointments"] });
      setShowBook(false);
      setForm({ doctorId: "", appointmentDate: "", reason: "", notes: "" });
    } catch (err: any) {
      setError(err?.data?.error ?? "Failed to book appointment");
    }
  };

  const handleCancel = async (id: number) => {
    await cancelMut.mutateAsync({ id, data: { status: "CANCELLED" } });
    qc.invalidateQueries({ queryKey: ["/api/appointments"] });
  };

  const appts = appointmentsData?.data ?? [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Appointments</h1>
            <p className="text-muted-foreground text-sm mt-1">View and manage your appointments</p>
          </div>
          <Button onClick={() => setShowBook(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Book Appointment
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : appts.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No appointments yet</p>
              <Button onClick={() => setShowBook(true)} className="mt-4 gap-2">
                <Plus className="w-4 h-4" /> Book Your First Appointment
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {appts.map(appt => (
              <Card key={appt.id} className="border-border/60 hover:shadow-sm transition-all">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          Dr. {appt.doctor?.user?.firstName && appt.doctor?.user?.lastName
                            ? `${appt.doctor.user.firstName} ${appt.doctor.user.lastName}`
                            : appt.doctor?.user?.username ?? "—"}
                        </p>
                        <p className="text-sm text-muted-foreground">{appt.doctor?.specialization}</p>
                        {appt.reason && <p className="text-xs text-muted-foreground mt-1">Reason: {appt.reason}</p>}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[appt.status] ?? ""}`}>
                          {appt.status}
                        </span>
                        {(appt.status === "PENDING" || appt.status === "APPROVED") && (
                          <Button variant="ghost" size="sm" className="h-7 text-destructive hover:text-destructive"
                            onClick={() => handleCancel(appt.id)}>
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-primary font-medium mt-2">
                      {format(new Date(appt.appointmentDate), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showBook} onOpenChange={setShowBook}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book an Appointment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBook} className="space-y-4">
            {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">{error}</div>}
            <div className="space-y-1.5">
              <Label>Select Doctor <span className="text-destructive">*</span></Label>
              <select
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={form.doctorId} onChange={e => setForm(f => ({ ...f, doctorId: e.target.value }))} required
              >
                <option value="">Choose a doctor...</option>
                {doctorsData?.data.map(d => (
                  <option key={d.id} value={d.id}>
                    Dr. {d.user?.firstName && d.user?.lastName ? `${d.user.firstName} ${d.user.lastName}` : d.user?.username} — {d.specialization}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Appointment Date & Time <span className="text-destructive">*</span></Label>
              <Input
                type="datetime-local"
                value={form.appointmentDate}
                onChange={e => setForm(f => ({ ...f, appointmentDate: e.target.value }))}
                min={new Date().toISOString().slice(0, 16)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reason for Visit</Label>
              <Input placeholder="Brief reason for visit" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Additional Notes</Label>
              <Input placeholder="Any additional information" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowBook(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={createMut.isPending}>
                {createMut.isPending ? "Booking..." : "Book Appointment"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
