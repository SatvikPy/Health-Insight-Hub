import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useListBills, useListPatients } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Receipt } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
};

export default function PatientBills() {
  const { user } = useAuth();
  const { data: patientsData } = useListPatients({});
  const myPatient = patientsData?.data.find(p => p.user?.id === user?.id);

  const { data: billsData, isLoading } = useListBills(
    { patientId: myPatient?.id },
    { query: { enabled: !!myPatient } }
  );

  const bills = billsData?.data ?? [];
  const totalPaid = bills.filter(b => b.status === "PAID").reduce((s, b) => s + parseFloat(b.amount), 0);
  const totalPending = bills.filter(b => b.status === "PENDING").reduce((s, b) => s + parseFloat(b.amount), 0);

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Bills</h1>
          <p className="text-muted-foreground text-sm mt-1">View your billing history</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="border-border/60 bg-green-50/50">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Total Paid</p>
              <p className="text-2xl font-bold text-green-600">${totalPaid.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card className="border-border/60 bg-yellow-50/50">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Amount Due</p>
              <p className="text-2xl font-bold text-yellow-600">${totalPending.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="grid gap-4">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : bills.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Receipt className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No bills found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {bills.map(bill => (
              <Card key={bill.id} className="border-border/60">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Receipt className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{bill.description ?? "Medical Services"}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(bill.createdAt), "MMMM d, yyyy")}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-foreground">${parseFloat(bill.amount).toFixed(2)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[bill.status] ?? ""}`}>
                      {bill.status}
                    </span>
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
