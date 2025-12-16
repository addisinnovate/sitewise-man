import { useState, useEffect } from "react";
import { Search, Filter, Package, AlertTriangle, TrendingDown, Download, Edit, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AddItemDialog } from "@/components/forms/AddItemDialog";
import { AddStockTransactionDialog } from "@/components/forms/AddStockTransactionDialog";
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

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  min_stock: number;
  location: string | null;
  unit_price: number | null;
  created_at: string;
  deleted_at: string | null;
}

interface StockTransaction {
  id: string;
  item_id: string;
  type: string;
  quantity: number;
  reason: string | null;
  created_at: string;
  inventory_items?: { name: string };
  projects?: { name: string } | null;
}

const typeConfig: Record<string, { label: string; className: string }> = {
  in: { label: "Stock In", className: "bg-success/10 text-success border-success/20" },
  out: { label: "Stock Out", className: "bg-destructive/10 text-destructive border-destructive/20" },
  adjustment: { label: "Adjustment", className: "bg-warning/10 text-warning border-warning/20" },
};

export default function Inventory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteItem, setDeleteItem] = useState<InventoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    const [inventoryRes, transactionsRes] = await Promise.all([
      supabase.from("inventory_items").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("stock_transactions").select("*, inventory_items(name), projects(name)").order("created_at", { ascending: false }).limit(100),
    ]);

    if (inventoryRes.data) setInventory(inventoryRes.data);
    if (transactionsRes.data) setTransactions(transactionsRes.data as StockTransaction[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteItem = async () => {
    if (!deleteItem) return;

    // Check if item has stock history
    const { count } = await supabase
      .from("stock_transactions")
      .select("*", { count: "exact", head: true })
      .eq("item_id", deleteItem.id);

    if (count && count > 0) {
      toast({ title: "Cannot Delete", description: "Items with stock history cannot be deleted.", variant: "destructive" });
      setDeleteItem(null);
      return;
    }

    setIsDeleting(true);
    const { error } = await supabase
      .from("inventory_items")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", deleteItem.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      await createAuditLog("inventory_items", deleteItem.id, "delete", JSON.parse(JSON.stringify(deleteItem)), null);
      toast({ title: "Item Deleted", description: `${deleteItem.name} has been removed.` });
      fetchData();
    }

    setIsDeleting(false);
    setDeleteItem(null);
  };

  const handleExport = () => {
    exportToCSV(inventory, "inventory", [
      { key: "name", header: "Name" },
      { key: "category", header: "Category" },
      { key: "quantity", header: "Quantity" },
      { key: "unit", header: "Unit" },
      { key: "min_stock", header: "Min Stock" },
      { key: "location", header: "Location" },
      { key: "unit_price", header: "Unit Price" },
    ]);
    toast({ title: "Export Complete", description: "Inventory data exported to CSV." });
  };

  const filteredInventory = inventory.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const lowStockItems = inventory.filter((item) => item.quantity < item.min_stock);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage materials, tools, and stock transactions</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <AddStockTransactionDialog onTransactionAdded={fetchData} />
          <AddItemDialog onItemAdded={fetchData} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2.5">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Items</p>
              <p className="font-display text-2xl font-bold">{inventory.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-warning/10 p-2.5">
              <AlertTriangle className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Low Stock</p>
              <p className="font-display text-2xl font-bold text-warning">{lowStockItems.length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-accent/10 p-2.5">
              <TrendingDown className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Categories</p>
              <p className="font-display text-2xl font-bold">
                {new Set(inventory.map((i) => i.category)).size}
              </p>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="items" className="space-y-4">
        <TabsList>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="transactions">Stock Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search items..."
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
                    <th className="px-5 py-4 text-left text-sm font-semibold">Item</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Category</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Quantity</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Location</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-5 py-4 text-right text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="px-5 py-4"><Skeleton className="h-6 w-40" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-28" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-8 ml-auto" /></td>
                      </tr>
                    ))
                  ) : filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                        No items found.
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map((item) => {
                      const isLowStock = item.quantity < item.min_stock;
                      return (
                        <tr
                          key={item.id}
                          className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-5 py-4">
                            <p className="font-medium">{item.name}</p>
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">{item.category}</td>
                          <td className="px-5 py-4">
                            <span className={cn("font-semibold", isLowStock && "text-warning")}>
                              {item.quantity}
                            </span>
                            <span className="text-muted-foreground"> {item.unit}</span>
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">{item.location || "—"}</td>
                          <td className="px-5 py-4">
                            {isLowStock ? (
                              <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20 font-medium">
                                Low Stock
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-success/10 text-success border-success/20 font-medium">
                                In Stock
                              </Badge>
                            )}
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
                                  onClick={() => setDeleteItem(item)}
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

        <TabsContent value="transactions" className="space-y-4">
          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="px-5 py-4 text-left text-sm font-semibold">Item</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Type</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Quantity</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Reason</th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => {
                      const typeInfo = typeConfig[tx.type] || typeConfig.adjustment;
                      return (
                        <tr key={tx.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                          <td className="px-5 py-4 font-medium">{tx.inventory_items?.name || "Unknown"}</td>
                          <td className="px-5 py-4">
                            <Badge variant="outline" className={cn("font-medium", typeInfo.className)}>
                              {typeInfo.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 font-semibold">
                            {tx.type === "in" ? "+" : tx.type === "out" ? "-" : ""}{Math.abs(tx.quantity)}
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">{tx.reason || "—"}</td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {new Date(tx.created_at).toLocaleString()}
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
        open={!!deleteItem}
        onOpenChange={(open) => !open && setDeleteItem(null)}
        title="Delete Item"
        description={`Are you sure you want to delete ${deleteItem?.name}? Items with stock history cannot be deleted.`}
        onConfirm={handleDeleteItem}
        isDeleting={isDeleting}
      />
    </div>
  );
}
