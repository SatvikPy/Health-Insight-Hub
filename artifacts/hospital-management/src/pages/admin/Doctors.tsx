import { useState } from "react";
import Layout from "@/components/Layout";
import { useListDoctors, useCreateDoctor, useDeleteDoctor, useListPatients } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { Stethoscope, Search, Trash2, Plus, Star } from "lucide-react";

export default function AdminDoctors() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ userId: "", specialization: "", experience: "", qualification: "", consultationFee: "", bio: "" });

  const { data: doctorsData, isLoading } = useListDoctors({ limit: 100 });
  const { data: usersData } = useListPatients({ limit: 100 }); // Use any data for user IDs
  const createMut = useCreateDoctor();
  const deleteMut = useDeleteDoctor();

  const doctors = (doctorsData?.data ?? []).filter(d => {
    const s = search.toLowerCase();
    return !s ||
      d.user?.username?.toLowerCase().includes(s) ||
      d.user?.firstName?.toLowerCase().includes(s) ||
      d.user?.lastName?.toLowerCase().includes(s) ||
      d.specialization?.toLowerCase().includes(s);
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMut.mutateAsync({
      data: {
        userId: parseInt(form.userId),
        specialization: form.specialization,
        experience: form.experience ? parseInt(form.experience) : null,
        qualification: form.qualification || null,
        consultationFee: form.consultationFee ? parseFloat(form.consultationFee) : null,
        bio: form.bio || null,
      }
    });
    qc.invalidateQueries({ queryKey: ["/api/doctors"] });
    setShowAdd(false);
    setForm({ userId: "", specialization: "", experience: "", qualification: "", consultationFee: "", bio: "" });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this doctor profile?")) return;
    await deleteMut.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: ["/api/doctors"] });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Doctors</h1>
            <p className="text-muted-foreground text-sm mt-1">{doctorsData?.total ?? 0} registered doctors</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Doctor
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search doctors..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1,2,3].map(i => <div key={i} className="h-40 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : doctors.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Stethoscope className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No doctors found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map(doctor => (
              <Card key={doctor.id} className="border-border/60 hover:shadow-sm transition-all">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-base font-bold text-primary">
                          {(doctor.user?.firstName || doctor.user?.username || "D").charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-foreground text-sm">
                          Dr. {doctor.user?.firstName && doctor.user?.lastName
                            ? `${doctor.user.firstName} ${doctor.user.lastName}`
                            : doctor.user?.username ?? "Unknown"}
                        </p>
                        <p className="text-xs text-primary font-medium">{doctor.specialization}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(doctor.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    {doctor.qualification && <p>🎓 {doctor.qualification}</p>}
                    {doctor.experience && <p>⏳ {doctor.experience} years experience</p>}
                    {doctor.consultationFee && <p>💰 Consultation: ${doctor.consultationFee}</p>}
                    {doctor.user?.email && <p>📧 {doctor.user.email}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Doctor Profile</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>User ID (of registered doctor user) <span className="text-destructive">*</span></Label>
              <Input type="number" placeholder="User ID" value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} required />
              <p className="text-xs text-muted-foreground">The user must already be registered with role DOCTOR</p>
            </div>
            <div className="space-y-1.5">
              <Label>Specialization <span className="text-destructive">*</span></Label>
              <Input placeholder="e.g. Cardiologist" value={form.specialization} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Years of Experience</Label>
                <Input type="number" placeholder="10" value={form.experience} onChange={e => setForm(f => ({ ...f, experience: e.target.value }))} min={0} />
              </div>
              <div className="space-y-1.5">
                <Label>Consultation Fee ($)</Label>
                <Input type="number" placeholder="100" value={form.consultationFee} onChange={e => setForm(f => ({ ...f, consultationFee: e.target.value }))} min={0} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Qualification</Label>
              <Input placeholder="MBBS, MD, PhD..." value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={createMut.isPending}>
                {createMut.isPending ? "Adding..." : "Add Doctor"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
