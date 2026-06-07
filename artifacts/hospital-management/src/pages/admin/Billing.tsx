import { useState } from "react";
import Layout from "@/components/Layout";
import { useListBills, useCreateBill, useUpdateBill, useListPatients, useGetRevenueReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Receipt, Plus, Search, CheckCircle, DollarSign, TrendingUp, Clock } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
};

export default function AdminBilling() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ patientId: "", amount: "", description: "" });

  const { data: billsData, isLoading } = useListBills({ limit: 100 });
  const { data: patientsData } = useListPatients({ limit: 200 });
  const { data: revenue } = useGetRevenueReport({ period: "month" });
  const createMut = useCreateBill();
  const updateMut = useUpdateBill();

  const bills = (billsData?.data ?? []).filter(b => {
    const matchStatus = filter === "ALL" || b.status === filter;
    const s = search.toLowerCase();
    const matchSearch = !s ||
      b.patient?.user?.firstName?.toLowerCase().includes(s) ||
      b.patient?.user?.lastName?.toLowerCase().includes(s) ||
      b.description?.toLowerCase().includes(s);
    return matchStatus && matchSearch;
  });

  const totalRevenue = (billsData?.data ?? []).filter(b => b.status === "PAID").reduce((s, b) => s + parseFloat(b.amount), 0);
  const totalPending = (billsData?.data ?? []).filter(b => b.status === "PENDING").reduce((s, b) => s + parseFloat(b.amount), 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMut.mutateAsync({
      data: {
        patientId: parseInt(form.patientId),
        amount: parseFloat(form.amount),
        description: form.description || null,
      }
    });
    qc.invalidateQueries({ queryKey: ["/api/billing"] });
    setShowAdd(false);
    setForm({ patientId: "", amount: "", description: "" });
  };

  const markPaid = async (id: number) => {
    await updateMut.mutateAsync({ id, data: { status: "PAID" } });
    qc.invalidateQueries({ queryKey: ["/api/billing"] });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Billing & Revenue</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage patient billing and track revenue</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Create Bill
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Revenue", value: `$${totalRevenue.toFixed(0)}`, icon: DollarSign, color: "text-green-500 bg-green-50" },
            { label: "Pending", value: `$${totalPending.toFixed(0)}`, icon: Clock, color: "text-yellow-500 bg-yellow-50" },
            { label: "Total Bills", value: billsData?.total ?? 0, icon: Receipt, color: "text-blue-500 bg-blue-50" },
          ].map(stat => (
            <Card key={stat.label} className="border-border/60">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center flex-shrink-0`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Revenue Chart */}
        {revenue && revenue.data.some(d => d.revenue > 0) && (
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <CardTitle className="text-base">Monthly Revenue</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={revenue.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12 }}
                    formatter={(val: number) => [`$${val.toFixed(0)}`, "Revenue"]} />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Bills Table */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search bills..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 w-48" />
          </div>
          <div className="flex gap-1 bg-muted/50 p-1 rounded-lg">
            {["ALL", "PENDING", "PAID", "OVERDUE"].map(tab => (
              <button key={tab} onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                {tab}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : bills.length === 0 ? (
          <Card className="border-border/60">
            <CardContent className="py-16 text-center">
              <Receipt className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">No bills found</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/60">
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {bills.map(bill => (
                  <div key={bill.id} className="flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {bill.patient?.user?.firstName && bill.patient?.user?.lastName
                          ? `${bill.patient.user.firstName} ${bill.patient.user.lastName}`
                          : bill.patient?.user?.username ?? "Unknown Patient"}
                      </p>
                      {bill.description && <p className="text-xs text-muted-foreground">{bill.description}</p>}
                      <p className="text-xs text-muted-foreground">{format(new Date(bill.createdAt), "MMM d, yyyy")}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <p className="font-bold text-foreground">${parseFloat(bill.amount).toFixed(2)}</p>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[bill.status] ?? ""}`}>
                        {bill.status}
                      </span>
                      {bill.status === "PENDING" && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 gap-1"
                          onClick={() => markPaid(bill.id)}>
                          <CheckCircle className="w-3 h-3" /> Mark Paid
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Bill</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Patient <span className="text-destructive">*</span></Label>
              <select
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} required
              >
                <option value="">Select patient...</option>
                {(patientsData?.data ?? []).map(p => (
                  <option key={p.id} value={p.id}>
                    {p.user?.firstName && p.user?.lastName ? `${p.user.firstName} ${p.user.lastName}` : p.user?.username}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount ($) <span className="text-destructive">*</span></Label>
              <Input type="number" placeholder="150.00" step="0.01" min="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input placeholder="Consultation fee, Lab tests, etc." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" className="flex-1" disabled={createMut.isPending}>
                {createMut.isPending ? "Creating..." : "Create Bill"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
