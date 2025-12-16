import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { ClipboardCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const inspectionSchema = z.object({
  project_id: z.string().optional(),
  site_id: z.string().optional(),
  inspector_name: z.string().min(2, "Inspector name is required"),
  inspection_date: z.string().min(1, "Date is required"),
  result: z.enum(["pass", "fail", "needs_attention"]).optional(),
  findings: z.string().optional(),
  recommendations: z.string().optional(),
  next_inspection_date: z.string().optional(),
});

type InspectionFormValues = z.infer<typeof inspectionSchema>;

interface Project { id: string; name: string; }
interface Site { id: string; name: string; project_id: string; }

interface AddInspectionDialogProps {
  onInspectionAdded?: () => void;
}

export function AddInspectionDialog({ onInspectionAdded }: AddInspectionDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [sites, setSites] = useState<Site[]>([]);

  const form = useForm<InspectionFormValues>({
    resolver: zodResolver(inspectionSchema),
    defaultValues: {
      project_id: "",
      site_id: "",
      inspector_name: "",
      inspection_date: new Date().toISOString().split("T")[0],
      result: undefined,
      findings: "",
      recommendations: "",
      next_inspection_date: "",
    },
  });

  const selectedProjectId = form.watch("project_id");
  const filteredSites = sites.filter((s) => s.project_id === selectedProjectId);

  useEffect(() => {
    const fetchData = async () => {
      const [p, s] = await Promise.all([
        supabase.from("projects").select("id, name").is("deleted_at", null).order("name"),
        supabase.from("sites").select("id, name, project_id").is("deleted_at", null).order("name"),
      ]);
      if (p.data) setProjects(p.data);
      if (s.data) setSites(s.data);
    };
    fetchData();
  }, []);

  const onSubmit = async (data: InspectionFormValues) => {
    setIsSubmitting(true);

    const { error } = await supabase.from("safety_inspections").insert({
      project_id: data.project_id || null,
      site_id: data.site_id || null,
      inspector_name: data.inspector_name,
      inspection_date: data.inspection_date,
      result: data.result || null,
      findings: data.findings || null,
      recommendations: data.recommendations || null,
      next_inspection_date: data.next_inspection_date || null,
    });

    setIsSubmitting(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Inspection Scheduled", description: "The inspection has been recorded." });
    form.reset();
    setOpen(false);
    onInspectionAdded?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <ClipboardCheck className="h-4 w-4 mr-2" />
          Schedule Inspection
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Schedule Safety Inspection</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="project_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="site_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Site</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!selectedProjectId}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select site" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredSites.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="inspector_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Inspector Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Smith" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="inspection_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Inspection Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="result"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Result (if completed)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select result" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pass">Pass</SelectItem>
                      <SelectItem value="fail">Fail</SelectItem>
                      <SelectItem value="needs_attention">Needs Attention</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="findings"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Findings</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Inspection findings..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="recommendations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Recommendations</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Recommended actions..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="next_inspection_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Next Inspection Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="accent" disabled={isSubmitting}>
                {isSubmitting ? "Scheduling..." : "Schedule Inspection"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
