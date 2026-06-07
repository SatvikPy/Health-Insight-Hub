import { useState } from "react";
import Layout from "@/components/Layout";
import { useListAppointments, useUpdateAppointment, useDeleteAppointment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, Search, Trash2, CheckCircle, X } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function AdminAppointments() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const { data: appointmentsData, isLoading } = useListAppointments({ limit: 100 });
  const updateMut = useUpdateAppointment();
  const deleteMut = useDeleteAppointment();

  const appts = (appointmentsData?.data ?? []).filter(a => {
    const matchStatus = filter === "ALL" || a.status === filter;
    const s = search.toLowerCase();
    const matchSearch = !s ||
      a.patient?.user?.firstName?.toLowerCase().includes(s) ||
      a.patient?.user?.lastName?.toLowerCase().includes(s) ||
      a.patient?.user?.username?.toLowerCase().includes(s) ||
      a.doctor?.user?.firstName?.toLowerCase().includes(s) ||
      a.doctor?.specialization?.toLowerCase().includes(s);
    return matchStatus && matchSearch;
  }).sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime());

  const handleStatus = async (id: number, status: string) => {
    await updateMut.mutateAsync({ id, data: { status } });
    qc.invalidateQueries({ queryKey: ["/api/appointments"] });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this appointment?")) return;
    await deleteMut.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: ["/api/appointments"] });
  };

  const TABS = ["ALL", "PENDING", "APPROVED", "COMPLETED", "CANCELLED"];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Appointments</h1>
          <p className="text-muted-foreground text-sm mt-1">{appointmentsData?.total ?? 0} total appointments</p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 w-48" />
          </div>
          <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
            {TABS.map(tab => (
              <button key={tab} onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                {tab}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : appts.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No appointments found</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/60">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {appts.map(appt => (
                  <div key={appt.id} className="flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-foreground">
                          {appt.patient?.user?.firstName && appt.patient?.user?.lastName
                            ? `${appt.patient.user.firstName} ${appt.patient.user.lastName}`
                            : appt.patient?.user?.username ?? "Unknown Patient"}
                        </p>
                        <span className="text-muted-foreground text-xs">→</span>
                        <p className="text-sm text-muted-foreground">
                          Dr. {appt.doctor?.user?.firstName && appt.doctor?.user?.lastName
                            ? `${appt.doctor.user.firstName} ${appt.doctor.user.lastName}`
                            : appt.doctor?.user?.username ?? "Unknown"}
                        </p>
                        {appt.doctor?.specialization && (
                          <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{appt.doctor.specialization}</span>
                        )}
                      </div>
                      <p className="text-xs text-primary mt-1">{format(new Date(appt.appointmentDate), "EEE, MMM d 'at' h:mm a")}</p>
                      {appt.reason && <p className="text-xs text-muted-foreground mt-0.5">{appt.reason}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[appt.status] ?? ""}`}>
                        {appt.status}
                      </span>
                      {appt.status === "PENDING" && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 gap-1"
                          onClick={() => handleStatus(appt.id, "APPROVED")}>
                          <CheckCircle className="w-3 h-3" /> Confirm
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(appt.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
