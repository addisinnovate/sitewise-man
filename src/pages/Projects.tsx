import { useState, useEffect } from "react";
import { Search, Filter, Grid, List, MapPin, Calendar, DollarSign, Edit, Trash2, MoreHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { AddProjectDialog } from "@/components/forms/AddProjectDialog";
import { EditProjectDialog } from "@/components/forms/EditProjectDialog";
import { AddSiteDialog } from "@/components/forms/AddSiteDialog";
import { AddTaskDialog } from "@/components/forms/AddTaskDialog";
import { DeleteConfirmDialog } from "@/components/shared/DeleteConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { exportToCSV, formatCurrency } from "@/lib/exportUtils";
import { createAuditLog } from "@/lib/auditLog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Project {
  id: string;
  name: string;
  location: string | null;
  client: string;
  description: string | null;
  status: string;
  progress: number;
  start_date: string;
  end_date: string | null;
  budget: number | null;
  deleted_at: string | null;
}

interface Site {
  id: string;
  project_id: string;
  name: string;
  address: string | null;
  status: string;
  projects?: { name: string };
}

interface Task {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  projects?: { name: string };
  workers?: { name: string } | null;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success border-success/20" },
  "on-hold": { label: "On Hold", className: "bg-warning/10 text-warning border-warning/20" },
  completed: { label: "Completed", className: "bg-primary/10 text-primary border-primary/20" },
  planning: { label: "Planning", className: "bg-accent/10 text-accent border-accent/20" },
};

const taskStatusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground border-border" },
  in_progress: { label: "In Progress", className: "bg-primary/10 text-primary border-primary/20" },
  completed: { label: "Completed", className: "bg-success/10 text-success border-success/20" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

const priorityConfig: Record<string, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-muted text-muted-foreground border-border" },
  medium: { label: "Medium", className: "bg-accent/10 text-accent border-accent/20" },
  high: { label: "High", className: "bg-warning/10 text-warning border-warning/20" },
  urgent: { label: "Urgent", className: "bg-destructive/10 text-destructive border-destructive/20" },
};

