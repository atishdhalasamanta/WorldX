"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { supabase } from "@/lib/supabase/client";
import { getBanners, createBanner, updateBanner, deleteBanner, toggleBannerStatus, getBannerStats, type Banner } from "../actions/banners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
   Plus,
   MoreVertical,
   Trash2,
   Edit,
   Eye,
   EyeOff,
   Image as ImageIcon,
   BarChart3,
   Calendar,
   Save,
   Clock,
   CheckCircle,
   XCircle,
   AlertCircle,
} from "lucide-react";

const BANNER_POSITIONS = [
  { value: "hero", label: "Hero" },
  { value: "sidebar", label: "Sidebar" },
  { value: "footer", label: "Footer" },
  { value: "modal", label: "Modal" },
] as const;

const BANNER_STATUS = {
  active: { label: "Active", icon: CheckCircle, color: "green" },
  inactive: { label: "Inactive", icon: XCircle, color: "cyan" },
  scheduled: { label: "Scheduled", icon: Clock, color: "blue" },
  expired: { label: "Expired", icon: AlertCircle, color: "violet" },
} as const;

const getStatusBadge = (status: keyof typeof BANNER_STATUS) => {
  const config = BANNER_STATUS[status];
  const Icon = config.icon;
  return (
    <div className={`flex items-center gap-1.5 rounded-full bg-${config.color}-500/20 px-2.5 py-1 text-${config.color}-400`}>
      <Icon className="size-3" />
      <span className="text-xs font-medium">{config.label}</span>
    </div>
  );
};

