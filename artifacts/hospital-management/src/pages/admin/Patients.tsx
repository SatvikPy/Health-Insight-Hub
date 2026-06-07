import { useState } from "react";
import Layout from "@/components/Layout";
import { useListPatients, useDeletePatient } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Search, Trash2, User } from "lucide-react";

export default function AdminPatients() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const { data: patientsData, isLoading } = useListPatients({ limit: 100 });
  const deleteMut = useDeletePatient();

  const patients = (patientsData?.data ?? []).filter(p => {
    const s = search.toLowerCase();
    return !s ||
      p.user?.username?.toLowerCase().includes(s) ||
      p.user?.email?.toLowerCase().includes(s) ||
      p.user?.firstName?.toLowerCase().includes(s) ||
      p.user?.lastName?.toLowerCase().includes(s);
  });

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this patient?")) return;
    await deleteMut.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: ["/api/patients"] });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Patients</h1>
            <p className="text-muted-foreground text-sm mt-1">{patientsData?.total ?? 0} registered patients</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {isLoading ? (
          <div className="grid gap-3">{[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : patients.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">{search ? "No patients found" : "No patients registered yet"}</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/60">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {patients.map(patient => (
                  <div key={patient.id} className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">
                        {(patient.user?.firstName || patient.user?.username || "P").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">
                        {patient.user?.firstName && patient.user?.lastName
                          ? `${patient.user.firstName} ${patient.user.lastName}`
                          : patient.user?.username ?? "Unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground">{patient.user?.email}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {patient.age && <span className="text-xs bg-muted px-2 py-0.5 rounded">Age {patient.age}</span>}
                      {patient.bloodGroup && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded">{patient.bloodGroup}</span>}
                      {patient.gender && <span className="text-xs bg-muted px-2 py-0.5 rounded">{patient.gender}</span>}
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(patient.id)}>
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
