/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getUsers, banUser, unbanUser, suspendUser, unsuspendUser, deleteUser, getUserStats, updateUserProfile } from "../actions/users";
import { getUserListeningHistory } from "../actions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  MoreVertical,
  Eye,
  Edit3,
  Ban,
  UserX,
  Trash2,
  KeyRound,
  Music2,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle,
  XCircle,
  UserPlus,
} from "lucide-react";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminSection } from "../components/AdminSection";
import { AdminEmptyState } from "../components/AdminEmptyState";

const ITEMS_PER_PAGE = 10;

interface UserProfile {
  id: string;
  full_name?: string | null;
  email?: string | null;
  role?: string | null;
  status?: string | null;
  banned_reason?: string | null;
  is_online?: boolean;
  created_at?: string;
  avatar_url?: string | null;
  clerk_user_id?: string | null;
  phone?: string | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [viewProfileOpen, setViewProfileOpen] = useState(false);
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [listeningHistory, setListeningHistory] = useState<Record<string,  any>[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<UserProfile | null>(null);
  const [banReason, setBanReason] = useState("");
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendUntil, setSuspendUntil] = useState("");
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({ full_name: "", email: "", role: "user", status: "active" });
  const [editSaving, setEditSaving] = useState(false);
  const [stats, setStats] = useState<Record<string,  any>>({});
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "banned" | "suspended">("all");
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersData, statsData] = await Promise.all([
           getUsers({ status: statusFilter === "all" ? undefined : statusFilter === "suspended" ? "inactive" : statusFilter }),
           getUserStats(),
          ]);
        setUsers(usersData);
        setStats(statsData);
      } catch (err) {
        console.error("Failed to load users:", err);
        toast({ title: "Error", description: "Failed to load users", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up real-time subscription for profiles table
    const profilesChannel = supabase
      .channel('profiles-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchData();
      })
      .subscribe();

    // Set up real-time subscription for user_presence table (critical for online/offline status)
    const presenceChannel = supabase
      .channel('user-presence-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_presence' }, () => {
        console.log("[Admin Users] User presence changed, refreshing data");
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(profilesChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [statusFilter, toast]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase()) ||
      user.clerk_user_id?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [search]);

function openViewProfile(user: UserProfile) {
    setSelectedUser(user);
    setViewProfileOpen(true);
  }

  function openEditUser(user: UserProfile) {
    setSelectedUser(user);
    setEditForm({
      full_name: user.full_name || "",
      email: user.email || "",
      role: user.role || "user",
      status: user.status || "active",
    });
    setEditUserOpen(true);
  }

  async function handleEditUser() {
    if (!selectedUser) return;
    setEditSaving(true);
    try {
      const res = await updateUserProfile(selectedUser.id, {
        full_name: editForm.full_name,
        email: editForm.email,
        role: (editForm.role as "user" | "admin") || "user",
        status: (editForm.status as "active" | "inactive" | "banned" | "none") || "active",
      });

      if (res.success && res.data) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id
              ? {
                  ...u,
                  full_name: res.data.full_name,
                  email: res.data.email,
                  role: res.data.role,
                  status: res.data.status,
                }
              : u
          )
        );
        toast({
          title: "User Profile Updated",
          description: `Account for ${editForm.full_name || editForm.email} updated in Supabase.`,
        });
        setEditUserOpen(false);
      } else {
        toast({
          title: "Update Failed",
          description: res.error || "Could not save user changes",
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update user",
        variant: "destructive",
      });
    } finally {
      setEditSaving(false);
    }
  }

  function openBanConfirm(user: UserProfile) {
    setActionTarget(user);
    setBanReason(user.banned_reason || "");
    setBanDialogOpen(true);
  }

  async function handleBan() {
    if (!actionTarget || !banReason.trim()) return;
    try {
      if (actionTarget.status === "banned") {
        await unbanUser(actionTarget.id);
        setUsers((prev) => prev.map((u) => (u.id === actionTarget.id ? { ...u, status: "active" } : u)));
        toast({ title: "User unbanned", description: "User has been unbanned." });
      } else {
        await banUser(actionTarget.id);
        setUsers((prev) => prev.map((u) => (u.id === actionTarget.id ? { ...u, status: "banned" } : u)));
        toast({ title: "User banned", description: "User has been banned." });
      }
      setBanDialogOpen(false);
      setActionTarget(null);
      setBanReason("");
    } catch (err) {
      console.error("Failed to ban/unban user:", err);
      toast({ title: "Error", description: "Failed to ban/unban user", variant: "destructive" });
    }
  }

  function openSuspendDialog(user: UserProfile) {
    setActionTarget(user);
    setSuspendReason("");
    setSuspendUntil("");
    setSuspendDialogOpen(true);
  }

  async function handleSuspend() {
    if (!actionTarget || !suspendReason.trim()) return;
    try {
      if (actionTarget.status === "inactive") {
        await unsuspendUser(actionTarget.id);
        setUsers((prev) => prev.map((u) => (u.id === actionTarget.id ? { ...u, status: "active" } : u)));
        toast({ title: "User unsuspended", description: "User has been unsuspended." });
      } else {
        await suspendUser(actionTarget.id);
        setUsers((prev) => prev.map((u) => (u.id === actionTarget.id ? { ...u, status: "inactive" } : u)));
        toast({ title: "User suspended", description: "User has been suspended." });
      }
      setSuspendDialogOpen(false);
      setActionTarget(null);
      setSuspendReason("");
      setSuspendUntil("");
    } catch (err) {
      console.error("Failed to suspend/unsuspend user:", err);
      toast({ title: "Error", description: "Failed to suspend/unsuspend user", variant: "destructive" });
    }
  }

  function openDeleteConfirm(user: UserProfile) {
    setActionTarget(user);
    setDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (!actionTarget) return;
    try {
      await deleteUser(actionTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== actionTarget.id));
      toast({ title: "User deleted", description: "User has been deleted successfully." });
      setDeleteDialogOpen(false);
      setActionTarget(null);
    } catch (err) {
      console.error("Failed to delete user:", err);
      toast({ title: "Error", description: "Failed to delete user", variant: "destructive" });
    }
  }

  function openResetPassword(user: UserProfile) {
    setActionTarget(user);
    setResetPasswordOpen(true);
  }

  async function handleResetPassword() {
    if (!actionTarget) return;
    toast({ title: "Info", description: "Password reset not implemented in this version" });
    setResetPasswordOpen(false);
    setActionTarget(null);
  }

  async function openHistory(user: UserProfile) {
    setSelectedUser(user);
    setHistoryOpen(true);
    setHistoryLoading(true);
    const result = await getUserListeningHistory(user.id);
    if (result.success) {
      setListeningHistory(result.data || []);
    }
    setHistoryLoading(false);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="User Management"
        description="Monitor user accounts, roles, access statuses, and listener presence across TuneX."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Users" },
        ]}
      />

      <AdminSection className="!p-0 border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-5 border-b border-cyan-500/15">
          <div className="flex flex-1 items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cyan-400/60" />
              <Input
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border-cyan-500/20 bg-[#090b18] pl-9 pr-8 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500/50"
              />
              {search && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 size-6 -translate-y-1/2 text-slate-400 hover:text-cyan-400"
                  onClick={() => setSearch("")}
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "banned" | "suspended")}
              aria-label="Filter users by status"
              className="border border-cyan-500/20 bg-[#090b18] text-slate-200 text-sm px-3 py-2 rounded-md focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="banned">Banned</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-500/10 px-3.5 py-1.5 border border-emerald-500/20 text-center">
              <p className="text-[11px] font-medium text-emerald-400/80">Active</p>
              <p className="text-base font-bold text-emerald-400">{stats.active || 0}</p>
            </div>
            <div className="rounded-lg bg-rose-500/10 px-3.5 py-1.5 border border-rose-500/20 text-center">
              <p className="text-[11px] font-medium text-rose-400/80">Banned</p>
              <p className="text-base font-bold text-rose-400">{stats.banned || 0}</p>
            </div>
            <div className="rounded-lg bg-amber-500/10 px-3.5 py-1.5 border border-amber-500/20 text-center">
              <p className="text-[11px] font-medium text-amber-400/80">Suspended</p>
              <p className="text-base font-bold text-amber-400">{stats.suspended || 0}</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-cyan-500/10 animate-pulse" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-40 bg-cyan-500/10 rounded animate-pulse" />
                  <div className="h-3 w-64 bg-cyan-500/5 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-cyan-500/15 hover:bg-transparent">
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Avatar</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">User</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Email</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Role</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Presence</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider">Joined Date</TableHead>
                  <TableHead className="text-cyan-400/80 text-xs font-semibold uppercase tracking-wider text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedUsers.length > 0 ? (
                  paginatedUsers.map((user: UserProfile) => (
                    <TableRow key={user.id} className="border-cyan-500/10 hover:bg-cyan-950/20 transition-colors">
                      <TableCell>
                        {user.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={user.avatar_url}
                            alt={user.full_name || "User"}
                            className="size-9 rounded-full object-cover border border-cyan-500/30"
                          />
                        ) : (
                          <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-500/30 text-xs font-bold text-cyan-300">
                            {user.full_name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || "U"}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-100 font-medium">{user.full_name || "Anonymous Listener"}</TableCell>
                      <TableCell className="text-slate-400 text-xs font-mono">{user.email || "No email"}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            user.role === "admin"
                              ? "bg-violet-500/10 text-violet-300 border-violet-500/30 text-xs capitalize"
                              : "bg-slate-800/50 text-slate-300 border-slate-700/50 text-xs capitalize"
                          }
                        >
                          {user.role || "user"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            user.status === "active"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs"
                              : user.status === "banned"
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/30 text-xs"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs"
                          }
                        >
                          {user.status || "active"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            user.is_online
                              ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30 text-xs flex items-center gap-1.5 w-fit"
                              : "bg-slate-800/40 text-slate-400 border-slate-700/40 text-xs flex items-center gap-1.5 w-fit"
                          }
                        >
                          <span className={`size-1.5 rounded-full ${user.is_online ? "bg-cyan-400 animate-pulse" : "bg-slate-500"}`} />
                          {user.is_online ? "Online" : "Offline"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-400 text-xs">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10">
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-[#111A32] border border-cyan-500/25 text-slate-200 shadow-xl shadow-cyan-950/50 min-w-[170px]">
                            <DropdownMenuItem onClick={() => openViewProfile(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              <Eye className="mr-2 size-4 text-cyan-400" /> View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEditUser(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              <Edit3 className="mr-2 size-4 text-cyan-400" /> Edit User
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openBanConfirm(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              {user.status === "banned" ? (
                                <><UserX className="mr-2 size-4 text-emerald-400" /> Unban User</>
                              ) : (
                                <><Ban className="mr-2 size-4 text-rose-400" /> Ban User</>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openSuspendDialog(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              {user.status === "suspended" ? (
                                <><CheckCircle className="mr-2 size-4 text-emerald-400" /> Unsuspend User</>
                              ) : (
                                <><XCircle className="mr-2 size-4 text-amber-400" /> Suspend User</>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openResetPassword(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              <KeyRound className="mr-2 size-4 text-violet-400" /> Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openHistory(user)} className="cursor-pointer hover:bg-cyan-950/40 hover:text-cyan-300">
                              <Music2 className="mr-2 size-4 text-cyan-400" /> Listening History
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteConfirm(user)} className="cursor-pointer text-rose-400 hover:bg-rose-950/20 hover:text-rose-300">
                              <Trash2 className="mr-2 size-4" /> Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <AdminEmptyState
                        icon={<UserPlus className="size-6 text-cyan-400" />}
                        title="No users found"
                        description="Try adjusting your search query or status filter criteria."
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </AdminSection>

      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-slate-400">
          Showing {filteredUsers.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
          {Math.min(currentPage * ITEMS_PER_PAGE, filteredUsers.length)} of {filteredUsers.length} users
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="border-cyan-500/20 bg-[#111A32] text-slate-300 hover:bg-cyan-950/30 hover:text-cyan-300 disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-xs font-medium text-slate-300 px-1">
            {currentPage} / {totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            className="border-cyan-500/20 bg-[#111A32] text-slate-300 hover:bg-cyan-950/30 hover:text-cyan-300 disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* View Profile Dialog */}
      <Dialog open={viewProfileOpen} onOpenChange={setViewProfileOpen}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 max-w-md shadow-2xl shadow-cyan-950/50">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-100">User Profile</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">Platform account metadata and listener state</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-5 pt-2">
              <div className="flex items-center gap-4 p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/20">
                <div className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-lg font-bold text-white shadow-md shadow-cyan-500/30">
                  {selectedUser.full_name?.charAt(0).toUpperCase() || selectedUser.email?.charAt(0).toUpperCase() || "U"}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-100">{selectedUser.full_name || "Unknown User"}</h3>
                  <p className="text-slate-400 text-xs">{selectedUser.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#090b18] border border-cyan-500/15">
                  <p className="text-[10px] text-cyan-400/80 uppercase font-semibold tracking-wider">Status</p>
                  <p className="text-sm font-medium text-slate-200 capitalize mt-0.5">{selectedUser.status || "active"}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#090b18] border border-cyan-500/15">
                  <p className="text-[10px] text-cyan-400/80 uppercase font-semibold tracking-wider">Role</p>
                  <p className="text-sm font-medium text-slate-200 capitalize mt-0.5">{selectedUser.role || "user"}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#090b18] border border-cyan-500/15">
                  <p className="text-[10px] text-cyan-400/80 uppercase font-semibold tracking-wider">Joined</p>
                  <p className="text-sm font-medium text-slate-200 mt-0.5">
                    {selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#090b18] border border-cyan-500/15">
                  <p className="text-[10px] text-cyan-400/80 uppercase font-semibold tracking-wider">Presence</p>
                  <p className="text-sm font-medium text-slate-200 mt-0.5">
                    {selectedUser.is_online ? "Active Now" : "Offline"}
                  </p>
                </div>
                <div className="col-span-2 p-3 rounded-lg bg-[#090b18] border border-cyan-500/15">
                  <p className="text-[10px] text-cyan-400/80 uppercase font-semibold tracking-wider">Internal Reference</p>
                  <p className="text-xs font-mono text-slate-400 break-all mt-0.5">{selectedUser.id}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modernized Futuristic Edit User Dialog */}
      <Dialog open={editUserOpen} onOpenChange={setEditUserOpen}>
        <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-lg shadow-2xl shadow-cyan-950/50 backdrop-blur-2xl rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400">
                <Edit3 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  Edit User Account
                </DialogTitle>
                <DialogDescription className="text-violet-300/60 text-xs">
                  Update profile information, authorization roles, and account access
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 pt-2">
              {/* User preview header */}
              <div className="flex items-center gap-3 p-3 rounded-xl border border-violet-500/20 bg-violet-950/20">
                <div className="relative size-12 rounded-full overflow-hidden border-2 border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-violet-600/30 grid place-items-center shrink-0">
                  {selectedUser.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selectedUser.avatar_url} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="font-bold text-cyan-300 text-sm">
                      {(selectedUser.full_name || selectedUser.email || "U")[0]?.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-white text-sm truncate">
                      {selectedUser.full_name || "Unnamed User"}
                    </p>
                    <Badge variant="outline" className="border-cyan-500/30 bg-cyan-950/30 text-cyan-300 text-[10px] font-mono">
                      {editForm.role || "user"}
                    </Badge>
                  </div>
                  <p className="text-xs text-violet-300/60 font-mono truncate">
                    {selectedUser.email || "No email"}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs text-cyan-300 font-semibold uppercase tracking-wider block mb-1.5">
                  Full Name
                </label>
                <Input
                  value={editForm.full_name || ""}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  placeholder="e.g. John Doe"
                  className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-xs text-cyan-300 font-semibold uppercase tracking-wider block mb-1.5">
                  Email Address
                </label>
                <Input
                  type="email"
                  value={editForm.email || ""}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="name@example.com"
                  className="h-10 rounded-xl border-violet-500/25 bg-violet-950/30 text-slate-100 placeholder:text-violet-400/40 focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-violet-300 font-semibold uppercase tracking-wider block mb-1.5">
                    Account Role
                  </label>
                  <select
                    value={editForm.role || "user"}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    aria-label="User role"
                    className="w-full h-10 rounded-xl border border-violet-500/25 bg-violet-950/30 px-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="user" className="bg-[#080d22]">Standard User</option>
                    <option value="admin" className="bg-[#080d22]">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-violet-300 font-semibold uppercase tracking-wider block mb-1.5">
                    Account Status
                  </label>
                  <select
                    value={editForm.status || "active"}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    aria-label="User status"
                    className="w-full h-10 rounded-xl border border-violet-500/25 bg-violet-950/30 px-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="active" className="bg-[#080d22]">Active</option>
                    <option value="inactive" className="bg-[#080d22]">Suspended / Inactive</option>
                    <option value="banned" className="bg-[#080d22]">Banned</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-violet-500/20">
                <Button
                  variant="outline"
                  onClick={() => setEditUserOpen(false)}
                  disabled={editSaving}
                  className="h-10 rounded-xl border-violet-500/20 bg-violet-950/40 text-xs font-semibold text-violet-200 hover:bg-violet-900/40 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleEditUser}
                  disabled={editSaving}
                  className="h-10 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-violet-500"
                >
                  {editSaving ? (
                    <>
                      <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white mr-1.5 align-middle" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Ban / Unban Dialog */}
      <AlertDialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold">
              {actionTarget?.status === "banned" ? "Unban User Account" : "Ban User Account"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              {actionTarget?.status === "banned"
                ? `Are you sure you want to unban ${actionTarget?.full_name || "this user"}? They will regain full streaming access.`
                : `Are you sure you want to ban ${actionTarget?.full_name || "this user"}? Their session will be revoked immediately.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {actionTarget?.status !== "banned" && (
            <div className="space-y-2 py-2">
              <label className="text-xs font-medium text-cyan-400/90">Reason for Ban</label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Specify violation or justification..."
                className="w-full rounded-md border border-cyan-500/20 bg-[#090b18] p-2.5 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500 min-h-[80px]"
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBan}
              disabled={actionTarget?.status !== "banned" && !banReason.trim()}
              className={actionTarget?.status === "banned" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "bg-rose-600 hover:bg-rose-500 text-white"}
            >
              {actionTarget?.status === "banned" ? "Confirm Unban" : "Confirm Ban"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend / Unsuspend Dialog */}
      <AlertDialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold">
              {actionTarget?.status === "inactive" ? "Unsuspend User Account" : "Suspend User Account"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              {actionTarget?.status === "inactive"
                ? `Restore access for ${actionTarget?.full_name || "this user"} immediately.`
                : `Temporarily restrict ${actionTarget?.full_name || "this user"} until a specified date.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {actionTarget?.status !== "inactive" && (
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-cyan-400/90">Suspension Reason</label>
                <textarea
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Specify reason for temporary restriction..."
                  className="w-full rounded-md border border-cyan-500/20 bg-[#090b18] p-2.5 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500 min-h-[70px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-cyan-400/90">Suspend Until</label>
                <Input
                  type="datetime-local"
                  value={suspendUntil}
                  onChange={(e) => setSuspendUntil(e.target.value)}
                  className="border-cyan-500/20 bg-[#090b18] text-slate-100 focus-visible:ring-cyan-500"
                />
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSuspend}
              disabled={actionTarget?.status !== "inactive" && (!suspendReason.trim() || !suspendUntil)}
              className={actionTarget?.status === "inactive" ? "bg-cyan-600 hover:bg-cyan-500 text-white" : "bg-amber-600 hover:bg-amber-500 text-white"}
            >
              {actionTarget?.status === "inactive" ? "Unsuspend" : "Suspend User"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-rose-400">Delete User Account</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              Are you sure you want to permanently delete <strong className="text-slate-200">{actionTarget?.full_name || "this user"}</strong>? This operation will remove profile data and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-500 text-white font-medium">
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Password Dialog */}
      <AlertDialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
        <AlertDialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold">Reset Password</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-sm">
              Generate password reset dispatch for <strong className="text-slate-200">{actionTarget?.full_name || "this user"}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyan-500/20 bg-transparent text-slate-300 hover:bg-cyan-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetPassword} className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white">
              Dispatch Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Listening History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="bg-[#111A32] border-cyan-500/25 text-slate-100 max-w-2xl max-h-[80vh] overflow-y-auto scrollbar-hidden shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Music2 className="size-5 text-cyan-400" />
              Listening History
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              {selectedUser?.full_name ? `${selectedUser.full_name}'s recent playback events` : "Recent playback stream logs"}
            </DialogDescription>
          </DialogHeader>
          {historyLoading ? (
            <div className="space-y-3 py-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full bg-cyan-500/10 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5 py-2">
              {listeningHistory.length > 0 ? (
                listeningHistory.map((item: Record<string, any>, index: number) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                    className="flex items-center gap-3.5 rounded-xl border border-cyan-500/15 bg-[#090b18] p-3 hover:border-cyan-500/30 transition-colors"
                  >
                    {item.song?.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.song.cover_url}
                        alt={item.song.title}
                        className="size-11 rounded-lg object-cover border border-cyan-500/20"
                      />
                    ) : (
                      <div className="flex size-11 items-center justify-center rounded-lg bg-cyan-950/40 border border-cyan-500/20 text-cyan-400">
                        <Music2 className="size-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">{item.song?.title || "Unknown Song"}</p>
                      <p className="text-xs text-slate-400 truncate">{item.song?.artist || "Unknown Artist"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-cyan-400/80 font-mono">
                        {new Date(item.played_at).toLocaleDateString()}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {new Date(item.played_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="py-12 text-center">
                  <Music2 className="size-10 mx-auto text-slate-600 mb-2 opacity-50" />
                  <p className="text-sm text-slate-400">No playback history recorded for this user yet.</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

