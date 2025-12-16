import { MapPin, Users, Calendar } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ProjectCardProps {
  name: string;
  location: string;
  progress: number;
  workers: number;
  deadline: string;
  status: "on-track" | "at-risk" | "delayed" | "completed";
  budget: string;
  spent: string;
}

const statusConfig = {
  "on-track": { label: "On Track", className: "bg-success/10 text-success border-success/20" },
  "at-risk": { label: "At Risk", className: "bg-warning/10 text-warning border-warning/20" },
  "delayed": { label: "Delayed", className: "bg-destructive/10 text-destructive border-destructive/20" },
  "completed": { label: "Completed", className: "bg-primary/10 text-primary border-primary/20" },
};

export function ProjectCard({
  name,
  location,
  progress,
  workers,
  deadline,
  status,
  budget,
  spent,
}: ProjectCardProps) {
  const statusInfo = statusConfig[status];

  return (
    <div className="group rounded-xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-elevated hover:border-accent/30">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-display text-lg font-bold group-hover:text-accent transition-colors">
            {name}
          </h3>
          <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {location}
          </div>
        </div>
        <Badge variant="outline" className={cn("font-medium", statusInfo.className)}>
          {statusInfo.label}
        </Badge>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>{workers} workers</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{deadline}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border text-sm">
          <span className="text-muted-foreground">Budget</span>
          <div className="text-right">
            <span className="font-semibold">{spent}</span>
            <span className="text-muted-foreground"> / {budget}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
