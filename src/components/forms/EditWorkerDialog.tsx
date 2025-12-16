import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { createAuditLog } from "@/lib/auditLog";

const workerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  role: z.string().min(1, "Please select a role"),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal("")),
  status: z.enum(["active", "idle", "on-leave"]),
  hourly_rate: z.string().optional(),
  address: z.string().optional(),
  emergency_contact: z.string().optional(),
});

type WorkerFormValues = z.infer<typeof workerSchema>;

const roles = ["Electrician", "Plumber", "Carpenter", "Welder", "Mason", "Crane Operator", "Foreman", "Project Manager", "Safety Officer", "Laborer"];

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
}

interface EditWorkerDialogProps {
  worker: Worker | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWorkerUpdated?: () => void;
}

export function EditWorkerDialog({ worker, open, onOpenChange, onWorkerUpdated }: EditWorkerDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<WorkerFormValues>({
    resolver: zodResolver(workerSchema),
    defaultValues: {
      name: "",
      role: "",
      phone: "",
      email: "",
      status: "active",
      hourly_rate: "",
      address: "",
      emergency_contact: "",
    },
  });

  useEffect(() => {
    if (worker) {
      form.reset({
        name: worker.name,
        role: worker.role,
        phone: worker.phone || "",
        email: worker.email || "",
        status: worker.status as "active" | "idle" | "on-leave",
        hourly_rate: worker.hourly_rate?.toString() || "",
        address: worker.address || "",
        emergency_contact: worker.emergency_contact || "",
      });
    }
  }, [worker, form]);

  const onSubmit = async (data: WorkerFormValues) => {
    if (!worker) return;
    setIsSubmitting(true);

    const updateData = {
      name: data.name,
      role: data.role,
      phone: data.phone || null,
      email: data.email || null,
      status: data.status,
      hourly_rate: data.hourly_rate ? parseFloat(data.hourly_rate) : null,
      address: data.address || null,
      emergency_contact: data.emergency_contact || null,
    };

    const { error } = await supabase
      .from("workers")
      .update(updateData)
      .eq("id", worker.id);

    if (error) {
      setIsSubmitting(false);
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    await createAuditLog("workers", worker.id, "update", JSON.parse(JSON.stringify(worker)), JSON.parse(JSON.stringify(updateData)));

    toast({ title: "Worker Updated", description: `${data.name} has been updated.` });
    setIsSubmitting(false);
    onOpenChange(false);
    onWorkerUpdated?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Edit Worker</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John Martinez" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role} value={role}>{role}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="idle">Idle</SelectItem>
                        <SelectItem value="on-leave">On Leave</SelectItem>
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
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 555-0100" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="hourly_rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hourly Rate</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="25.00" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Main St, City" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="emergency_contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Emergency Contact</FormLabel>
                  <FormControl>
                    <Input placeholder="Jane Doe: +1 555-0101" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
