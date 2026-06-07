import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListAppointments, useListDoctors } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Users, User } from "lucide-react";

export default function DoctorPatients() {
  const { user } = useAuth();
  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const myDoctor = doctorsData?.data.find(d => d.user?.id === user?.id);

  const { data: appointmentsData } = useListAppointments(
    { doctorId: myDoctor?.id },
    { query: { enabled: !!myDoctor } }
  );

  const appts = appointmentsData?.data ?? [];
  const seenPatientIds = new Set<number>();
  const uniquePatients = appts.filter(a => {
    if (a.patientId && !seenPatientIds.has(a.patientId)) {
      seenPatientIds.add(a.patientId);
      return true;
    }
    return false;
  }).map(a => a.patient);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Patients</h1>
          <p className="text-muted-foreground text-sm mt-1">{uniquePatients.length} patient{uniquePatients.length !== 1 ? "s" : ""} who have had appointments with you</p>
        </div>

        {uniquePatients.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No patients yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {uniquePatients.map((patient) => {
              if (!patient) return null;
              const patientAppts = appts.filter(a => a.patientId === patient.id);
              const lastAppt = patientAppts.sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())[0];
              return (
                <Card key={patient.id} className="border-border/60 hover:shadow-sm transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-base font-bold text-primary">
                          {(patient.user?.firstName || patient.user?.username || "P").charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {patient.user?.firstName && patient.user?.lastName
                            ? `${patient.user.firstName} ${patient.user.lastName}`
                            : patient.user?.username ?? "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">{patient.user?.email}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {patient.age && <span className="bg-muted px-2 py-0.5 rounded">Age: {patient.age}</span>}
                          {patient.bloodGroup && <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded">{patient.bloodGroup}</span>}
                          {patient.gender && <span className="bg-muted px-2 py-0.5 rounded">{patient.gender}</span>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {patientAppts.length} appointment{patientAppts.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
