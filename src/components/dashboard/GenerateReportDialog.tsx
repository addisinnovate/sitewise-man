import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, FileText, Download, Loader2 } from "lucide-react";
import { format, subDays, subMonths } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { exportToCSV, formatCurrency, formatDate } from "@/lib/exportUtils";
import { toast } from "sonner";

interface GenerateReportDialogProps {
  trigger?: React.ReactNode;
}

const reportModules = [
  { id: "workers", label: "Workers & Attendance" },
  { id: "projects", label: "Projects & Tasks" },
  { id: "inventory", label: "Inventory & Stock" },
  { id: "finance", label: "Finance & Payroll" },
  { id: "safety", label: "Safety & Incidents" },
];

const datePresets = [
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Last 3 months", value: "3m" },
  { label: "Last 6 months", value: "6m" },
  { label: "Last year", value: "1y" },
  { label: "Custom range", value: "custom" },
];

export function GenerateReportDialog({ trigger }: GenerateReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedModules, setSelectedModules] = useState<string[]>(["workers", "projects"]);
  const [datePreset, setDatePreset] = useState("30d");
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [generating, setGenerating] = useState(false);

  const handlePresetChange = (value: string) => {
    setDatePreset(value);
    const now = new Date();
    switch (value) {
      case "7d":
        setStartDate(subDays(now, 7));
        break;
      case "30d":
        setStartDate(subDays(now, 30));
        break;
      case "3m":
        setStartDate(subMonths(now, 3));
        break;
      case "6m":
        setStartDate(subMonths(now, 6));
        break;
      case "1y":
        setStartDate(subMonths(now, 12));
        break;
    }
    setEndDate(now);
  };

  const toggleModule = (moduleId: string) => {
    setSelectedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const generateReport = async () => {
    if (selectedModules.length === 0) {
      toast.error("Please select at least one module");
      return;
    }

    setGenerating(true);
    const startStr = format(startDate, "yyyy-MM-dd");
    const endStr = format(endDate, "yyyy-MM-dd");

    try {
      const reportData: Record<string, object[]> = {};

      if (selectedModules.includes("workers")) {
        const { data: workers } = await supabase
          .from("workers")
          .select("*")
          .is("deleted_at", null)
          .gte("created_at", startStr)
          .lte("created_at", endStr);
        
        const { data: attendance } = await supabase
          .from("attendance")
          .select("*, workers(name)")
          .is("deleted_at", null)
          .gte("date", startStr)
          .lte("date", endStr);

        reportData.workers = workers || [];
        reportData.attendance = (attendance || []).map((a) => ({
          ...a,
          worker_name: a.workers?.name,
        }));
      }

      if (selectedModules.includes("projects")) {
        const { data: projects } = await supabase
          .from("projects")
          .select("*")
          .is("deleted_at", null)
          .gte("created_at", startStr)
          .lte("created_at", endStr);

        const { data: tasks } = await supabase
          .from("tasks")
          .select("*, projects(name)")
          .is("deleted_at", null)
          .gte("created_at", startStr)
          .lte("created_at", endStr);

        reportData.projects = projects || [];
        reportData.tasks = (tasks || []).map((t) => ({
          ...t,
          project_name: t.projects?.name,
        }));
      }

      if (selectedModules.includes("inventory")) {
        const { data: inventory } = await supabase
          .from("inventory_items")
          .select("*")
          .is("deleted_at", null);

        const { data: transactions } = await supabase
          .from("stock_transactions")
          .select("*, inventory_items(name)")
          .gte("created_at", startStr)
          .lte("created_at", endStr);

        reportData.inventory = inventory || [];
        reportData.stock_transactions = (transactions || []).map((t) => ({
          ...t,
          item_name: t.inventory_items?.name,
        }));
      }

      if (selectedModules.includes("finance")) {
        const { data: transactions } = await supabase
          .from("transactions")
          .select("*")
          .gte("date", startStr)
          .lte("date", endStr);

        const { data: payroll } = await supabase
          .from("payroll_records")
          .select("*, workers(name)")
          .gte("period_start", startStr)
          .lte("period_end", endStr);

        const { data: invoices } = await supabase
          .from("invoices")
          .select("*")
          .is("deleted_at", null)
          .gte("created_at", startStr)
          .lte("created_at", endStr);

        reportData.transactions = transactions || [];
        reportData.payroll = (payroll || []).map((p) => ({
          ...p,
          worker_name: p.workers?.name,
        }));
        reportData.invoices = invoices || [];
      }

      if (selectedModules.includes("safety")) {
        const { data: incidents } = await supabase
          .from("incidents")
          .select("*, projects(name)")
          .is("deleted_at", null)
          .gte("incident_date", startStr)
          .lte("incident_date", endStr);

        const { data: inspections } = await supabase
          .from("safety_inspections")
          .select("*, projects(name)")
          .gte("inspection_date", startStr)
          .lte("inspection_date", endStr);

        reportData.incidents = (incidents || []).map((i) => ({
          ...i,
          project_name: i.projects?.name,
        }));
        reportData.inspections = (inspections || []).map((i) => ({
          ...i,
          project_name: i.projects?.name,
        }));
      }

      // Export each module's data
      for (const [key, data] of Object.entries(reportData)) {
        if (data.length > 0) {
          exportToCSV(data, `${key}_report_${startStr}_to_${endStr}`);
        }
      }

      toast.success("Reports generated and downloaded successfully");
      setOpen(false);
    } catch (error) {
      console.error("Error generating report:", error);
      toast.error("Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="accent">
            <FileText className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Generate Custom Report</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          {/* Module Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Select Modules</Label>
            <div className="grid grid-cols-2 gap-3">
              {reportModules.map((module) => (
                <div
                  key={module.id}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                    selectedModules.includes(module.id)
                      ? "border-accent bg-accent/10"
                      : "border-border hover:border-accent/50"
                  )}
                  onClick={() => toggleModule(module.id)}
                >
                  <Checkbox
                    checked={selectedModules.includes(module.id)}
                    onCheckedChange={() => toggleModule(module.id)}
                  />
                  <span className="text-sm font-medium">{module.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Date Range</Label>
            <Select value={datePreset} onValueChange={handlePresetChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select date range" />
              </SelectTrigger>
              <SelectContent>
                {datePresets.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {datePreset === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Start Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(startDate, "MMM dd, yyyy")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={(date) => date && setStartDate(date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">End Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(endDate, "MMM dd, yyyy")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={(date) => date && setEndDate(date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Report period: {format(startDate, "MMM dd, yyyy")} - {format(endDate, "MMM dd, yyyy")}
            </p>
          </div>

          {/* Generate Button */}
          <Button
            onClick={generateReport}
            disabled={generating || selectedModules.length === 0}
            className="w-full"
          >
            {generating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Generate & Download Reports
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
