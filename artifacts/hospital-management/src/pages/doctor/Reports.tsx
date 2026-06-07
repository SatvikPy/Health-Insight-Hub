import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListMedicalReports, useListAppointments, useListDoctors } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { ClipboardList } from "lucide-react";
import { format } from "date-fns";

export default function DoctorReports() {
  const { user } = useAuth();
  const { data: doctorsData } = useListDoctors({ limit: 100 });
  const myDoctor = doctorsData?.data.find(d => d.user?.id === user?.id);

  const { data: appointmentsData } = useListAppointments(
    { doctorId: myDoctor?.id },
    { query: { enabled: !!myDoctor } }
  );

  const patientIds = [...new Set((appointmentsData?.data ?? []).map(a => a.patientId).filter(Boolean))];
  const { data: reportsData } = useListMedicalReports({});
  const reports = (reportsData?.data ?? []).filter(r => patientIds.includes(r.patientId));

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Patient Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">Medical reports from your patients</p>
        </div>

        {reports.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <ClipboardList className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No medical reports from your patients yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {reports.map(report => (
              <Card key={report.id} className="border-border/60">
                <CardContent className="p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="font-semibold text-foreground">{report.reportType ?? "Medical Report"}</p>
                        <p className="text-sm text-muted-foreground">
                          Patient: {report.patient?.user?.firstName && report.patient?.user?.lastName
                            ? `${report.patient.user.firstName} ${report.patient.user.lastName}`
                            : report.patient?.user?.username ?? "Unknown"}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">{format(new Date(report.uploadedAt), "MMM d, yyyy")}</p>
                    </div>
                    {report.summary && <p className="text-sm text-muted-foreground mt-2">{report.summary}</p>}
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
