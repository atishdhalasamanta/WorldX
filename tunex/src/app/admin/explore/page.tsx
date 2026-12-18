"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getExploreSections, createExploreSection, updateExploreSection, deleteExploreSection, reorderExploreSections, toggleExploreSectionStatus, getExploreSectionSongs, addSongToExploreSection, removeSongFromExploreSection, ExploreSection } from "../actions/explore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/ui/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminPageHeader } from "../components/AdminPageHeader";
import {
  GripVertical,
  Plus,
  MoreVertical,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Layout,
  Music2,
  Dumbbell,
  Gamepad2,
  Heart,
  Coffee,
  PartyPopper,
  Flame,
  TrendingUp,
  Globe,
  Save,
  Search,
  X,
} from "lucide-react";

const EXPLORE_ICONS = [
  { value: "Music2", label: "Music", icon: Music2 },
  { value: "Dumbbell", label: "Workout", icon: Dumbbell },
  { value: "Gamepad2", label: "Gaming", icon: Gamepad2 },
  { value: "Heart", label: "Romantic", icon: Heart },
  { value: "Coffee", label: "LoFi", icon: Coffee },
  { value: "PartyPopper", label: "Party", icon: PartyPopper },
  { value: "Flame", label: "Festival", icon: Flame },
  { value: "TrendingUp", label: "Trending", icon: TrendingUp },
  { value: "Globe", label: "World", icon: Globe },
  { value: "Layout", label: "Custom", icon: Layout },
] as const;

const EXPLORE_COLORS = [
  { value: "#0ea5e9", label: "Cyan" },
  { value: "#6366F1", label: "Violet" },
  { value: "#06b6d4", label: "Teal" },
  { value: "#d946ef", label: "Magenta" },
  { value: "#a855f7", label: "Purple" },
  { value: "#c084fc", label: "Light Violet" },
  { value: "#0c4a5c", label: "Dark Teal" },
  { value: "#2563eb", label: "Blue" },
  { value: "#0891b2", label: "Cyan" },
  { value: "#059669", label: "Green" },
  { value: "#6366F1", label: "Purple" },
  { value: "#7c3aed", label: "Purple" },
  { value: "#4f46e5", label: "Indigo" },
];

const getExploreIcon = (iconName: string | undefined) => {
  if (!iconName) return Layout;
  const icon = EXPLORE_ICONS.find(i => i.value === iconName);
  return icon ? icon.icon : Layout;
};

