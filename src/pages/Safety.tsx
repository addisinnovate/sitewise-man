import { useState, useEffect } from "react";
import { Shield, AlertTriangle, CheckCircle, FileText, Calendar, Users, Download, Edit, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AddIncidentDialog } from "@/components/forms/AddIncidentDialog";
import { AddInspectionDialog } from "@/components/forms/AddInspectionDialog";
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

interface Incident {
  id: string;
  incident_date: string;
  description: string;
  severity: string;
  status: string;
  resolution: string | null;
  projects?: { name: string } | null;
  sites?: { name: string } | null;
  workers?: { name: string } | null;
  deleted_at: string | null;
}

interface Inspection {
  id: string;
  inspection_date: string;
  inspector_name: string;
  result: string | null;
  findings: string | null;
  recommendations: string | null;
  next_inspection_date: string | null;
  projects?: { name: string } | null;
  sites?: { name: string } | null;
}

const severityConfig: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-success/10 text-success border-success/20" },
  medium: { label: "Medium", className: "bg-warning/10 text-warning border-warning/20" },
  high: { label: "High", className: "bg-destructive/10 text-destructive border-destructive/20" },
  critical: { label: "Critical", className: "bg-destructive text-destructive-foreground border-destructive" },
};

const statusConfig: Record<string, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-destructive/10 text-destructive border-destructive/20" },
  investigating: { label: "Investigating", className: "bg-warning/10 text-warning border-warning/20" },
  resolved: { label: "Resolved", className: "bg-success/10 text-success border-success/20" },
  closed: { label: "Closed", className: "bg-muted text-muted-foreground border-border" },
};

const inspectionResultConfig: Record<string, { label: string; className: string }> = {
  pass: { label: "Pass", className: "bg-success/10 text-success border-success/20" },
  fail: { label: "Fail", className: "bg-destructive/10 text-destructive border-destructive/20" },
  needs_attention: { label: "Needs Attention", className: "bg-warning/10 text-warning border-warning/20" },
};

export default function Safety() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteIncident, setDeleteIncident] = useState<Incident | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    const [incidentsRes, inspectionsRes] = await Promise.all([
      supabase.from("incidents").select("*, projects(name), sites(name), workers(name)").is("deleted_at", null).order("incident_date", { ascending: false }),
      supabase.from("safety_inspections").select("*, projects(name), sites(name)").order("inspection_date", { ascending: false }),
    ]);

    if (incidentsRes.data) setIncidents(incidentsRes.data as Incident[]);
    if (inspectionsRes.data) setInspections(inspectionsRes.data as Inspection[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteIncident = async () => {
    if (!deleteIncident) return;

    // Only draft/open incidents can be deleted
    if (deleteIncident.status === "resolved" || deleteIncident.status === "closed") {
      toast({ title: "Cannot Delete", description: "Resolved or closed incidents cannot be deleted.", variant: "destructive" });
      setDeleteIncident(null);
      return;
    }

    setIsDeleting(true);
    const { error } = await supabase
      .from("incidents")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", deleteIncident.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      await createAuditLog("incidents", deleteIncident.id, "delete", JSON.parse(JSON.stringify(deleteIncident)), null);
      toast({ title: "Incident Deleted", description: "Incident has been removed." });
      fetchData();
    }

    setIsDeleting(false);
    setDeleteIncident(null);
  };

  const handleExportIncidents = () => {
    exportToCSV(incidents, "incidents", [
      { key: "incident_date", header: "Date" },
      { key: "description", header: "Description" },
      { key: "severity", header: "Severity" },
      { key: "status", header: "Status" },
    ]);
    toast({ title: "Export Complete", description: "Incidents exported to CSV." });
  };

  const handleExportInspections = () => {
    exportToCSV(inspections, "inspections", [
      { key: "inspection_date", header: "Date" },
      { key: "inspector_name", header: "Inspector" },
      { key: "result", header: "Result" },
      { key: "findings", header: "Findings" },
    ]);
    toast({ title: "Export Complete", description: "Inspections exported to CSV." });
  };

  const openIncidents = incidents.filter((i) => i.status === "open" || i.status === "investigating").length;
  const completedInspections = inspections.filter((i) => i.result).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Safety</h1>
          <p className="text-muted-foreground mt-1">Monitor incidents and safety inspections</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <AddInspectionDialog onInspectionAdded={fetchData} />
          <AddIncidentDialog onIncidentAdded={fetchData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-success/10 p-2.5">
              <Shield className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Incidents</p>
              <p className="font-display text-2xl font-bold">{incidents.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-warning/10 p-2.5">
              <AlertTriangle className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Open Incidents</p>
              <p className="font-display text-2xl font-bold text-warning">{openIncidents}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2.5">
              <CheckCircle className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Inspections Done</p>
              <p className="font-display text-2xl font-bold">{completedInspections}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-accent/10 p-2.5">
              <FileText className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Inspections</p>
              <p className="font-display text-2xl font-bold">{inspections.length}</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="incidents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
          <TabsTrigger value="inspections">Inspections</TabsTrigger>
        </TabsList>

        <TabsContent value="incidents" className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleExportIncidents}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Description</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Project/Site</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Severity</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-5 py-4 text-right text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="px-5 py-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-48" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-32" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-8 ml-auto" /></td>
                      </tr>
                    ))
                  ) : incidents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                        No incidents found.
                      </td>
                    </tr>
                  ) : (
                    incidents.map((incident) => {
                      const severityInfo = severityConfig[incident.severity] || severityConfig.medium;
                      const statusInfo = statusConfig[incident.status] || statusConfig.open;
                      return (
                        <tr key={incident.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4">{new Date(incident.incident_date).toLocaleDateString()}</td>
                          <td className="px-5 py-4">
                            <p className="font-medium max-w-[300px] truncate">{incident.description}</p>
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {incident.projects?.name || incident.sites?.name || "—"}
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", severityInfo.className)}>
                              {severityInfo.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                              {statusInfo.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => setDeleteIncident(incident)}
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

        <TabsContent value="inspections" className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleExportInspections}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Date</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Inspector</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Project/Site</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Result</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Next Inspection</th>
                  </tr>
                </thead>
                <tbody>
                  {inspections.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        No inspections found.
                      </td>
                    </tr>
                  ) : (
                    inspections.map((inspection) => {
                      const resultInfo = inspection.result ? inspectionResultConfig[inspection.result] : null;
                      return (
                        <tr key={inspection.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4">{new Date(inspection.inspection_date).toLocaleDateString()}</td>
                          <td className="px-5 py-4 font-medium">{inspection.inspector_name}</td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {inspection.projects?.name || inspection.sites?.name || "—"}
                          </td>
                          <td className="px-5 py-4">
                            {resultInfo ? (
                              <Badge variant="outline" className={cn("font-medium", resultInfo.className)}>
                                {resultInfo.label}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="font-medium bg-muted text-muted-foreground border-border">
                                Scheduled
                              </Badge>
                            )}
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {inspection.next_inspection_date
                              ? new Date(inspection.next_inspection_date).toLocaleDateString()
                              : "—"}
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

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={!!deleteIncident}
        onOpenChange={(open) => !open && setDeleteIncident(null)}
        title="Delete Incident"
        description="Are you sure you want to delete this incident? Only open incidents can be deleted."
        onConfirm={handleDeleteIncident}
        isDeleting={isDeleting}
      />
    </div>
  );
}
