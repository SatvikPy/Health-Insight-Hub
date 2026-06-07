import { useState } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListAppointments, useListDoctors, useUpdateAppointment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Calendar, CheckCircle, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function DoctorAppointments() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("ALL");

  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const myDoctor = doctorsData?.data.find(d => d.user?.id === user?.id);

  const { data: appointmentsData, isLoading } = useListAppointments(
    { doctorId: myDoctor?.id },
    { query: { enabled: !!myDoctor } }
  );
  const updateMut = useUpdateAppointment();

  const handleStatus = async (id: number, status: string) => {
    await updateMut.mutateAsync({ id, data: { status } });
    qc.invalidateQueries({ queryKey: ["/api/appointments"] });
  };

  const appts = (appointmentsData?.data ?? []).filter(a =>
    filter === "ALL" || a.status === filter
  ).sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());

  const TABS = ["ALL", "PENDING", "APPROVED", "COMPLETED", "CANCELLED"];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Appointments</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your patient appointments</p>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 bg-muted/50 p-1 rounded-lg w-fit flex-wrap">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : appts.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No appointments {filter !== "ALL" ? `with status "${filter}"` : ""}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {appts.map(appt => (
              <Card key={appt.id} className="border-border/60 hover:shadow-sm transition-all">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">
                        {(appt.patient?.user?.firstName || appt.patient?.user?.username || "P").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-foreground">
                            {appt.patient?.user?.firstName && appt.patient?.user?.lastName
                              ? `${appt.patient.user.firstName} ${appt.patient.user.lastName}`
                              : appt.patient?.user?.username ?? "Unknown Patient"}
                          </p>
                          {appt.reason && <p className="text-sm text-muted-foreground mt-0.5">{appt.reason}</p>}
                          {appt.notes && <p className="text-xs text-muted-foreground mt-1 italic">Notes: {appt.notes}</p>}
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_COLORS[appt.status] ?? ""}`}>
                          {appt.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs text-primary font-medium">
                          {format(new Date(appt.appointmentDate), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                        </span>
                      </div>

                      {/* Action buttons */}
                      {appt.status === "PENDING" && (
                        <div className="flex gap-2 mt-3">
                          <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs text-green-600 border-green-200 hover:bg-green-50"
                            onClick={() => handleStatus(appt.id, "APPROVED")}>
                            <CheckCircle className="w-3.5 h-3.5" /> Confirm
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => handleStatus(appt.id, "CANCELLED")}>
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </Button>
                        </div>
                      )}
                      {appt.status === "APPROVED" && (
                        <Button size="sm" variant="outline" className="mt-3 gap-1.5 h-7 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                          onClick={() => handleStatus(appt.id, "COMPLETED")}>
                          <CheckCircle className="w-3.5 h-3.5" /> Mark Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
