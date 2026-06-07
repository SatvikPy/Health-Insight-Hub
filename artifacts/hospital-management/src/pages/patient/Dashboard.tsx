import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListAppointments, useListPrescriptions, useListBills, useListPatients } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Calendar, FileText, Receipt, Brain, MessageSquare, Clock, ArrowRight } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function PatientDashboard() {
  const { user } = useAuth();
  const displayName = user?.firstName ? `${user.firstName}` : user?.username;

  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const { data: appointmentsData } = useListAppointments(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );
  const { data: prescriptionsData } = useListPrescriptions(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );
  const { data: billsData } = useListBills(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );

  const upcomingAppts = appointmentsData?.data
    .filter(a => new Date(a.appointmentDate) >= new Date() && a.status !== "CANCELLED")
    .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
    .slice(0, 3) ?? [];

  const pendingBills = billsData?.data.filter(b => b.status === "PENDING") ?? [];
  const totalOwed = pendingBills.reduce((s, b) => s + parseFloat(b.amount), 0);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Good morning, {displayName}! 👋</h1>
          <p className="text-muted-foreground mt-1">Here's your health overview for today.</p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Appointments", value: appointmentsData?.total ?? 0, icon: Calendar, href: "/patient/appointments", color: "text-blue-500 bg-blue-50" },
            { label: "Prescriptions", value: prescriptionsData?.total ?? 0, icon: FileText, href: "/patient/prescriptions", color: "text-green-500 bg-green-50" },
            { label: "Pending Bills", value: pendingBills.length, icon: Receipt, href: "/patient/bills", color: "text-yellow-500 bg-yellow-50" },
            { label: "Amount Due", value: `$${totalOwed.toFixed(0)}`, icon: Receipt, href: "/patient/bills", color: "text-red-500 bg-red-50" },
          ].map(stat => (
            <Link key={stat.label} href={stat.href}>
              <Card className="border-border/60 hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer">
                <CardContent className="p-4">
                  <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Upcoming Appointments */}
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Upcoming Appointments</CardTitle>
                <Link href="/patient/appointments">
                  <Button variant="ghost" size="sm" className="gap-1 text-xs">View all <ArrowRight className="w-3 h-3" /></Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {upcomingAppts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No upcoming appointments</p>
                  <Link href="/patient/appointments">
                    <Button size="sm" variant="outline" className="mt-3 gap-1">Book now <ArrowRight className="w-3 h-3" /></Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingAppts.map(appt => (
                    <div key={appt.id} className="flex items-start gap-3 p-3 bg-muted/40 rounded-lg">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Clock className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          Dr. {appt.doctor?.user?.firstName && appt.doctor?.user?.lastName
                            ? `${appt.doctor.user.firstName} ${appt.doctor.user.lastName}`
                            : appt.doctor?.user?.username ?? "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">{appt.doctor?.specialization}</p>
                        <p className="text-xs text-primary mt-1">
                          {format(new Date(appt.appointmentDate), "MMM d, yyyy 'at' h:mm a")}
                        </p>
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

          {/* AI Tools */}
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">AI Health Tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/patient/symptom-checker">
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 rounded-xl hover:shadow-sm transition-all cursor-pointer">
                  <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center">
                    <Brain className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Symptom Checker</p>
                    <p className="text-xs text-muted-foreground mt-0.5">AI disease prediction from symptoms</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-primary ml-auto" />
                </div>
              </Link>
              <Link href="/patient/chatbot">
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-accent/5 to-accent/10 border border-accent/20 rounded-xl hover:shadow-sm transition-all cursor-pointer">
                  <div className="w-11 h-11 rounded-xl bg-accent/15 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">Medical AI Chatbot</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Ask health questions anytime</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-accent ml-auto" />
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
