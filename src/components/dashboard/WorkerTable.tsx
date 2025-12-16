import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface WorkerWithHours {
  id: string;
  name: string;
  role: string;
  status: string;
  hoursToday: number;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success border-success/20" },
  inactive: { label: "Inactive", className: "bg-warning/10 text-warning border-warning/20" },
  on_leave: { label: "On Leave", className: "bg-muted text-muted-foreground border-border" },
};

export function WorkerTable() {
  const { data: workers, isLoading } = useQuery({
    queryKey: ["dashboard-workers"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      
      const { data: workersData, error: workersError } = await supabase
        .from("workers")
        .select("id, name, role, status")
        .is("deleted_at", null)
        .eq("status", "active")
        .limit(5);

      if (workersError) throw workersError;

      // Get today's timesheets for hours
      const { data: timesheets } = await supabase
        .from("timesheets")
        .select("worker_id, hours_worked")
        .eq("date", today);

      const timesheetMap = new Map(
        (timesheets || []).map((t) => [t.worker_id, t.hours_worked])
      );

      return (workersData || []).map((worker) => ({
        ...worker,
        hoursToday: timesheetMap.get(worker.id) || 0,
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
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
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
      <div className="p-5 border-b border-border">
        <h3 className="font-display text-lg font-bold">Worker Status</h3>
        <p className="text-sm text-muted-foreground mt-1">Today's workforce overview</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-5 py-3 text-left text-sm font-semibold">Worker</th>
              <th className="px-5 py-3 text-left text-sm font-semibold">Role</th>
              <th className="px-5 py-3 text-left text-sm font-semibold">Status</th>
              <th className="px-5 py-3 text-right text-sm font-semibold">Hours Today</th>
            </tr>
          </thead>
          <tbody>
            {workers && workers.length > 0 ? (
              workers.map((worker) => {
                const statusInfo = statusConfig[worker.status] || statusConfig.active;
                return (
                  <tr
                    key={worker.id}
                    className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                            {worker.name.split(" ").map((n) => n[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{worker.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">{worker.role}</td>
                    <td className="px-5 py-4">
                      <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
                        {statusInfo.label}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right font-semibold">{worker.hoursToday}h</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">
                  No active workers found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
