import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListPrescriptions, useListPatients } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Pill } from "lucide-react";
import { format } from "date-fns";

export default function PatientPrescriptions() {
  const { user } = useAuth();
  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const { data: prescriptionsData, isLoading } = useListPrescriptions(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );

  const prescriptions = prescriptionsData?.data ?? [];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Prescriptions</h1>
          <p className="text-muted-foreground text-sm mt-1">View all your prescriptions from doctors</p>
        </div>

        {isLoading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : prescriptions.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No prescriptions yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5">
            {prescriptions.map(presc => (
              <Card key={presc.id} className="border-border/60 hover:shadow-sm transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">
                          Dr. {presc.appointment?.doctor?.user?.firstName && presc.appointment?.doctor?.user?.lastName
                            ? `${presc.appointment.doctor.user.firstName} ${presc.appointment.doctor.user.lastName}`
                            : presc.appointment?.doctor?.user?.username ?? "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {presc.createdAt ? format(new Date(presc.createdAt), "MMMM d, yyyy") : ""}
                        </p>
                      </div>
                    </div>
                    {presc.diagnosis && (
                      <span className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
                        {presc.diagnosis}
                      </span>
                    )}
                  </div>

                  {presc.medicines && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Medicines</p>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(presc.medicines)
                          ? presc.medicines.map((med: any, i: number) => (
                              <span key={i} className="flex items-center gap-1.5 bg-muted px-3 py-1.5 rounded-lg text-sm">
                                <Pill className="w-3.5 h-3.5 text-muted-foreground" />
                                {typeof med === "string" ? med : JSON.stringify(med)}
                              </span>
                            ))
                          : <span className="text-sm text-foreground">{String(presc.medicines)}</span>
                        }
                      </div>
                    </div>
                  )}

                  {presc.instructions && (
                    <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Instructions</p>
                      <p className="text-sm text-foreground">{presc.instructions}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
