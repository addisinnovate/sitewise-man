import { useState, useEffect } from "react";
import { Search, Filter, Download, MoreHorizontal, Edit, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { AddWorkerDialog } from "@/components/forms/AddWorkerDialog";
import { EditWorkerDialog } from "@/components/forms/EditWorkerDialog";
import { AddAttendanceDialog } from "@/components/forms/AddAttendanceDialog";
import { AddTimesheetDialog } from "@/components/forms/AddTimesheetDialog";
import { DeleteConfirmDialog } from "@/components/shared/DeleteConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { exportToCSV } from "@/lib/exportUtils";
import { createAuditLog } from "@/lib/auditLog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Worker {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  email: string | null;
  status: string;
  hourly_rate: number | null;
  address: string | null;
  emergency_contact: string | null;
  created_at: string;
  deleted_at: string | null;
}

interface Attendance {
  id: string;
  worker_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  notes: string | null;
  workers?: { name: string };
}

interface Timesheet {
  id: string;
  worker_id: string;
  project_id: string | null;
  date: string;
  hours_worked: number;
  overtime_hours: number;
  notes: string | null;
  workers?: { name: string };
  projects?: { name: string } | null;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success border-success/20" },
  idle: { label: "Idle", className: "bg-warning/10 text-warning border-warning/20" },
  "on-leave": { label: "On Leave", className: "bg-muted text-muted-foreground border-border" },
};

const attendanceStatusConfig: Record<string, { label: string; className: string }> = {
  present: { label: "Present", className: "bg-success/10 text-success border-success/20" },
  absent: { label: "Absent", className: "bg-destructive/10 text-destructive border-destructive/20" },
  late: { label: "Late", className: "bg-warning/10 text-warning border-warning/20" },
  half_day: { label: "Half Day", className: "bg-accent/10 text-accent border-accent/20" },
  on_leave: { label: "On Leave", className: "bg-muted text-muted-foreground border-border" },
};

export default function Workers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [deleteWorker, setDeleteWorker] = useState<Worker | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    const [workersRes, attendanceRes, timesheetsRes] = await Promise.all([
      supabase.from("workers").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("attendance").select("*, workers(name)").order("date", { ascending: false }).limit(50),
      supabase.from("timesheets").select("*, workers(name), projects(name)").order("date", { ascending: false }).limit(50),
    ]);

    if (workersRes.data) setWorkers(workersRes.data);
    if (attendanceRes.data) setAttendance(attendanceRes.data as Attendance[]);
    if (timesheetsRes.data) setTimesheets(timesheetsRes.data as Timesheet[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteWorker = async () => {
    if (!deleteWorker) return;
    setIsDeleting(true);

    // Soft delete
    const { error } = await supabase
      .from("workers")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", deleteWorker.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      await createAuditLog("workers", deleteWorker.id, "delete", JSON.parse(JSON.stringify(deleteWorker)), null);
      toast({ title: "Worker Deleted", description: `${deleteWorker.name} has been removed.` });
      fetchData();
    }

    setIsDeleting(false);
    setDeleteWorker(null);
  };

  const handleExport = () => {
    exportToCSV(workers, "workers", [
      { key: "name", header: "Name" },
      { key: "role", header: "Role" },
      { key: "phone", header: "Phone" },
      { key: "email", header: "Email" },
      { key: "status", header: "Status" },
      { key: "hourly_rate", header: "Hourly Rate" },
    ]);
    toast({ title: "Export Complete", description: "Workers data exported to CSV." });
  };

  const filteredWorkers = workers.filter(
    (worker) =>
      worker.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      worker.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeCount = workers.filter((w) => w.status === "active").length;
  const onLeaveCount = workers.filter((w) => w.status === "on-leave").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Workers</h1>
          <p className="text-muted-foreground mt-1">Manage your workforce, attendance, and timesheets</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <AddAttendanceDialog onAttendanceAdded={fetchData} />
          <AddTimesheetDialog onTimesheetAdded={fetchData} />
          <AddWorkerDialog onWorkerAdded={fetchData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Total Workers</p>
          <p className="font-display text-2xl font-bold mt-1">{workers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Active Today</p>
          <p className="font-display text-2xl font-bold mt-1 text-success">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">On Leave</p>
          <p className="font-display text-2xl font-bold mt-1 text-warning">{onLeaveCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Idle</p>
          <p className="font-display text-2xl font-bold mt-1">{workers.filter((w) => w.status === "idle").length}</p>
        </div>
      </div>

      <Tabs defaultValue="workers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="workers">Workers</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
        </TabsList>

        <TabsContent value="workers" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search workers by name or role..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Worker</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Role</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Hourly Rate</th>
                    <th className="px-5 py-4 text-right text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="px-5 py-4"><Skeleton className="h-10 w-48" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-8 w-8 ml-auto" /></td>
                      </tr>
                    ))
                  ) : filteredWorkers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        No workers found. Add your first worker to get started.
                      </td>
                    </tr>
                  ) : (
                    filteredWorkers.map((worker) => {
                      const statusInfo = statusConfig[worker.status] || statusConfig.active;
                      return (
                        <tr
                          key={worker.id}
                          className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                  {worker.name.split(" ").map((n) => n[0]).join("")}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{worker.name}</p>
                                <p className="text-sm text-muted-foreground">{worker.phone || "No phone"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium">{worker.role}</p>
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {worker.hourly_rate ? `$${worker.hourly_rate}/hr` : "—"}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setEditWorker(worker)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDeleteWorker(worker)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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

        <TabsContent value="attendance" className="space-y-4">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Worker</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Check In</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Check Out</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        No attendance records found.
                      </td>
                    </tr>
                  ) : (
                    attendance.map((record) => {
                      const statusInfo = attendanceStatusConfig[record.status] || attendanceStatusConfig.present;
                      return (
                        <tr key={record.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4 font-medium">{record.workers?.name || "Unknown"}</td>
                          <td className="px-5 py-4">{new Date(record.date).toLocaleDateString()}</td>
                          <td className="px-5 py-4">{record.check_in || "—"}</td>
                          <td className="px-5 py-4">{record.check_out || "—"}</td>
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

        <TabsContent value="timesheets" className="space-y-4">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Worker</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Project</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Hours</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Overtime</th>
                  </tr>
                </thead>
                <tbody>
                  {timesheets.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        No timesheet records found.
                      </td>
                    </tr>
                  ) : (
                    timesheets.map((record) => (
                      <tr key={record.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-5 py-4 font-medium">{record.workers?.name || "Unknown"}</td>
                        <td className="px-5 py-4">{record.projects?.name || "—"}</td>
                        <td className="px-5 py-4">{new Date(record.date).toLocaleDateString()}</td>
                        <td className="px-5 py-4">{record.hours_worked}h</td>
                        <td className="px-5 py-4">{record.overtime_hours}h</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <EditWorkerDialog
        worker={editWorker}
        open={!!editWorker}
        onOpenChange={(open) => !open && setEditWorker(null)}
        onWorkerUpdated={fetchData}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={!!deleteWorker}
        onOpenChange={(open) => !open && setDeleteWorker(null)}
        title="Delete Worker"
        description={`Are you sure you want to delete ${deleteWorker?.name}? This action cannot be undone.`}
        onConfirm={handleDeleteWorker}
        isDeleting={isDeleting}
      />
    </div>
  );
}
