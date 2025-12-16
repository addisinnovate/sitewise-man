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
import { ArrowUpDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const stockTransactionSchema = z.object({
  item_id: z.string().min(1, "Please select an item"),
  project_id: z.string().optional(),
  type: z.enum(["in", "out", "adjustment"]),
  quantity: z.string().min(1, "Quantity is required"),
  reason: z.string().optional(),
});

type StockTransactionFormValues = z.infer<typeof stockTransactionSchema>;

interface InventoryItem { id: string; name: string; quantity: number; unit: string; }
interface Project { id: string; name: string; }

interface AddStockTransactionDialogProps {
  onTransactionAdded?: () => void;
}

export function AddStockTransactionDialog({ onTransactionAdded }: AddStockTransactionDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const form = useForm<StockTransactionFormValues>({
    resolver: zodResolver(stockTransactionSchema),
    defaultValues: {
      item_id: "",
      project_id: "",
      type: "out",
      quantity: "",
      reason: "",
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      const [itemsRes, projectsRes] = await Promise.all([
        supabase.from("inventory_items").select("id, name, quantity, unit").is("deleted_at", null).order("name"),
        supabase.from("projects").select("id, name").is("deleted_at", null).order("name"),
      ]);
      if (itemsRes.data) setItems(itemsRes.data);
      if (projectsRes.data) setProjects(projectsRes.data);
    };
    fetchData();
  }, []);

  const onSubmit = async (data: StockTransactionFormValues) => {
    setIsSubmitting(true);

    const quantity = parseInt(data.quantity);
    const item = items.find((i) => i.id === data.item_id);

    if (!item) {
      toast({ title: "Error", description: "Item not found", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    // Calculate new quantity based on transaction type
    let newQuantity = item.quantity;
    if (data.type === "in") {
      newQuantity += quantity;
    } else if (data.type === "out") {
      if (quantity > item.quantity) {
        toast({ title: "Error", description: "Not enough stock available", variant: "destructive" });
        setIsSubmitting(false);
        return;
      }
      newQuantity -= quantity;
    } else {
      newQuantity = quantity; // Adjustment sets the exact quantity
    }

    // Insert transaction
    const { error: transactionError } = await supabase.from("stock_transactions").insert({
      item_id: data.item_id,
      project_id: data.project_id || null,
      type: data.type,
      quantity: data.type === "adjustment" ? quantity - item.quantity : quantity,
      reason: data.reason || null,
    });

    if (transactionError) {
      toast({ title: "Error", description: transactionError.message, variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    // Update inventory quantity
    const { error: updateError } = await supabase
      .from("inventory_items")
      .update({ quantity: newQuantity })
      .eq("id", data.item_id);

    setIsSubmitting(false);

    if (updateError) {
      toast({ title: "Error", description: updateError.message, variant: "destructive" });
      return;
    }

    const typeLabels = { in: "Stock In", out: "Stock Out", adjustment: "Adjustment" };
    toast({ title: "Transaction Recorded", description: `${typeLabels[data.type]} of ${quantity} ${item.unit} recorded.` });
    form.reset();
    setOpen(false);
    onTransactionAdded?.();
  };

  const selectedItemId = form.watch("item_id");
  const selectedItem = items.find((i) => i.id === selectedItemId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <ArrowUpDown className="h-4 w-4 mr-2" />
          Stock Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Record Stock Transaction</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="item_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {items.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} (Current: {item.quantity} {item.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedItem && (
              <div className="p-3 bg-muted/50 rounded-lg text-sm">
                Current Stock: <span className="font-semibold">{selectedItem.quantity} {selectedItem.unit}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Transaction Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="in">Stock In (+)</SelectItem>
                        <SelectItem value="out">Stock Out (-)</SelectItem>
                        <SelectItem value="adjustment">Adjustment (=)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" placeholder="10" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="project_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project (Optional)</FormLabel>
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
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Reason for this transaction..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="accent" disabled={isSubmitting}>
                {isSubmitting ? "Recording..." : "Record Transaction"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
