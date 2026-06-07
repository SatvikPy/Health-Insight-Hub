import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import PatientDashboard from "@/pages/patient/Dashboard";
import PatientAppointments from "@/pages/patient/Appointments";
import PatientPrescriptions from "@/pages/patient/Prescriptions";
import PatientReports from "@/pages/patient/Reports";
import PatientBills from "@/pages/patient/Bills";
import PatientProfile from "@/pages/patient/Profile";
import SymptomChecker from "@/pages/patient/SymptomChecker";
import MedicalChatbot from "@/pages/patient/Chatbot";
import DoctorDashboard from "@/pages/doctor/Dashboard";
import DoctorAppointments from "@/pages/doctor/Appointments";
import DoctorPatients from "@/pages/doctor/Patients";
import DoctorPrescriptions from "@/pages/doctor/Prescriptions";
import DoctorReports from "@/pages/doctor/Reports";
import AdminDashboard from "@/pages/admin/Dashboard";
import AdminPatients from "@/pages/admin/Patients";
import AdminDoctors from "@/pages/admin/Doctors";
import AdminAppointments from "@/pages/admin/Appointments";
import AdminBilling from "@/pages/admin/Billing";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType; roles?: string[] }) {
  const { isAuthenticated, role, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!isAuthenticated) { window.location.href = "/login"; return null; }
  if (roles && role && !roles.includes(role)) {
    const redirect = role === "ADMIN" ? "/admin/dashboard" : role === "DOCTOR" ? "/doctor/dashboard" : "/patient/dashboard";
    window.location.href = redirect;
    return null;
  }
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/patient/dashboard" component={() => <ProtectedRoute component={PatientDashboard} roles={["PATIENT"]} />} />
      <Route path="/patient/appointments" component={() => <ProtectedRoute component={PatientAppointments} roles={["PATIENT"]} />} />
      <Route path="/patient/prescriptions" component={() => <ProtectedRoute component={PatientPrescriptions} roles={["PATIENT"]} />} />
      <Route path="/patient/reports" component={() => <ProtectedRoute component={PatientReports} roles={["PATIENT"]} />} />
      <Route path="/patient/bills" component={() => <ProtectedRoute component={PatientBills} roles={["PATIENT"]} />} />
      <Route path="/patient/profile" component={() => <ProtectedRoute component={PatientProfile} roles={["PATIENT"]} />} />
      <Route path="/patient/symptom-checker" component={() => <ProtectedRoute component={SymptomChecker} roles={["PATIENT"]} />} />
      <Route path="/patient/chatbot" component={() => <ProtectedRoute component={MedicalChatbot} roles={["PATIENT"]} />} />
      <Route path="/doctor/dashboard" component={() => <ProtectedRoute component={DoctorDashboard} roles={["DOCTOR"]} />} />
      <Route path="/doctor/appointments" component={() => <ProtectedRoute component={DoctorAppointments} roles={["DOCTOR"]} />} />
      <Route path="/doctor/patients" component={() => <ProtectedRoute component={DoctorPatients} roles={["DOCTOR"]} />} />
      <Route path="/doctor/prescriptions" component={() => <ProtectedRoute component={DoctorPrescriptions} roles={["DOCTOR"]} />} />
      <Route path="/doctor/reports" component={() => <ProtectedRoute component={DoctorReports} roles={["DOCTOR"]} />} />
      <Route path="/admin/dashboard" component={() => <ProtectedRoute component={AdminDashboard} roles={["ADMIN"]} />} />
      <Route path="/admin/patients" component={() => <ProtectedRoute component={AdminPatients} roles={["ADMIN"]} />} />
      <Route path="/admin/doctors" component={() => <ProtectedRoute component={AdminDoctors} roles={["ADMIN"]} />} />
      <Route path="/admin/appointments" component={() => <ProtectedRoute component={AdminAppointments} roles={["ADMIN"]} />} />
      <Route path="/admin/billing" component={() => <ProtectedRoute component={AdminBilling} roles={["ADMIN"]} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
