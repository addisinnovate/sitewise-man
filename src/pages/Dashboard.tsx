import { useQuery } from "@tanstack/react-query";
import { Users, FolderKanban, Package, DollarSign, TrendingUp, AlertTriangle } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProjectCard } from "@/components/dashboard/ProjectCard";
import { WorkerTable } from "@/components/dashboard/WorkerTable";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { GenerateReportDialog } from "@/components/dashboard/GenerateReportDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/exportUtils";

export default function Dashboard() {
  // Fetch stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [workersRes, projectsRes, inventoryRes, transactionsRes, incidentsRes] = await Promise.all([
        supabase.from("workers").select("id, status", { count: "exact" }).is("deleted_at", null),
        supabase.from("projects").select("id, status", { count: "exact" }).is("deleted_at", null),
        supabase.from("inventory_items").select("id, quantity, min_stock", { count: "exact" }).is("deleted_at", null),
        supabase.from("transactions").select("amount, type").gte("date", format(new Date(), "yyyy-MM-01")),
        supabase.from("incidents").select("id, status").is("deleted_at", null).eq("status", "open"),
      ]);

      const activeWorkers = (workersRes.data || []).filter((w) => w.status === "active").length;
      const activeProjects = (projectsRes.data || []).filter((p) => p.status === "active" || p.status === "in_progress").length;
      const lowStockItems = (inventoryRes.data || []).filter((i) => i.quantity <= i.min_stock).length;
      
      const monthlyRevenue = (transactionsRes.data || [])
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);
      
      const openIncidents = incidentsRes.data?.length || 0;

      return {
        activeWorkers,
        totalWorkers: workersRes.count || 0,
        activeProjects,
        totalProjects: projectsRes.count || 0,
        inventoryItems: inventoryRes.count || 0,
        lowStockItems,
        monthlyRevenue,
        openIncidents,
      };
    },
  });

  // Fetch active projects
  const { data: projects, isLoading: projectsLoading } = useQuery({
    queryKey: ["dashboard-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .is("deleted_at", null)
        .in("status", ["active", "in_progress", "planning"])
        .order("created_at", { ascending: false })
        .limit(3);

      if (error) throw error;

      // Get worker counts per project
      const { data: tasks } = await supabase
        .from("tasks")
        .select("project_id, assigned_worker_id")
        .is("deleted_at", null)
        .not("assigned_worker_id", "is", null);

      const workerCounts = new Map<string, Set<string>>();
      (tasks || []).forEach((task) => {
        if (!workerCounts.has(task.project_id)) {
          workerCounts.set(task.project_id, new Set());
        }
        workerCounts.get(task.project_id)?.add(task.assigned_worker_id!);
      });

      // Get spent amounts from transactions
      const { data: transactions } = await supabase
        .from("transactions")
        .select("project_id, amount, type")
        .not("project_id", "is", null);

      const spentAmounts = new Map<string, number>();
      (transactions || []).forEach((t) => {
        if (t.type === "expense" && t.project_id) {
          spentAmounts.set(t.project_id, (spentAmounts.get(t.project_id) || 0) + Number(t.amount));
        }
      });

      return (data || []).map((project) => {
        const now = new Date();
        const endDate = project.end_date ? new Date(project.end_date) : null;
        const isDelayed = endDate && endDate < now && project.progress < 100;
        const isAtRisk = project.progress < 50 && endDate && (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24) < 30;

        let status: "on-track" | "at-risk" | "delayed" | "completed" = "on-track";
        if (project.progress >= 100) status = "completed";
        else if (isDelayed) status = "delayed";
        else if (isAtRisk) status = "at-risk";

        return {
          id: project.id,
          name: project.name,
          location: project.location || "No location",
          progress: project.progress,
          workers: workerCounts.get(project.id)?.size || 0,
          deadline: project.end_date ? format(new Date(project.end_date), "MMM yyyy") : "No deadline",
          status,
          budget: formatCurrency(project.budget || 0),
          spent: formatCurrency(spentAmounts.get(project.id) || 0),
        };
      });
    },
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here's what's happening today.</p>
        </div>
        <GenerateReportDialog />
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsLoading ? (
          [...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              title="Active Workers"
              value={stats?.activeWorkers || 0}
              change={`${stats?.totalWorkers || 0} total workers`}
              changeType="neutral"
              icon={Users}
              iconColor="bg-accent/10 text-accent"
            />
            <StatCard
              title="Active Projects"
              value={stats?.activeProjects || 0}
              change={`${stats?.totalProjects || 0} total projects`}
              changeType="neutral"
              icon={FolderKanban}
              iconColor="bg-primary/10 text-primary"
            />
            <StatCard
              title="Inventory Items"
              value={stats?.inventoryItems || 0}
              change={stats?.lowStockItems ? `${stats.lowStockItems} low stock alerts` : "All items stocked"}
              changeType={stats?.lowStockItems ? "negative" : "positive"}
              icon={Package}
              iconColor="bg-warning/10 text-warning"
            />
            <StatCard
              title="Monthly Revenue"
              value={formatCurrency(stats?.monthlyRevenue || 0)}
              change={stats?.openIncidents ? `${stats.openIncidents} open incidents` : "No open incidents"}
              changeType={stats?.openIncidents ? "negative" : "positive"}
              icon={DollarSign}
              iconColor="bg-success/10 text-success"
            />
          </>
        )}
      </div>

      {/* Projects Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold">Active Projects</h2>
          <Button variant="ghost" className="text-muted-foreground" asChild>
            <a href="/projects">
              View All
              <TrendingUp className="h-4 w-4 ml-1" />
            </a>
          </Button>
        </div>
        {projectsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} {...project} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <FolderKanban className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No active projects. Create your first project to get started.</p>
          </div>
        )}
      </div>

      {/* Bottom Section */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <WorkerTable />
        </div>
        <div className="lg:col-span-2">
          <ActivityFeed />
        </div>
      </div>
    </div>
  );
}