export default function Projects() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [projects, setProjects] = useState<Project[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    const [projectsRes, sitesRes, tasksRes] = await Promise.all([
      supabase.from("projects").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("sites").select("*, projects(name)").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("tasks").select("*, projects(name), workers(name)").is("deleted_at", null).order("created_at", { ascending: false }),
    ]);

    if (projectsRes.data) setProjects(projectsRes.data);
    if (sitesRes.data) setSites(sitesRes.data as Site[]);
    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteProject = async () => {
    if (!deleteProject) return;

    // Check if project can be deleted (only draft/planning projects)
    if (deleteProject.status !== "planning") {
      toast({ title: "Cannot Delete", description: "Only planning projects can be deleted.", variant: "destructive" });
      setDeleteProject(null);
      return;
    }

    setIsDeleting(true);
    const { error } = await supabase
      .from("projects")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", deleteProject.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      await createAuditLog("projects", deleteProject.id, "delete", JSON.parse(JSON.stringify(deleteProject)), null);
      toast({ title: "Project Deleted", description: `${deleteProject.name} has been removed.` });
      fetchData();
    }

    setIsDeleting(false);
    setDeleteProject(null);
  };

  const handleExport = () => {
    exportToCSV(projects, "projects", [
      { key: "name", header: "Name" },
      { key: "client", header: "Client" },
      { key: "location", header: "Location" },
      { key: "status", header: "Status" },
      { key: "progress", header: "Progress" },
      { key: "budget", header: "Budget" },
      { key: "start_date", header: "Start Date" },
      { key: "end_date", header: "End Date" },
    ]);
    toast({ title: "Export Complete", description: "Projects data exported to CSV." });
  };

  const filteredProjects = projects.filter(
    (project) =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.location?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      project.client.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const activeCount = projects.filter((p) => p.status === "active").length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage projects, sites, and tasks</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <AddSiteDialog onSiteAdded={fetchData} />
          <AddTaskDialog onTaskAdded={fetchData} />
          <AddProjectDialog onProjectAdded={fetchData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Total Projects</p>
          <p className="font-display text-2xl font-bold mt-1">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Active</p>
          <p className="font-display text-2xl font-bold mt-1 text-success">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Total Budget</p>
          <p className="font-display text-2xl font-bold mt-1">{formatCurrency(totalBudget)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Completed</p>
          <p className="font-display text-2xl font-bold mt-1">
            {projects.filter((p) => p.status === "completed").length}
          </p>
        </div>
      </div>

      <Tabs defaultValue="projects" className="space-y-4">
        <TabsList>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="sites">Sites</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <div className="flex border border-border rounded-lg overflow-hidden">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("grid")}
                className="rounded-none"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setViewMode("list")}
                className="rounded-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Projects Grid */}
          {isLoading ? (
            <div className={cn("grid gap-4", viewMode === "grid" ? "md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <p className="text-muted-foreground">No projects found.</p>
            </div>
          ) : (
            <div className={cn("grid gap-4", viewMode === "grid" ? "md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
              {filteredProjects.map((project) => {
                const statusInfo = statusConfig[project.status] || statusConfig.planning;

                return (
                  <div
                    key={project.id}
                    className="group rounded-xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-elevated hover:border-accent/30"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="font-display text-lg font-bold group-hover:text-accent transition-colors">
                          {project.name}
                        </h3>
                        {project.location && (
                          <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5" />
                            {project.location}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                          {statusInfo.label}
                        </Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditProject(project)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteProject(project)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground mb-4">Client: {project.client}</p>

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-semibold">{project.progress}%</span>
                        </div>
                        <Progress value={project.progress} className="h-2" />
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{new Date(project.start_date).toLocaleDateString()}</span>
                        </div>
                        {project.budget && (
                          <div className="flex items-center gap-2 text-sm">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span>{formatCurrency(project.budget)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="sites" className="space-y-4">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Site Name</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Project</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Address</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                        No sites found.
                      </td>
                    </tr>
                  ) : (
                    sites.map((site) => (
                      <tr key={site.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-5 py-4 font-medium">{site.name}</td>
                        <td className="px-5 py-4">{site.projects?.name || "—"}</td>
                        <td className="px-5 py-4 text-muted-foreground">{site.address || "—"}</td>
                        <td className="px-5 py-4">
                          <Badge variant="outline" className={cn("font-medium", statusConfig[site.status]?.className)}>
                            {statusConfig[site.status]?.label || site.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Task</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Project</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Assigned To</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Priority</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                        No tasks found.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => (
                      <tr key={task.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-5 py-4">
                          <p className="font-medium">{task.name}</p>
                          {task.description && (
                            <p className="text-sm text-muted-foreground truncate max-w-[200px]">{task.description}</p>
                          )}
                        </td>
                        <td className="px-5 py-4">{task.projects?.name || "—"}</td>
                        <td className="px-5 py-4">{task.workers?.name || "Unassigned"}</td>
                        <td className="px-5 py-4">
                          <Badge variant="outline" className={cn("font-medium", priorityConfig[task.priority]?.className)}>
                            {priorityConfig[task.priority]?.label || task.priority}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant="outline" className={cn("font-medium", taskStatusConfig[task.status]?.className)}>
                            {taskStatusConfig[task.status]?.label || task.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {task.due_date ? new Date(task.due_date).toLocaleDateString() : "—"}
                        </td>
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
      <EditProjectDialog
        project={editProject}
        open={!!editProject}
        onOpenChange={(open) => !open && setEditProject(null)}
        onProjectUpdated={fetchData}
      />

      {/* Delete Dialog */}
      <DeleteConfirmDialog
        open={!!deleteProject}
        onOpenChange={(open) => !open && setDeleteProject(null)}
        title="Delete Project"
        description={`Are you sure you want to delete ${deleteProject?.name}? Only planning projects can be deleted.`}
        onConfirm={handleDeleteProject}
        isDeleting={isDeleting}
      />
    </div>
  );
}
