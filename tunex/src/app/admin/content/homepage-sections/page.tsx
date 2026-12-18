"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  GripVertical,
  Plus,
  MoreVertical,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Search,
  Filter,
  Save,
  Layout,
} from "lucide-react";

interface HomepageSectionItem {
  id: string;
  section_type: string;
  title: string;
  subtitle?: string;
  content_config: Record<string, unknown>;
  priority: number;
  status: "active" | "inactive";
  layout_config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export default function HomepageSectionsManagerPage() {
  const [items, setItems] = useState<HomepageSectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HomepageSectionItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HomepageSectionItem | null>(null);
  const [draggedItem, setDraggedItem] = useState<HomepageSectionItem | null>(null);
  const { toast } = useToast();
  const { Dialog: ConfirmDialogComponent } = useConfirmDialog();

  const [formData, setFormData] = useState<Partial<HomepageSectionItem>>({
    section_type: "featured_songs",
    title: "",
    subtitle: "",
    content_config: {},
    priority: 0,
    status: "active",
    layout_config: {},
  });

  const fetchItems = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("homepage_sections")
        .select("*")
        .order("priority", { ascending: true });
      if (error) throw error;
      setItems((data || []) as HomepageSectionItem[]);
    } catch (err) {
      console.error("Failed to fetch homepage sections:", err);
      toast({ title: "Error", description: "Failed to load data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchItems();

    const channel = supabase
      .channel("homepage-sections-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "homepage_sections" }, () => {
        fetchItems();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchItems]);

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.section_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async () => {
    try {
      const { error } = await supabase.from("homepage_sections").insert({
        ...formData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      toast({ title: "Success", description: "Homepage Section created" });
      setCreateDialogOpen(false);
      resetForm();
      fetchItems();
    } catch (err) {
      console.error("Failed to create:", err);
      toast({ title: "Error", description: "Failed to create", variant: "destructive" });
    }
  };

  const handleUpdate = async () => {
    if (!editingItem) return;
    try {
      const { error } = await supabase
        .from("homepage_sections")
        .update({ ...formData, updated_at: new Date().toISOString() })
        .eq("id", editingItem.id);
      if (error) throw error;
      toast({ title: "Success", description: "Homepage Section updated" });
      setEditDialogOpen(false);
      setEditingItem(null);
      resetForm();
      fetchItems();
    } catch (err) {
      console.error("Failed to update:", err);
      toast({ title: "Error", description: "Failed to update", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { error } = await supabase.from("homepage_sections").delete().eq("id", deleteTarget.id);
      if (error) throw error;
      toast({ title: "Success", description: "Homepage Section deleted" });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
      fetchItems();
    } catch (err) {
      console.error("Failed to delete:", err);
      toast({ title: "Error", description: "Failed to delete", variant: "destructive" });
    }
  };

  const handleToggleStatus = async (item: HomepageSectionItem) => {
    try {
      const newStatus = item.status === "active" ? "inactive" : "active";
      const { error } = await supabase
        .from("homepage_sections")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", item.id);
      if (error) throw error;
      toast({ title: "Success", description: `Status changed to ${newStatus}` });
      fetchItems();
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast({ title: "Error", description: "Failed to toggle status", variant: "destructive" });
    }
  };

  const handleDragStart = (e: React.DragEvent, item: HomepageSectionItem) => {
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetItem: HomepageSectionItem) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.id === targetItem.id) return;

    const newItems = [...items];
    const draggedIndex = newItems.findIndex((i) => i.id === draggedItem.id);
    const targetIndex = newItems.findIndex((i) => i.id === targetItem.id);
    if (draggedIndex === -1 || targetIndex === -1) return;

    newItems.splice(draggedIndex, 1);
    newItems.splice(targetIndex, 0, draggedItem);

    const reordered = newItems.map((item, index) => ({
      id: item.id,
      priority: index,
    }));

    try {
      for (const item of reordered) {
        await supabase
          .from("homepage_sections")
          .update({ priority: item.priority })
          .eq("id", item.id);
      }
      setItems(newItems);
      toast({ title: "Success", description: "Order updated" });
    } catch (err) {
      console.error("Failed to reorder:", err);
      toast({ title: "Error", description: "Failed to reorder", variant: "destructive" });
    }

    setDraggedItem(null);
  };

  const openEditDialog = (item: HomepageSectionItem) => {
    setEditingItem(item);
    setFormData({ ...item });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      section_type: "featured_songs",
      title: "",
      subtitle: "",
      content_config: {},
      priority: 0,
      status: "active",
      layout_config: {},
    });
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-tx-heading">Homepage Sections</h1>
          <p className="text-violet-300/70">Manage homepage sections with drag & drop</p>
        </div>
        <Button
          onClick={() => { resetForm(); setCreateDialogOpen(true); }}
          className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700"
        >
          <Plus className="mr-2 size-4" /> Add Section
        </Button>
      </motion.div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
          <Input
            placeholder="Search sections..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50 pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32 border-violet-500/20 bg-violet-950/40 text-tx-primary">
            <Filter className="mr-2 size-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#0d1117] border-violet-500/20">
            <SelectItem value="all" className="text-tx-primary hover:bg-violet-950/30">All</SelectItem>
            <SelectItem value="active" className="text-tx-primary hover:bg-violet-950/30">Active</SelectItem>
            <SelectItem value="inactive" className="text-tx-primary hover:bg-violet-950/30">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <motion.div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="grid size-8 animate-spin place-items-center rounded-full border-2 border-violet-500/20 border-t-violet-500" />
          </div>
        ) : filteredItems.length > 0 ? (
          filteredItems.map((item, index) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              draggable
              onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, item)}
              onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent)}
              onDrop={(e) => handleDrop(e as unknown as React.DragEvent, item)}
              className={cn(
                "group flex items-center gap-4 rounded-xl border p-4 transition-all",
                item.status === "active"
                  ? "border-violet-500/20 bg-[#0f021a]/[0.03] hover:bg-[#0f021a]/[0.06]"
                  : "border-violet-500/15 bg-[#0f021a]/[0.01] opacity-50"
              )}
            >
              <div className="cursor-grab active:cursor-grabbing text-violet-300/50 hover:text-tx-hover">
                <GripVertical className="size-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-tx-heading">{item.title}</h3>
                {item.subtitle && (
                  <p className="text-sm text-violet-300/70">{item.subtitle}</p>
                )}
                <div className="mt-1 flex items-center gap-2 text-xs text-violet-300/50">
                  <span className="capitalize">{item.section_type.replace(/_/g, " ")}</span>
                  <span>•</span>
                  <span>Priority: {item.priority}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={item.status === "active"}
                  onCheckedChange={() => handleToggleStatus(item)}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover">
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-[#0d1117] border-violet-500/20">
                    <DropdownMenuItem onClick={() => openEditDialog(item)} className="text-tx-primary hover:bg-violet-950/30">
                      <Edit className="mr-2 size-4" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleToggleStatus(item)} className="text-tx-primary hover:bg-violet-950/30">
                      {item.status === "active" ? (
                        <><EyeOff className="mr-2 size-4" /> Disable</>
                      ) : (
                        <><Eye className="mr-2 size-4" /> Enable</>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setDeleteTarget(item); setDeleteDialogOpen(true); }} className="text-cyan-400 hover:bg-cyan-500/10">
                      <Trash2 className="mr-2 size-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </motion.div>
          ))
        ) : (
          <EmptyState
            icon={Layout}
            title="No sections yet"
            description="Create your first homepage section to get started."
            action={
              <Button
                onClick={() => { resetForm(); setCreateDialogOpen(true); }}
                className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700"
              >
                <Plus className="mr-2 size-4" /> Add Section
              </Button>
            }
          />
        )}
      </motion.div>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Homepage Section</DialogTitle>
            <DialogDescription className="text-violet-300/70">Create a new homepage section</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Section Type</label>
              <Input value={formData.section_type} onChange={(e) => setFormData({ ...formData, section_type: e.target.value })} placeholder="featured_songs" className="border-violet-500/20 bg-violet-950/40 text-tx-heading placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Section title" className="border-violet-500/20 bg-violet-950/40 text-tx-heading placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtitle (Optional)</label>
              <Input value={formData.subtitle} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} placeholder="Section subtitle" className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input type="number" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })} className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</Button>
            <Button onClick={handleCreate} className="bg-cyan-600 hover:bg-cyan-700"><Save className="mr-2 size-4" /> Create Section</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Homepage Section</DialogTitle>
            <DialogDescription className="text-violet-300/70">Update the section configuration</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Section Type</label>
              <Input value={formData.section_type} onChange={(e) => setFormData({ ...formData, section_type: e.target.value })} className="border-violet-500/20 bg-violet-950/40 text-tx-heading placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="border-violet-500/20 bg-violet-950/40 text-tx-heading placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtitle (Optional)</label>
              <Input value={formData.subtitle} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input type="number" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })} className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</Button>
            <Button onClick={handleUpdate} className="bg-cyan-600 hover:bg-cyan-700"><Save className="mr-2 size-4" /> Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ConfirmDialogComponent />
    </div>
  );
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}

