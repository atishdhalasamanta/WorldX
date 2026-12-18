"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getHomepageSections, createHomepageSection, updateHomepageSection, deleteHomepageSection, reorderHomepageSections, toggleHomepageSectionStatus, HomepageSection } from "../actions/homepage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  TrendingUp,
  Star,
  Clock,
  Home,
  Mic2,
  Disc3,
  ListMusic,
   Save,

} from "lucide-react";

const SECTION_TYPES = [
  { value: "hero_banner", label: "Hero Banner", icon: Home },
  { value: "featured_songs", label: "Featured Songs", icon: Star },
  { value: "trending", label: "Trending", icon: TrendingUp },
  { value: "recommended", label: "Recommended", icon: Music2 },
  { value: "new_releases", label: "New Releases", icon: Clock },
  { value: "explore", label: "Explore", icon: Layout },
  { value: "artists", label: "Artists", icon: Mic2 },
  { value: "albums", label: "Albums", icon: Disc3 },
  { value: "official_playlists", label: "Official Playlists", icon: ListMusic },
  { value: "custom", label: "Custom", icon: Layout },
] as const;

const getSectionIcon = (type: string) => {
  const section = SECTION_TYPES.find(s => s.value === type);
  return section ? section.icon : Layout;
};

export default function HomepageManagerPage() {
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HomepageSection | null>(null);
  const [draggedItem, setDraggedItem] = useState<HomepageSection | null>(null);
  const [previewSection, setPreviewSection] = useState<HomepageSection | null>(null);
  const { toast } = useToast();
  const { Dialog: ConfirmDialogComponent } = useConfirmDialog();

  // Form state
  const [formData, setFormData] = useState<Partial<HomepageSection>>({
    section_type: "featured_songs",
    title: "",
    subtitle: "",
    priority: 0,
    status: "active",
    content_config: {},
    layout_config: {},
  });

  useEffect(() => {
    const fetchSections = async () => {
      try {
        const data = await getHomepageSections();
        setSections(data);
      } catch (err) {
        console.error("Failed to load homepage sections:", err);
        toast({ title: "Error", description: "Failed to load sections", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchSections();

    // Set up real-time subscription
    const channel = supabase
      .channel('homepage-sections-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'homepage_sections' }, () => {
        fetchSections();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  const handleCreate = async () => {
    try {
      await createHomepageSection(formData);
      toast({ title: "Success", description: "Section created successfully" });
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
      await updateHomepageSection(editingSection.id, formData);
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
      await deleteHomepageSection(deleteTarget.id);
      toast({ title: "Success", description: "Section deleted successfully" });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete section:", err);
      toast({ title: "Error", description: "Failed to delete section", variant: "destructive" });
    }
  };

  const handleToggleStatus = async (section: HomepageSection) => {
    try {
      const newStatus = section.status === "active" ? "inactive" : "active";
      await toggleHomepageSectionStatus(section.id, newStatus);
      toast({ title: "Success", description: `Section ${newStatus === "active" ? "enabled" : "disabled"}` });
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast({ title: "Error", description: "Failed to toggle status", variant: "destructive" });
    }
  };

  const handleDragStart = (e: React.DragEvent, section: HomepageSection) => {
    setDraggedItem(section);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetSection: HomepageSection) => {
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
      await reorderHomepageSections(reorderedSections);
      setSections(newSections);
      toast({ title: "Success", description: "Sections reordered" });
    } catch (err) {
      console.error("Failed to reorder sections:", err);
      toast({ title: "Error", description: "Failed to reorder sections", variant: "destructive" });
    }

    setDraggedItem(null);
  };

  const openEditDialog = (section: HomepageSection) => {
    setEditingSection(section);
    setFormData({
      section_type: section.section_type,
      title: section.title,
      subtitle: section.subtitle || "",
      priority: section.priority,
      status: section.status,
      content_config: section.content_config || {},
      layout_config: section.layout_config || {},
    });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      section_type: "featured_songs",
      title: "",
      subtitle: "",
      priority: 0,
      status: "active",
      content_config: {},
      layout_config: {},
    });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Homepage Layout & Sections"
        description="Curate dynamic discover feeds, editorial hero carousels, and section ordering."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Homepage" },
        ]}
        actions={
          <Button
            onClick={() => {
              resetForm();
              setCreateDialogOpen(true);
            }}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/40"
          >
            <Plus className="mr-2 size-4" /> Add Section
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3"
      >
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="grid size-8 animate-spin place-items-center rounded-full border-2 border-primary/20 border-t-cyan-500">
              <div className="size-0" />
            </div>
          </div>
        ) : sections.length > 0 ? (
          sections.map((section, index) => {
            const Icon = getSectionIcon(section.section_type);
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
                  "group flex items-center gap-4 rounded-xl border p-4 transition-all",
                  section.status === "active"
                    ? "border-primary/20 bg-surface hover:bg-surface"
                    : "border-primary/15 bg-surface opacity-50"
                )}
              >
                <div className="cursor-grab active:cursor-grabbing text-muted-text hover:text-primary-text">
                  <GripVertical className="size-5" />
                </div>
                <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20">
                  <Icon className="size-5 text-secondary-text" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-primary-text">{section.title}</h3>
                  {section.subtitle && (
                    <p className="text-sm text-muted-text">{section.subtitle}</p>
                  )}
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-text">
                    <span className="capitalize">{section.section_type.replace(/_/g, " ")}</span>
                    <span>•</span>
                    <span>Priority: {section.priority}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={section.status === "active"}
                    onCheckedChange={() => handleToggleStatus(section)}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-text hover:text-primary-text">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                     <DropdownMenuContent align="end" className="bg-surface border-primary/20">
                       <DropdownMenuItem onClick={() => openEditDialog(section)} className="text-primary-text hover:bg-surface">
                         <Edit className="mr-2 size-4" /> Edit
                       </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => setPreviewSection(section)} className="text-primary-text hover:bg-surface">
                         <Eye className="mr-2 size-4" /> Preview
                       </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => handleToggleStatus(section)} className="text-primary-text hover:bg-surface">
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
          <EmptyState
            icon={Layout}
            title="No sections yet"
            description="Create your first homepage section to get started."
            action={
              <Button
                onClick={() => {
                  resetForm();
                  setCreateDialogOpen(true);
                }}
                className="bg-gradient-to-r from-primary to-secondary hover:from-primary hover:to-secondary"
              >
                <Plus className="mr-2 size-4" /> Add Section
              </Button>
            }
          />
        )}
      </motion.div>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-background border-primary/20 text-primary-text max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Homepage Section</DialogTitle>
            <DialogDescription className="text-muted-text">
              Create a new section for the homepage
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Section Type</label>
              <Select
                value={formData.section_type}
                onValueChange={(value) => setFormData({ ...formData, section_type: value as HomepageSection["section_type"] })}
              >
                <SelectTrigger className="border-primary/20 bg-surface text-primary-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface border-primary/20">
                  {SECTION_TYPES.map((type) => {
                    const Icon = type.icon;
                    return (
                      <SelectItem key={type.value} value={type.value} className="text-primary-text hover:bg-surface">
                        <div className="flex items-center gap-2">
                          <Icon className="size-4" />
                          {type.label}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Section title"
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtitle (Optional)</label>
              <Input
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="Section subtitle"
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} className="border-primary/20 bg-surface text-primary-text hover:bg-surface">
              Cancel
            </Button>
            <Button onClick={handleCreate} className="bg-cyan-600 hover:bg-cyan-700">
              <Save className="mr-2 size-4" /> Create Section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-background border-primary/20 text-primary-text max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Homepage Section</DialogTitle>
            <DialogDescription className="text-muted-text">
              Update the section configuration
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Section Type</label>
              <Select
                value={formData.section_type}
                onValueChange={(value) => setFormData({ ...formData, section_type: value as HomepageSection["section_type"] })}
              >
                <SelectTrigger className="border-primary/20 bg-surface text-primary-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface border-primary/20">
                  {SECTION_TYPES.map((type) => {
                    const Icon = type.icon;
                    return (
                      <SelectItem key={type.value} value={type.value} className="text-primary-text hover:bg-surface">
                        <div className="flex items-center gap-2">
                          <Icon className="size-4" />
                          {type.label}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Section title"
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Subtitle (Optional)</label>
              <Input
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="Section subtitle"
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                className="border-primary/20 bg-surface text-primary-text placeholder:text-muted-text"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="border-primary/20 bg-surface text-primary-text hover:bg-surface">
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
        <AlertDialogContent className="bg-background border-primary/20 text-primary-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-text">
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-primary/20 bg-surface text-primary-text hover:bg-surface">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-cyan-600 hover:bg-cyan-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ConfirmDialogComponent />

      <Dialog open={!!previewSection} onOpenChange={() => setPreviewSection(null)}>
        <DialogContent className="bg-background border-primary/20 text-primary-text max-w-lg">
          <DialogHeader>
            <DialogTitle>Section Preview</DialogTitle>
            <DialogDescription className="text-muted-text">
              {previewSection?.title}
            </DialogDescription>
          </DialogHeader>
          {previewSection && (
            <div className="space-y-4">
              <div className="rounded-lg border border-primary/20 bg-surface p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20">
                    {(() => {
                      const section = SECTION_TYPES.find(s => s.value === previewSection.section_type);
                      const Icon = section ? section.icon : Layout;
                      return <Icon className="size-5 text-secondary-text" />;
                    })()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-text">{previewSection.title}</h3>
                    {previewSection.subtitle && (
                      <p className="text-sm text-muted-text">{previewSection.subtitle}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-text">
                  <span className="capitalize">{previewSection.section_type.replace(/_/g, " ")}</span>
                  <span>•</span>
                  <span>Priority: {previewSection.priority}</span>
                  <span>•</span>
                  <Badge className={previewSection.status === "active" ? "bg-cyan-500/20 text-cyan-400" : "bg-surface text-muted-text"}>
                    {previewSection.status}
                  </Badge>
                </div>
                {previewSection.content_config && Object.keys(previewSection.content_config).length > 0 && (
                  <div className="mt-3 p-3 rounded-lg bg-surface border border-primary/15">
                    <p className="text-xs text-muted-text uppercase tracking-wider mb-2">Content Config</p>
                    <pre className="text-xs text-primary-text whitespace-pre-wrap overflow-x-auto scrollbar-hidden">
                      {JSON.stringify(previewSection.content_config, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { cn } from "@/lib/utils";