export default function BannerManagerPage() {
   interface BannerStats {
    active: number;
    inactive: number;
    scheduled: number;
    expired: number;
    total: number;
  }

  const [banners, setBanners] = useState<Banner[]>([]);
  const [stats, setStats] = useState<BannerStats>({ active: 0, inactive: 0, scheduled: 0, expired: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<keyof typeof BANNER_STATUS | "all">("all");
  const [positionFilter, setPositionFilter] = useState<"all" | typeof BANNER_POSITIONS[number]["value"]>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);
  const { toast } = useToast();
  const { Dialog: ConfirmDialogComponent } = useConfirmDialog();

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    image_url: "",
    link_url: "",
    link_type: "external" as "internal" | "external",
    position: "hero" as (typeof BANNER_POSITIONS)[number]["value"],
    status: "inactive" as "active" | "inactive" | "scheduled",
    start_date: "",
    end_date: "",
    priority: 0,
  });

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const [bannersData, statsData] = await Promise.all([
          getBanners({
            status: statusFilter === "all" ? undefined : statusFilter,
            position: positionFilter === "all" ? undefined : positionFilter,
          }),
          getBannerStats(),
        ]);
        setBanners(bannersData);
        setStats(statsData);
      } catch (err) {
        console.error("Failed to load banners:", err);
        toast({ title: "Error", description: "Failed to load banners", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchBanners();

    // Set up real-time subscription
    const channel = supabase
      .channel('banners-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'banners' }, () => {
        fetchBanners();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
   }, [statusFilter, positionFilter, toast]);

  const handleCreate = async () => {
    try {
      await createBanner(formData);
      toast({ title: "Success", description: "Banner created successfully" });
      setCreateDialogOpen(false);
      resetForm();
    } catch (err) {
      console.error("Failed to create banner:", err);
      toast({ title: "Error", description: "Failed to create banner", variant: "destructive" });
    }
  };

  const handleUpdate = async () => {
    if (!editingBanner) return;
    
    try {
      await updateBanner(editingBanner.id, formData);
      toast({ title: "Success", description: "Banner updated successfully" });
      setEditDialogOpen(false);
      setEditingBanner(null);
      resetForm();
    } catch (err) {
      console.error("Failed to update banner:", err);
      toast({ title: "Error", description: "Failed to update banner", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    
    try {
      await deleteBanner(deleteTarget.id);
      toast({ title: "Success", description: "Banner deleted successfully" });
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Failed to delete banner:", err);
      toast({ title: "Error", description: "Failed to delete banner", variant: "destructive" });
    }
  };

  const handleToggleStatus = async (banner: Banner) => {
    try {
      const newStatus = banner.status === "active" ? "inactive" : "active";
      await toggleBannerStatus(banner.id, newStatus);
      toast({ title: "Success", description: `Banner ${newStatus === "active" ? "activated" : "deactivated"}` });
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast({ title: "Error", description: "Failed to toggle status", variant: "destructive" });
    }
  };

  const openEditDialog = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      description: banner.description || "",
      image_url: banner.image_url || "",
      link_url: banner.link_url || "",
      link_type: banner.link_type || "external",
      position: banner.position,
      status: banner.status === "scheduled" || banner.status === "expired" ? "inactive" : banner.status,
      start_date: banner.start_date ? banner.start_date.split("T")[0] : "",
      end_date: banner.end_date ? banner.end_date.split("T")[0] : "",
      priority: banner.priority,
    });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      image_url: "",
      link_url: "",
      link_type: "external",
      position: "hero",
      status: "inactive",
      start_date: "",
      end_date: "",
      priority: 0,
    });
  };


  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Promotional Banners"
        description="Curate hero banners, promotional placement schedules, and carousel priority campaigns."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Banners" },
        ]}
        actions={
          <div className="flex items-center gap-3">
            <div className="flex gap-2">
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-center">
                <p className="text-[10px] text-cyan-400 uppercase font-semibold">Active</p>
                <p className="text-sm font-bold text-cyan-200">{stats.active || 0}</p>
              </div>
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-center">
                <p className="text-[10px] text-blue-400 uppercase font-semibold">Scheduled</p>
                <p className="text-sm font-bold text-blue-200">{stats.scheduled || 0}</p>
              </div>
            </div>
            <Button
              onClick={() => {
                resetForm();
                setCreateDialogOpen(true);
              }}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/40"
            >
              <Plus className="mr-2 size-4" /> Add Banner
            </Button>
          </div>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-1 items-center gap-3 flex-wrap">
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}>
            <SelectTrigger className="w-[140px] border-violet-500/20 bg-violet-950/40 text-tx-primary">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#0d1117] border-violet-500/20">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
          <Select value={positionFilter} onValueChange={(value) => setPositionFilter(value as typeof positionFilter)}>
            <SelectTrigger className="w-[140px] border-violet-500/20 bg-violet-950/40 text-tx-primary">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#0d1117] border-violet-500/20">
              <SelectItem value="all">All Positions</SelectItem>
              {BANNER_POSITIONS.map((pos) => (
                <SelectItem key={pos.value} value={pos.value}>{pos.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl border border-violet-500/20 bg-violet-950/40" />
          ))
        ) : banners.length > 0 ? (
          banners.map((banner, index) => (
            <motion.div
              key={banner.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="group relative overflow-hidden rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.03] transition-all hover:bg-[#0f021a]/[0.06]"
            >
              {banner.image_url && (
                <div className="relative h-32 overflow-hidden">
                   <SafeImage fill src={banner.image_url} alt={banner.title} className="object-cover transition-transform group-hover:scale-105" sizes="(max-width: 768px) 100vw, 50vw" />
                  <div className="absolute top-2 right-2">
                    {getStatusBadge(banner.status)}
                  </div>
                </div>
              )}
              <div className="p-4">
                <h3 className="font-semibold text-tx-heading">{banner.title}</h3>
                {banner.description && (
                  <p className="mt-1 text-sm text-violet-300/70 line-clamp-2">{banner.description}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-violet-300/50">
                  <span className="capitalize">{banner.position}</span>
                  {banner.start_date && (
                    <>
                      <span>•</span>
                      <span>Start: {new Date(banner.start_date).toLocaleDateString()}</span>
                    </>
                  )}
                  {banner.end_date && (
                    <>
                      <span>•</span>
                      <span>End: {new Date(banner.end_date).toLocaleDateString()}</span>
                    </>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-violet-300/50">
                    {banner.click_count > 0 && (
                      <span className="flex items-center gap-1">
                        <BarChart3 className="size-3" />
                        {banner.click_count} clicks
                      </span>
                    )}
                    {banner.impression_count > 0 && (
                      <span className="flex items-center gap-1">
                        <Eye className="size-3" />
                        {banner.impression_count} views
                      </span>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-300/70 hover:text-tx-hover">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-[#0d1117] border-violet-500/20">
                      <DropdownMenuItem onClick={() => openEditDialog(banner)} className="text-tx-primary hover:bg-violet-950/30">
                        <Edit className="mr-2 size-4" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleStatus(banner)} className="text-tx-primary hover:bg-violet-950/30">
                        {banner.status === "active" ? (
                          <><EyeOff className="mr-2 size-4" /> Deactivate</>
                        ) : (
                          <><Eye className="mr-2 size-4" /> Activate</>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setDeleteTarget(banner); setDeleteDialogOpen(true); }} className="text-cyan-400 hover:bg-cyan-500/10">
                        <Trash2 className="mr-2 size-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full">
            <EmptyState
              icon={ImageIcon}
              title="No banners yet"
              description="Create your first banner to promote content."
              action={
                <Button
                  onClick={() => {
                    resetForm();
                    setCreateDialogOpen(true);
                  }}
                  className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700"
                >
                  <Plus className="mr-2 size-4" /> Add Banner
                </Button>
              }
            />
          </div>
        )}
      </motion.div>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-lg max-h-[90vh] overflow-y-auto scrollbar-hidden">
          <DialogHeader>
            <DialogTitle>Add Banner</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              Create a new promotional banner
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Banner title"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Banner description"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Image URL</label>
              <Input
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://example.com/banner.jpg"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Link URL (Optional)</label>
              <Input
                value={formData.link_url}
                onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                placeholder="https://example.com"
                className="border-violet-500/20 bg-violet-950/40 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Position</label>
              <Select
                value={formData.position}
                onValueChange={(value) => setFormData({ ...formData, position: value as typeof formData.position })}
              >
                <SelectTrigger className="border-violet-500/20 bg-violet-950/40 text-tx-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0d1117] border-violet-500/20">
                  {BANNER_POSITIONS.map((pos) => (
                    <SelectItem key={pos.value} value={pos.value}>{pos.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value as typeof formData.status })}
              >
                <SelectTrigger className="border-violet-500/20 bg-violet-950/40 text-tx-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0d1117] border-violet-500/20">
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formData.status === "scheduled" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="size-4" />
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="border-violet-500/20 bg-violet-950/40 text-tx-primary"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="size-4" />
                    End Date (Optional)
                  </label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="border-violet-500/20 bg-violet-950/40 text-tx-primary"
                  />
                </div>
              </>
            )}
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
              <Save className="mr-2 size-4" /> Create Banner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modernized Edit Banner Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-xl max-h-[90vh] overflow-y-auto scrollbar-hidden shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
                <Edit className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  Edit Promotional Banner
                </DialogTitle>
                <DialogDescription className="text-violet-300/60 text-xs">
                  Update promotional placements, target click URLs, and schedule parameters
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Live Banner Preview */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-cyan-300 uppercase tracking-wider block">
                Live Banner Preview
              </label>
              <div className="relative aspect-[21/9] w-full overflow-hidden rounded-xl border border-violet-500/30 bg-[#050818] shadow-lg group">
                {formData.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formData.image_url}
                    alt={formData.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-violet-400/40">
                    <ImageIcon className="size-8 mb-1 opacity-50" />
                    <span className="text-xs">No image URL specified</span>
                  </div>
                )}
                {formData.title && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3">
                    <span className="text-xs font-bold text-white drop-shadow truncate">
                      {formData.title}
                    </span>
                    {formData.description && (
                      <span className="text-[10px] text-white/70 line-clamp-1">
                        {formData.description}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-violet-200">
                Banner Headline <span className="text-cyan-400">*</span>
              </label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. New Album Streaming Now"
                className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-violet-200">Description / Subtitle</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional call to action description..."
                className="rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400 resize-none"
                rows={2}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-violet-200">
                Image Source URL <span className="text-cyan-400">*</span>
              </label>
              <Input
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://..."
                className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-violet-200">Click Redirect URL</label>
              <Input
                value={formData.link_url}
                onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                placeholder="/albums/exclusive-drop or https://..."
                className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-violet-200">Placement Slot</label>
                <Select
                  value={formData.position}
                  onValueChange={(value) => setFormData({ ...formData, position: value as typeof formData.position })}
                >
                  <SelectTrigger className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 focus:border-cyan-400">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#090e24] border-violet-500/20 text-slate-100">
                    {BANNER_POSITIONS.map((pos) => (
                      <SelectItem key={pos.value} value={pos.value}>{pos.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-violet-200">Delivery Status</label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as typeof formData.status })}
                >
                  <SelectTrigger className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 focus:border-cyan-400">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#090e24] border-violet-500/20 text-slate-100">
                    <SelectItem value="active">Active (Visible)</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="scheduled">Scheduled by Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formData.status === "scheduled" && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-3">
                <div className="space-y-1">
                  <label className="text-xs text-violet-200 flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-cyan-400" />
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="h-9 rounded-lg border-violet-500/25 bg-violet-950/40 text-xs text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-violet-200 flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-cyan-400" />
                    End Date
                  </label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="h-9 rounded-lg border-violet-500/25 bg-violet-950/40 text-xs text-slate-100"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-violet-200">Display Priority (Rank)</label>
              <Input
                type="number"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                className="h-10 max-w-xs rounded-xl border-violet-500/25 bg-violet-950/30 text-xs text-slate-100 placeholder:text-violet-400/40"
              />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-violet-500/20 gap-2">
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              className="h-10 rounded-xl border-violet-500/20 bg-violet-950/40 text-xs font-semibold text-violet-200 hover:bg-violet-900/40 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdate}
              className="h-10 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-violet-500"
            >
              <Save className="mr-1.5 size-4" /> Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Banner</AlertDialogTitle>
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

      <ConfirmDialogComponent />
    </div>
  );
}
