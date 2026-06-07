import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListDoctors } from "@workspace/api-client-react";
import { Activity, Shield, Brain, Calendar, FileText, Users, Star, ArrowRight, HeartPulse, Microscope, Stethoscope } from "lucide-react";

const SPECIALIZATIONS = ["Cardiologist", "Neurologist", "Pulmonologist", "Endocrinologist", "Gastroenterologist", "Orthopedic", "Dermatologist", "Ophthalmologist"];

const STATS = [
  { label: "Patients Served", value: "50,000+", icon: Users },
  { label: "Specialist Doctors", value: "200+", icon: Stethoscope },
  { label: "Years of Excellence", value: "25+", icon: Star },
  { label: "Departments", value: "40+", icon: HeartPulse },
];

const SERVICES = [
  { title: "AI Disease Prediction", desc: "Enter your symptoms and get an instant AI-powered disease prediction with specialist recommendations.", icon: Brain },
  { title: "Online Appointments", desc: "Book appointments with specialists from the comfort of your home, available 24/7.", icon: Calendar },
  { title: "Digital Health Records", desc: "Access your complete medical history, prescriptions, and reports securely online.", icon: FileText },
  { title: "AI Medical Chatbot", desc: "Get instant answers to your health questions from our intelligent medical assistant.", icon: Activity },
  { title: "Expert Specialists", desc: "Access a network of board-certified specialists across all major medical disciplines.", icon: Stethoscope },
  { title: "Lab & Reports", desc: "Upload and analyze your medical reports with AI-powered insights and abnormality detection.", icon: Microscope },
];

export default function LandingPage() {
  const { data: doctorsData } = useListDoctors({ limit: 8 });

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span>MediCore HMS</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/8 via-background to-accent/5 py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm font-medium mb-6">
              <Shield className="w-4 h-4" />
              AI-Powered Healthcare Platform
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6">
              Modern Hospital Management with{" "}
              <span className="text-primary">Intelligent Care</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              A comprehensive healthcare platform connecting patients, doctors, and administrators with AI-powered tools for disease prediction, smart appointments, and complete medical record management.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Register as Patient
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">Sign In to Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Stat cards */}
        <div className="max-w-7xl mx-auto mt-16 grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((stat) => (
            <Card key={stat.label} className="border-border/60 shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <stat.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="py-20 px-6 bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3">Complete Healthcare Services</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Everything you need for modern healthcare management, powered by artificial intelligence.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s) => (
              <Card key={s.title} className="border-border/60 hover:border-primary/30 hover:shadow-md transition-all">
                <CardContent className="p-6">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <s.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Doctors */}
      {Array.isArray(doctorsData?.data) && doctorsData.data.length > 0 && (
        <section className="py-20 px-6 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-3">Our Specialist Doctors</h2>
              <p className="text-muted-foreground">Board-certified specialists dedicated to your health</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {doctorsData.data.slice(0, 8).map((doctor) => (
                <Card key={doctor.id} className="border-border/60 hover:shadow-md transition-all text-center">
                  <CardContent className="p-6">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <span className="text-2xl font-bold text-primary">
                        {(doctor.user?.firstName || doctor.user?.username || "D").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <h3 className="font-semibold text-foreground text-sm mb-1">
                      Dr. {doctor.user?.firstName && doctor.user?.lastName
                        ? `${doctor.user.firstName} ${doctor.user.lastName}`
                        : doctor.user?.username}
                    </h3>
                    <p className="text-xs text-primary font-medium mb-2">{doctor.specialization}</p>
                    {doctor.experience && (
                      <p className="text-xs text-muted-foreground">{doctor.experience} years experience</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Specializations */}
      <section className="py-20 px-6 bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-3">Medical Specializations</h2>
            <p className="text-muted-foreground">Expert care across all major medical disciplines</p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            {SPECIALIZATIONS.map((spec) => (
              <span key={spec} className="px-4 py-2 bg-primary/8 text-primary border border-primary/20 rounded-full text-sm font-medium">
                {spec}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-primary">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Experience Smarter Healthcare?</h2>
          <p className="text-primary-foreground/80 mb-8">
            Join thousands of patients who trust MediCore HMS for their healthcare management.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/register">
              <Button variant="secondary" size="lg" className="gap-2">
                Create Free Account
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-foreground">MediCore HMS</span>
          </div>
          <p className="text-sm text-muted-foreground">
            AI-Powered Hospital Management System — Providing quality healthcare management
          </p>
        </div>
      </footer>
    </div>
  );
}
