import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListPatients, useCreatePatient, useUpdatePatient } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { User, Save } from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export default function PatientProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    age: "", gender: "", bloodGroup: "", address: "", medicalHistory: "", emergencyContact: ""
  });

  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const createMut = useCreatePatient();
  const updateMut = useUpdatePatient();

  useEffect(() => {
    if (myPatient) {
      setForm({
        age: myPatient.age?.toString() ?? "",
        gender: myPatient.gender ?? "",
        bloodGroup: myPatient.bloodGroup ?? "",
        address: myPatient.address ?? "",
        medicalHistory: myPatient.medicalHistory ?? "",
        emergencyContact: myPatient.emergencyContact ?? "",
      });
    }
  }, [myPatient]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      age: form.age ? parseInt(form.age) : null,
      gender: form.gender || null,
      bloodGroup: form.bloodGroup || null,
      address: form.address || null,
      medicalHistory: form.medicalHistory || null,
      emergencyContact: form.emergencyContact || null,
    };
    if (myPatient) {
      await updateMut.mutateAsync({ id: myPatient.id, data });
    } else if (user) {
      await createMut.mutateAsync({ data: { userId: user.id, ...data } });
    }
    qc.invalidateQueries({ queryKey: ["/api/patients"] });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your health profile information</p>
        </div>

        {/* Account Info */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Account Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">
                  {(user?.firstName || user?.username || "U").charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.username}
                </p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                  {user?.role}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Health Profile */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Health Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Age</Label>
                  <Input type="number" placeholder="25" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} min={0} max={150} />
                </div>
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <select
                    className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Blood Group</Label>
                <select
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  value={form.bloodGroup} onChange={e => setForm(f => ({ ...f, bloodGroup: e.target.value }))}
                >
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input placeholder="Your address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Medical History</Label>
                <textarea
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring min-h-[80px] resize-none"
                  placeholder="Known conditions, allergies, past surgeries..."
                  value={form.medicalHistory}
                  onChange={e => setForm(f => ({ ...f, medicalHistory: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Emergency Contact</Label>
                <Input placeholder="Name and phone number" value={form.emergencyContact} onChange={e => setForm(f => ({ ...f, emergencyContact: e.target.value }))} />
              </div>
              <Button type="submit" className="gap-2" disabled={createMut.isPending || updateMut.isPending}>
                {saved ? "✓ Saved!" : createMut.isPending || updateMut.isPending ? "Saving..." : (<><Save className="w-4 h-4" /> Save Profile</>)}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
