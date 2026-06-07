import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Activity } from "lucide-react";

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({
    firstName: "", lastName: "", username: "", email: "",
    password: "", phone: "", role: "PATIENT"
  });
  const [error, setError] = useState("");
  const registerMutation = useRegister();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const result = await registerMutation.mutateAsync({
        data: {
          username: form.username,
          email: form.email,
          password: form.password,
          role: form.role as any,
          phone: form.phone || null,
          firstName: form.firstName || null,
          lastName: form.lastName || null,
        }
      });
      login(result.accessToken, result.user);
      const redirectMap: Record<string, string> = {
        PATIENT: "/patient/dashboard",
        DOCTOR: "/doctor/dashboard",
        ADMIN: "/admin/dashboard",
      };
      setLocation(redirectMap[result.user.role] ?? "/");
    } catch (err: any) {
      setError(err?.data?.error ?? "Registration failed. Please try again.");
    }
  };

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/8 via-background to-accent/5 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">MediCore HMS</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
          <p className="text-muted-foreground mt-1 text-sm">Join MediCore HMS to access smart healthcare</p>
        </div>

        <Card className="border-border shadow-md">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>First Name</Label>
                  <Input placeholder="John" value={form.firstName} onChange={update("firstName")} />
                </div>
                <div className="space-y-1.5">
                  <Label>Last Name</Label>
                  <Input placeholder="Doe" value={form.lastName} onChange={update("lastName")} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Username <span className="text-destructive">*</span></Label>
                <Input placeholder="johndoe" value={form.username} onChange={update("username")} required minLength={3} />
              </div>

              <div className="space-y-1.5">
                <Label>Email address <span className="text-destructive">*</span></Label>
                <Input type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} required />
              </div>

              <div className="space-y-1.5">
                <Label>Password <span className="text-destructive">*</span></Label>
                <Input type="password" placeholder="At least 6 characters" value={form.password} onChange={update("password")} required minLength={6} />
              </div>

              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input type="tel" placeholder="+1 234 567 8900" value={form.phone} onChange={update("phone")} />
              </div>

              <div className="space-y-1.5">
                <Label>I am registering as <span className="text-destructive">*</span></Label>
                <select
                  value={form.role}
                  onChange={update("role")}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="PATIENT">Patient</option>
                  <option value="DOCTOR">Doctor</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>

              <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? "Creating account..." : "Create Account"}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-sm text-center text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
