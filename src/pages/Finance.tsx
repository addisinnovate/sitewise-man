import { useState, useEffect } from "react";
import { DollarSign, TrendingUp, TrendingDown, CreditCard, FileText, ArrowUpRight, ArrowDownRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AddTransactionDialog } from "@/components/forms/AddTransactionDialog";
import { AddPayrollDialog } from "@/components/forms/AddPayrollDialog";
import { AddInvoiceDialog } from "@/components/forms/AddInvoiceDialog";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { exportToCSV, formatCurrency } from "@/lib/exportUtils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Transaction {
  id: string;
  description: string;
  category: string;
  amount: number;
  type: string;
  date: string;
  project_id: string | null;
}

interface PayrollRecord {
  id: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  deductions: number;
  net_amount: number;
  status: string;
  workers?: { name: string };
}

interface Invoice {
  id: string;
  invoice_number: string;
  client_name: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  due_date: string;
  status: string;
  projects?: { name: string } | null;
}

const paymentStatusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-warning/10 text-warning border-warning/20" },
  paid: { label: "Paid", className: "bg-success/10 text-success border-success/20" },
  partial: { label: "Partial", className: "bg-accent/10 text-accent border-accent/20" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground border-border" },
};

export default function Finance() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    const [transactionsRes, payrollRes, invoicesRes] = await Promise.all([
      supabase.from("transactions").select("*").order("date", { ascending: false }),
      supabase.from("payroll_records").select("*, workers(name)").order("period_start", { ascending: false }),
      supabase.from("invoices").select("*, projects(name)").is("deleted_at", null).order("created_at", { ascending: false }),
    ]);

    if (transactionsRes.data) setTransactions(transactionsRes.data);
    if (payrollRes.data) setPayroll(payrollRes.data as PayrollRecord[]);
    if (invoicesRes.data) setInvoices(invoicesRes.data as Invoice[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + Number(t.amount), 0);
  const netCashFlow = totalIncome - totalExpenses;
  const pendingPayroll = payroll.filter((p) => p.status === "pending").reduce((sum, p) => sum + Number(p.net_amount), 0);
  const pendingInvoices = invoices.filter((i) => i.status === "pending").reduce((sum, i) => sum + Number(i.total_amount), 0);

  const handleExportTransactions = () => {
    exportToCSV(transactions, "transactions", [
      { key: "date", header: "Date" },
      { key: "description", header: "Description" },
      { key: "category", header: "Category" },
      { key: "type", header: "Type" },
      { key: "amount", header: "Amount" },
    ]);
    toast({ title: "Export Complete", description: "Transactions exported to CSV." });
  };

  const handleExportPayroll = () => {
    exportToCSV(payroll, "payroll", [
      { key: "period_start", header: "Period Start" },
      { key: "period_end", header: "Period End" },
      { key: "gross_amount", header: "Gross Amount" },
      { key: "deductions", header: "Deductions" },
      { key: "net_amount", header: "Net Amount" },
      { key: "status", header: "Status" },
    ]);
    toast({ title: "Export Complete", description: "Payroll exported to CSV." });
  };

  const handleExportInvoices = () => {
    exportToCSV(invoices, "invoices", [
      { key: "invoice_number", header: "Invoice #" },
      { key: "client_name", header: "Client" },
      { key: "amount", header: "Amount" },
      { key: "tax_amount", header: "Tax" },
      { key: "total_amount", header: "Total" },
      { key: "due_date", header: "Due Date" },
      { key: "status", header: "Status" },
    ]);
    toast({ title: "Export Complete", description: "Invoices exported to CSV." });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Finance</h1>
          <p className="text-muted-foreground mt-1">Manage expenses, payroll, and invoices</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <AddPayrollDialog onPayrollAdded={fetchData} />
          <AddInvoiceDialog onInvoiceAdded={fetchData} />
          <AddTransactionDialog onTransactionAdded={fetchData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="rounded-lg bg-success/10 p-2.5">
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <span className="flex items-center gap-1 text-sm font-medium text-success">
              <ArrowUpRight className="h-4 w-4" />
              Income
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Total Income</p>
          <p className="font-display text-2xl font-bold mt-1">{formatCurrency(totalIncome)}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="rounded-lg bg-destructive/10 p-2.5">
              <TrendingDown className="h-5 w-5 text-destructive" />
            </div>
            <span className="flex items-center gap-1 text-sm font-medium text-destructive">
              <ArrowDownRight className="h-4 w-4" />
              Expenses
            </span>
          </div>
          <p className="text-sm text-muted-foreground">Total Expenses</p>
          <p className="font-display text-2xl font-bold mt-1">{formatCurrency(totalExpenses)}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="rounded-lg bg-accent/10 p-2.5">
              <DollarSign className="h-5 w-5 text-accent" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Net Cash Flow</p>
          <p className={cn(
            "font-display text-2xl font-bold mt-1",
            netCashFlow >= 0 ? "text-success" : "text-destructive"
          )}>
            {formatCurrency(netCashFlow)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="rounded-lg bg-warning/10 p-2.5">
              <CreditCard className="h-5 w-5 text-warning" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Pending Payroll</p>
          <p className="font-display text-2xl font-bold mt-1 text-warning">{formatCurrency(pendingPayroll)}</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="rounded-lg bg-primary/10 p-2.5">
              <FileText className="h-5 w-5 text-primary" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Pending Invoices</p>
          <p className="font-display text-2xl font-bold mt-1">{formatCurrency(pendingInvoices)}</p>
        </div>
      </div>

      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleExportTransactions}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-3 text-left text-sm font-semibold">Description</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Category</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Date</th>
                    <th className="px-5 py-3 text-right text-sm font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="px-5 py-4"><Skeleton className="h-6 w-48" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-28" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-24 ml-auto" /></td>
                      </tr>
                    ))
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((transaction) => (
                      <tr key={transaction.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-5 py-4 font-medium">{transaction.description}</td>
                        <td className="px-5 py-4 text-muted-foreground">{transaction.category}</td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {new Date(transaction.date).toLocaleDateString()}
                        </td>
                        <td className={cn(
                          "px-5 py-4 text-right font-semibold",
                          transaction.type === "income" ? "text-success" : "text-destructive"
                        )}>
                          {transaction.type === "income" ? "+" : "-"}{formatCurrency(Number(transaction.amount))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="payroll" className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleExportPayroll}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-3 text-left text-sm font-semibold">Worker</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Period</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Gross</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Deductions</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Net</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                        No payroll records found.
                      </td>
                    </tr>
                  ) : (
                    payroll.map((record) => {
                      const statusInfo = paymentStatusConfig[record.status] || paymentStatusConfig.pending;
                      return (
                        <tr key={record.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4 font-medium">{record.workers?.name || "Unknown"}</td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {new Date(record.period_start).toLocaleDateString()} - {new Date(record.period_end).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4">{formatCurrency(Number(record.gross_amount))}</td>
                          <td className="px-5 py-4 text-destructive">-{formatCurrency(Number(record.deductions))}</td>
                          <td className="px-5 py-4 font-semibold">{formatCurrency(Number(record.net_amount))}</td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleExportInvoices}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-3 text-left text-sm font-semibold">Invoice #</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Client</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Project</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Total</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Due Date</th>
                    <th className="px-5 py-3 text-left text-sm font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                        No invoices found.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((invoice) => {
                      const statusInfo = paymentStatusConfig[invoice.status] || paymentStatusConfig.pending;
                      const isOverdue = invoice.status === "pending" && new Date(invoice.due_date) < new Date();
                      return (
                        <tr key={invoice.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4 font-medium">{invoice.invoice_number}</td>
                          <td className="px-5 py-4">{invoice.client_name}</td>
                          <td className="px-5 py-4 text-muted-foreground">{invoice.projects?.name || "—"}</td>
                          <td className="px-5 py-4 font-semibold">{formatCurrency(Number(invoice.total_amount))}</td>
                          <td className={cn("px-5 py-4", isOverdue && "text-destructive font-medium")}>
                            {new Date(invoice.due_date).toLocaleDateString()}
                            {isOverdue && " (Overdue)"}
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
