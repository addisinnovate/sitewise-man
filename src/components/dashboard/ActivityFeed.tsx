import { useQuery } from "@tanstack/react-query";
import { Package, Users, AlertTriangle, CheckCircle, FileText, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface Activity {
  id: string;
  type: "inventory" | "worker" | "alert" | "completed" | "finance" | "project";
  message: string;
  time: string;
  created_at: string;
}

const typeConfig = {
  inventory: { icon: Package, className: "bg-primary/10 text-primary" },
  worker: { icon: Users, className: "bg-accent/10 text-accent" },
  alert: { icon: AlertTriangle, className: "bg-warning/10 text-warning" },
  completed: { icon: CheckCircle, className: "bg-success/10 text-success" },
  finance: { icon: DollarSign, className: "bg-success/10 text-success" },
  project: { icon: FileText, className: "bg-primary/10 text-primary" },
};

export function ActivityFeed() {
  const { data: activities, isLoading } = useQuery({
    queryKey: ["dashboard-activities"],
    queryFn: async () => {
      const activities: Activity[] = [];

      // Get recent audit logs
      const { data: auditLogs } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);

      if (auditLogs) {
        for (const log of auditLogs) {
          let type: Activity["type"] = "project";
          let message = `${log.action} on ${log.entity_type}`;

          if (log.entity_type === "workers") {
            type = "worker";
            message = `Worker ${log.action.toLowerCase()}`;
          } else if (log.entity_type === "inventory_items") {
            type = "inventory";
            message = `Inventory item ${log.action.toLowerCase()}`;
          } else if (log.entity_type === "incidents") {
            type = "alert";
            message = `Incident ${log.action.toLowerCase()}`;
          } else if (log.entity_type === "transactions" || log.entity_type === "invoices") {
            type = "finance";
            message = `${log.entity_type === "transactions" ? "Transaction" : "Invoice"} ${log.action.toLowerCase()}`;
          } else if (log.entity_type === "projects") {
            type = "project";
            message = `Project ${log.action.toLowerCase()}`;
          } else if (log.entity_type === "tasks") {
            type = "completed";
            message = `Task ${log.action.toLowerCase()}`;
          }

          activities.push({
            id: log.id,
            type,
            message,
            time: formatDistanceToNow(new Date(log.created_at), { addSuffix: true }),
            created_at: log.created_at,
          });
        }
      }

      // Get recent incidents
      const { data: incidents } = await supabase
        .from("incidents")
        .select("id, description, severity, created_at")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(3);

      if (incidents) {
        for (const incident of incidents) {
          activities.push({
            id: `incident-${incident.id}`,
            type: "alert",
            message: `${incident.severity?.toUpperCase() || "NEW"} incident: ${incident.description.slice(0, 50)}...`,
            time: formatDistanceToNow(new Date(incident.created_at), { addSuffix: true }),
            created_at: incident.created_at,
          });
        }
      }

      // Sort by created_at and limit
      return activities
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5);
    },
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card shadow-card">
        <div className="p-5 border-b border-border">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <div className="p-5 space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-card">
      <div className="p-5 border-b border-border">
        <h3 className="font-display text-lg font-bold">Recent Activity</h3>
        <p className="text-sm text-muted-foreground mt-1">Latest updates from all sites</p>
      </div>
      <div className="divide-y divide-border">
        {activities && activities.length > 0 ? (
          activities.map((activity) => {
            const config = typeConfig[activity.type];
            const Icon = config.icon;
            return (
              <div key={activity.id} className="flex gap-4 p-5 hover:bg-muted/20 transition-colors">
                <div className={cn("rounded-lg p-2.5 h-fit", config.className)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{activity.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-muted-foreground">
            No recent activity
          </div>
        )}
      </div>
    </div>
  );
}
