import { BarChart3, Download, Calendar, FileText, TrendingUp, Users, DollarSign, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const reportTypes = [
  {
    title: "Project Progress Report",
    description: "Detailed progress tracking across all active projects",
    icon: TrendingUp,
    lastGenerated: "Dec 3, 2024",
    frequency: "Weekly",
  },
  {
    title: "Worker Performance Report",
    description: "Attendance, productivity, and performance metrics",
    icon: Users,
    lastGenerated: "Dec 1, 2024",
    frequency: "Monthly",
  },
  {
    title: "Financial Summary",
    description: "Income, expenses, and cash flow analysis",
    icon: DollarSign,
    lastGenerated: "Dec 2, 2024",
    frequency: "Weekly",
  },
  {
    title: "Inventory Report",
    description: "Stock levels, usage rates, and reorder alerts",
    icon: Package,
    lastGenerated: "Nov 30, 2024",
    frequency: "Weekly",
  },
];

export default function Reports() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground mt-1">Generate and download analytics reports</p>
        </div>
        <div className="flex gap-3">
          <Select defaultValue="week">
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Time period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="accent">
            <BarChart3 className="h-4 w-4 mr-2" />
            Custom Report
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="text-sm text-muted-foreground">Reports Generated</p>
          <p className="font-display text-3xl font-bold mt-2">47</p>
          <p className="text-xs text-muted-foreground mt-1">This month</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="text-sm text-muted-foreground">Scheduled Reports</p>
          <p className="font-display text-3xl font-bold mt-2">12</p>
          <p className="text-xs text-muted-foreground mt-1">Auto-generated</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="text-sm text-muted-foreground">Downloads</p>
          <p className="font-display text-3xl font-bold mt-2">156</p>
          <p className="text-xs text-muted-foreground mt-1">This month</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="text-sm text-muted-foreground">Shared Reports</p>
          <p className="font-display text-3xl font-bold mt-2">23</p>
          <p className="text-xs text-muted-foreground mt-1">With stakeholders</p>
        </div>
      </div>

      {/* Report Types */}
      <div>
        <h2 className="font-display text-xl font-bold mb-4">Available Reports</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {reportTypes.map((report) => (
            <Card key={report.title} className="shadow-card hover:shadow-elevated transition-shadow">
              <CardHeader className="flex flex-row items-start gap-4">
                <div className="rounded-lg bg-accent/10 p-3">
                  <report.icon className="h-6 w-6 text-accent" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                  <CardDescription className="mt-1">{report.description}</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Last: {report.lastGenerated}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <FileText className="h-4 w-4" />
                      {report.frequency}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-1" />
                      PDF
                    </Button>
                    <Button variant="outline" size="sm">
                      <Download className="h-4 w-4 mr-1" />
                      Excel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Reports */}
      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-display text-lg font-bold">Recently Generated</h3>
          <p className="text-sm text-muted-foreground mt-1">Your latest reports</p>
        </div>
        <div className="divide-y divide-border">
          {[
            { name: "Weekly Project Progress - W49", date: "Dec 3, 2024", type: "PDF", size: "2.4 MB" },
            { name: "November Financial Summary", date: "Dec 1, 2024", type: "Excel", size: "1.8 MB" },
            { name: "Q4 Worker Performance Analysis", date: "Nov 30, 2024", type: "PDF", size: "3.2 MB" },
            { name: "Inventory Status - Week 48", date: "Nov 27, 2024", type: "PDF", size: "1.1 MB" },
            { name: "Safety Compliance Report", date: "Nov 25, 2024", type: "PDF", size: "0.8 MB" },
          ].map((report, index) => (
            <div key={index} className="flex items-center justify-between p-5 hover:bg-muted/20 transition-colors">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-primary/10 p-2.5">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{report.name}</p>
                  <p className="text-sm text-muted-foreground">{report.date} • {report.type} • {report.size}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