export default function ExploreManagerPage() {
  const [sections, setSections] = useState<ExploreSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<ExploreSection | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExploreSection | null>(null);
  const [draggedItem, setDraggedItem] = useState<ExploreSection | null>(null);
  const [contentDialogOpen, setContentDialogOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState<ExploreSection | null>(null);
  const [sectionSongs, setSectionSongs] = useState<Array<{ id: string; song_id?: string; video_id?: string; songs?: Record<string, unknown>; video_songs?: Record<string, unknown> }>>([]);
  const [loadingContent, setLoadingContent] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [availableSongs, setAvailableSongs] = useState<Array<{ id: string; title: string; artist: string; cover_url?: string; duration?: number }>>([]);
  const { toast } = useToast();
  const { Dialog: ConfirmDialogComponent } = useConfirmDialog();

  // Form state
  const [formData, setFormData] = useState<Partial<ExploreSection>>({
    title: "",
    icon: "Music2",
    color: "#0ea5e9",
    description: "",
    priority: 0,
    status: "active",
  });

  useEffect(() => {
    const fetchSections = async () => {
      try {
        const data = await getExploreSections();
        setSections(data);
      } catch (err) {
        console.error("Failed to load explore sections:", err);
        toast({ title: "Error", description: "Failed to load sections", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchSections();

    // Set up real-time subscription
    const channel = supabase
      .channel('explore-sections-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'explore_sections' }, () => {
        fetchSections();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  const handleCreate = async () => {
    try {
      await createExploreSection(formData);
      toast({ title: "Success", description: "Explore section created successfully" });
      setCreateDialogOpen(false);
      resetForm();
    } catch (err) {
      console.error("Failed to create section:", err);
      toast({ title: "Error", description: "Failed to create section", variant: "destructive" });
    }
  };

  const handleUpdate = async () => {
    if (!editingSection) return;
    
    try {
      await updateExploreSection(editingSection.id, formData);
      toast({ title: "Success", description: "Section updated successfully" });
      setEditDialogOpen(false);
      setEditingSection(null);
      resetForm();
    } catch (err) {
      console.error("Failed to update section:", err);
      toast({ title: "Error", description: "Failed to update section", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    
    try {
      await deleteExploreSection(deleteTarget.id);
      toast({ title: "Success", description: "Section deleted successfully" });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete section:", err);
      toast({ title: "Error", description: "Failed to delete section", variant: "destructive" });
    }
  };

  const handleToggleStatus = async (section: ExploreSection) => {
    try {
      const newStatus = section.status === "active" ? "inactive" : "active";
      await toggleExploreSectionStatus(section.id, newStatus);
      toast({ title: "Success", description: `Section ${newStatus === "active" ? "enabled" : "disabled"}` });
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast({ title: "Error", description: "Failed to toggle status", variant: "destructive" });
    }
  };

  const handleDragStart = (e: React.DragEvent, section: ExploreSection) => {
    setDraggedItem(section);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetSection: ExploreSection) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.id === targetSection.id) return;

    const newSections = [...sections];
    const draggedIndex = newSections.findIndex(s => s.id === draggedItem.id);
    const targetIndex = newSections.findIndex(s => s.id === targetSection.id);

    if (draggedIndex === -1 || targetIndex === -1) return;

    // Remove dragged item
    newSections.splice(draggedIndex, 1);
    // Insert at target position
    newSections.splice(targetIndex, 0, draggedItem);

    // Update priorities
    const reorderedSections = newSections.map((section, index) => ({
      id: section.id,
      priority: index,
    }));

    try {
      await reorderExploreSections(reorderedSections);
      setSections(newSections);
      toast({ title: "Success", description: "Sections reordered" });
    } catch (err) {
      console.error("Failed to reorder sections:", err);
      toast({ title: "Error", description: "Failed to reorder sections", variant: "destructive" });
    }

    setDraggedItem(null);
  };

  const openEditDialog = (section: ExploreSection) => {
    setEditingSection(section);
    setFormData({
      title: section.title,
      icon: section.icon || "Music2",
      color: section.color || "#0ea5e9",
      description: section.description || "",
      priority: section.priority,
      status: section.status,
    });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      icon: "Music2",
      color: "#0ea5e9",
      description: "",
      priority: 0,
      status: "active",
    });
  };

  const openContentDialog = async (section: ExploreSection) => {
    setSelectedSection(section);
    setContentDialogOpen(true);
    setLoadingContent(true);
    try {
      const songs = await getExploreSectionSongs(section.id);
      setSectionSongs(songs);
    } catch (err) {
      console.error("Failed to load section songs:", err);
      toast({ title: "Error", description: "Failed to load section content", variant: "destructive" });
    } finally {
      setLoadingContent(false);
    }
  };

  const searchSongs = async (query: string) => {
    if (!query.trim()) {
      setAvailableSongs([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("songs")
        .select("id, title, artist, cover_url, duration")
        .ilike("title", `%${query}%`)
        .limit(20);
      if (error) throw error;
      setAvailableSongs(data || []);
    } catch (err) {
      console.error("Failed to search songs:", err);
      toast({ title: "Error", description: "Failed to search songs", variant: "destructive" });
    }
  };

  const handleAddSong = async (songId: string) => {
    if (!selectedSection) return;
    try {
      await addSongToExploreSection(selectedSection.id, songId);
      toast({ title: "Success", description: "Song added to section" });
      const updatedSongs = await getExploreSectionSongs(selectedSection.id);
      setSectionSongs(updatedSongs);
      setAvailableSongs(availableSongs.filter(s => s.id !== songId));
      setSearchQuery("");
    } catch (err) {
      console.error("Failed to add song:", err);
      toast({ title: "Error", description: "Failed to add song", variant: "destructive" });
    }
  };

  const handleRemoveSong = async (songId?: string, videoId?: string) => {
    if (!selectedSection) return;
    try {
      await removeSongFromExploreSection(selectedSection.id, songId, videoId);
      toast({ title: "Success", description: "Song removed from section" });
      const updatedSongs = await getExploreSectionSongs(selectedSection.id);
      setSectionSongs(updatedSongs);
    } catch (err) {
      console.error("Failed to remove song:", err);
      toast({ title: "Error", description: "Failed to remove song", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Explore Hub & Categories"
        description="Curate mood discovery genres, themed stations, and category song collections."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Explore" },
        ]}
        actions={
          <Button
            onClick={() => {
              resetForm();
              setCreateDialogOpen(true);
            }}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/40"
          >
            <Plus className="mr-2 size-4" /> Add Category
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-violet-500/20 bg-violet-950/40" />
          ))
        ) : sections.length > 0 ? (
          sections.map((section, index) => {
            const Icon = getExploreIcon(section.icon);
            return (
              <motion.div
                key={section.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                draggable
                onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, section)}
                onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent)}
                onDrop={(e) => handleDrop(e as unknown as React.DragEvent, section)}
                className={cn(
                  "group relative rounded-xl border p-4 transition-all",
                  section.status === "active"
                    ? "border-violet-500/20 bg-[#0f021a]/[0.03] hover:bg-[#0f021a]/[0.06]"
                    : "border-violet-500/15 bg-[#0f021a]/[0.01] opacity-50"
                )}
                style={{ borderColor: section.status === "active" ? section.color : undefined }}
              >
                <div className="absolute top-2 right-2 cursor-grab active:cursor-grabbing text-violet-300/50 hover:text-tx-hover opacity-0 group-hover:opacity-100 transition-opacity">
                  <GripVertical className="size-5" />
                </div>
                <div className="flex items-start gap-3">
                  <div
                    className="grid size-12 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundColor: section.color + "20" }}
                  >
                    <Icon className="size-6" style={{ color: section.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-tx-heading truncate">{section.title}</h3>
                    {section.description && (
                      <p className="text-xs text-violet-300/70 line-clamp-2">{section.description}</p>
                    )}
                    <div className="mt-2 flex items-center gap-2 text-xs text-violet-300/50">
                      <span>{section.song_count || 0} songs</span>
                      <span>•</span>
                      <span>Priority: {section.priority}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <Switch
                    checked={section.status === "active"}
                    onCheckedChange={() => handleToggleStatus(section)}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-[#0d1117] border-violet-500/20">
                      <DropdownMenuItem onClick={() => openContentDialog(section)} className="text-tx-primary hover:bg-violet-950/30">
                        <Music2 className="mr-2 size-4" /> Manage Content
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEditDialog(section)} className="text-tx-primary hover:bg-violet-950/30">
                        <Edit className="mr-2 size-4" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleStatus(section)} className="text-tx-primary hover:bg-violet-950/30">
                        {section.status === "active" ? (
                          <><EyeOff className="mr-2 size-4" /> Disable</>
                        ) : (
                          <><Eye className="mr-2 size-4" /> Enable</>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setDeleteTarget(section); setDeleteDialogOpen(true); }} className="text-cyan-400 hover:bg-cyan-500/10">
                        <Trash2 className="mr-2 size-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full">
            <EmptyState
              icon={Layout}
              title="No categories yet"
              description="Create your first explore category to get started."
              action={
                <Button
                  onClick={() => {
                    resetForm();
                    setCreateDialogOpen(true);
                  }}
                  className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700"
                >
                  <Plus className="mr-2 size-4" /> Add Category
                </Button>
              }
            />
          </div>
        )}
      </motion.div>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Explore Category</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Create a new explore category
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Category title"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Icon</label>
              <div className="grid grid-cols-5 gap-2">
                {EXPLORE_ICONS.map((icon) => {
                  const Icon = icon.icon;
                  return (
                    <button
                      key={icon.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon: icon.value })}
                      className={cn(
                        "flex aspect-square items-center justify-center rounded-lg border transition-all",
                        formData.icon === icon.value
                          ? "border-violet-500 bg-violet-500/20"
                          : "border-violet-500/20 bg-violet-950/40 hover:bg-violet-950/30"
                      )}
                    >
                      <Icon className="size-5" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Color</label>
              <div className="flex gap-2 flex-wrap">
                {EXPLORE_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, color: color.value })}
                    className={cn(
                      "size-8 rounded-full border-2 transition-all",
                      formData.color === color.value
                        ? "border-violet-500/20 scale-110"
                        : "border-transparent"
                    )}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Category description"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
              Cancel
            </Button>
            <Button onClick={handleCreate} className="bg-cyan-600 hover:bg-cyan-700">
              <Save className="mr-2 size-4" /> Create Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Explore Category</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Update the category configuration
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Category title"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Icon</label>
              <div className="grid grid-cols-5 gap-2">
                {EXPLORE_ICONS.map((icon) => {
                  const Icon = icon.icon;
                  return (
                    <button
                      key={icon.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon: icon.value })}
                      className={cn(
                        "flex aspect-square items-center justify-center rounded-lg border transition-all",
                        formData.icon === icon.value
                          ? "border-violet-500 bg-violet-500/20"
                          : "border-violet-500/20 bg-violet-950/40 hover:bg-violet-950/30"
                      )}
                    >
                      <Icon className="size-5" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Color</label>
              <div className="flex gap-2 flex-wrap">
                {EXPLORE_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, color: color.value })}
                    className={cn(
                      "size-8 rounded-full border-2 transition-all",
                      formData.color === color.value
                        ? "border-violet-500/20 scale-110"
                        : "border-transparent"
                    )}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Category description"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
              Cancel
            </Button>
            <Button onClick={handleUpdate} className="bg-cyan-600 hover:bg-cyan-700">
              <Save className="mr-2 size-4" /> Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Content Management Dialog */}
      <Dialog open={contentDialogOpen} onOpenChange={setContentDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Manage Content - {selectedSection?.title}</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Add or remove songs from this section
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchSongs(e.target.value);
                }}
                placeholder="Search songs to add..."
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50 pl-10"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setAvailableSongs([]);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-violet-300/50 hover:text-tx-hover"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Search Results */}
            {availableSongs.length > 0 && (
               <div className="border border-violet-500/20 rounded-lg bg-violet-950/40 max-h-40 overflow-y-auto scrollbar-hidden">
                {availableSongs.map((song) => (
                  <div
                    key={song.id}
                    className="flex items-center justify-between p-3 hover:bg-violet-950/30 transition-colors border-b border-violet-500/15 last:border-b-0"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-tx-heading truncate">{song.title}</p>
                      <p className="text-xs text-violet-300/70 truncate">{song.artist}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleAddSong(song.id)}
                      className="bg-cyan-600 hover:bg-cyan-700"
                    >
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Section Songs */}
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-tx-heading">Section Songs ({sectionSongs.length})</h3>
              </div>
              <ScrollArea className="flex-1 scrollbar-hidden">
                {loadingContent ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-violet-300/50">Loading...</div>
                  </div>
                ) : sectionSongs.length === 0 ? (
                  <div className="text-center py-8 text-violet-300/50">
                    No songs in this section yet
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sectionSongs.map((item) => {
                      const song = item.songs || item.video_songs;
                      if (!song) return null;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 rounded-lg border border-violet-500/20 bg-violet-950/40 hover:bg-violet-950/30 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-tx-heading truncate">{song.title as string}</p>
                            <p className="text-xs text-violet-300/70 truncate">{song.artist as string}</p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveSong(item.song_id, item.video_id)}
                            className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setContentDialogOpen(false)} className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialogComponent />
    </div>
  );
}

import { cn } from "@/lib/utils";

