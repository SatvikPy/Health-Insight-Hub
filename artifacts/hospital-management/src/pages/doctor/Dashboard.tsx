import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListAppointments, useListDoctors } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Calendar, Users, FileText, Clock, ArrowRight } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const myDoctor = doctorsData?.data.find(d => d.user?.id === user?.id);

  const { data: appointmentsData } = useListAppointments(
    { doctorId: myDoctor?.id },
    { query: { enabled: !!myDoctor } }
  );

  const allAppts = appointmentsData?.data ?? [];
  const now = new Date();

  const todayAppts = allAppts.filter(a => {
    const d = new Date(a.appointmentDate);
    return d.toDateString() === now.toDateString();
  });

  const upcomingAppts = allAppts
    .filter(a => new Date(a.appointmentDate) > now && a.status !== "CANCELLED")
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
    .slice(0, 5);

  const pendingCount = allAppts.filter(a => a.status === "PENDING").length;
  const completedCount = allAppts.filter(a => a.status === "COMPLETED").length;
  const uniquePatients = new Set(allAppts.map(a => a.patientId)).size;

  const displayName = user?.firstName ? `Dr. ${user.firstName} ${user?.lastName ?? ""}` : `Dr. ${user?.username}`;

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Welcome, {displayName}</h1>
          <p className="text-muted-foreground mt-1">
            {myDoctor?.specialization} • {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Today's Appointments", value: todayAppts.length, icon: Clock, color: "text-blue-500 bg-blue-50" },
            { label: "Pending", value: pendingCount, icon: Calendar, color: "text-yellow-500 bg-yellow-50" },
            { label: "Completed", value: completedCount, icon: FileText, color: "text-green-500 bg-green-50" },
            { label: "Total Patients", value: uniquePatients, icon: Users, color: "text-purple-500 bg-purple-50" },
          ].map(stat => (
            <Card key={stat.label} className="border-border/60">
              <CardContent className="p-4">
                <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Upcoming appointments */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Upcoming Appointments</CardTitle>
              <Link href="/doctor/appointments">
                <Button variant="ghost" size="sm" className="gap-1 text-xs">View all <ArrowRight className="w-3 h-3" /></Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingAppts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No upcoming appointments</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {upcomingAppts.map(appt => (
                  <div key={appt.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">
                        {(appt.patient?.user?.firstName || appt.patient?.user?.username || "P").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {appt.patient?.user?.firstName && appt.patient?.user?.lastName
                          ? `${appt.patient.user.firstName} ${appt.patient.user.lastName}`
                          : appt.patient?.user?.username ?? "Unknown Patient"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{appt.reason ?? "General Consultation"}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-primary font-medium">{format(new Date(appt.appointmentDate), "MMM d")}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(appt.appointmentDate), "h:mm a")}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[appt.status] ?? ""}`}>
                      {appt.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
