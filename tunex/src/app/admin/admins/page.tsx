"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { getAllAdmins } from "../actions";
import { approveAdminWithSecretCode, rejectAdminWithEmail, getAdminActivity, getSecretCodes, type ActivityLog } from "../actions/admin-pages";
import { type AdminAccount } from "@/lib/admin-approval/types";

interface SecretCode {
  id: string;
  admin_email: string;
  code: string;
  created_at: string;
  expires_at: string;
  is_used: boolean;
}
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminEmptyState } from "../components/AdminEmptyState";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle,
  XCircle,
  Eye,
  Copy,
  Check,
  Activity,
} from "lucide-react";

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [secretCodes, setSecretCodes] = useState<SecretCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewAdmin, setViewAdmin] = useState<AdminAccount | null>(null);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activityData, setActivityData] = useState<ActivityLog[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<AdminAccount | null>(null);
  const [secretCodeDisplay, setSecretCodeDisplay] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([
      getAllAdmins(),
      getSecretCodes(),
    ])
      .then(([adminsResult, secretCodesResult]) => {
        if (adminsResult.success) {
          setAdmins(adminsResult.data || []);
        }
        if (secretCodesResult.success) {
          setSecretCodes(secretCodesResult.data || []);
        }
      })
      .catch((err) => {
        console.error("Failed to load admins:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const pendingAdmins = admins.filter((a) => a.status === "pending");
  const approvedAdmins = admins.filter((a) => a.status === "approved");

  async function handleApprove(id: string) {
    const result = await approveAdminWithSecretCode(id);
    if (result.success) {
      setAdmins((prev) =>
        prev.map((admin) => (admin.id === id ? { ...admin, status: "approved" } : admin))
      );
      toast({
        title: "Admin approved",
        description: "Approval email and secret code have been sent to the admin.",
      });
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  function openRejectDialog(admin: AdminAccount) {
    setRejectTarget(admin);
    setRejectDialogOpen(true);
  }

  async function handleReject() {
    if (!rejectTarget) return;
    const result = await rejectAdminWithEmail(rejectTarget.id);
    if (result.success) {
      setAdmins((prev) =>
        prev.map((admin) => (admin.id === rejectTarget.id ? { ...admin, status: "rejected" } : admin))
      );
      toast({ title: "Admin rejected", description: "Rejection email has been sent." });
      setRejectDialogOpen(false);
      setRejectTarget(null);
    } else {
      toast({ title: "Error", description: result.error, variant: "destructive" });
    }
  }

  async function openActivity(admin: AdminAccount) {
    setViewAdmin(admin);
    setActivityOpen(true);
    setActivityLoading(true);
    const result = await getAdminActivity(admin.id);
    if (result.success) {
      setActivityData(result.data || []);
    }
    setActivityLoading(false);
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  function formatDate(date: string | null) {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString();
  }

  function formatDateTime(date: string | null) {
    if (!date) return "N/A";
    return new Date(date).toLocaleString();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Admin Management"
        description="Review admin registration requests, authorized credentials, secret codes, and security logs."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Admins" },
        ]}
      />

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="bg-[#111A32]/90 border border-cyan-500/20 p-1 rounded-xl">
          <TabsTrigger value="pending" className="text-slate-300 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg text-xs">
            Pending Requests
            {pendingAdmins.length > 0 && (
              <Badge className="ml-2 bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">{pendingAdmins.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved" className="text-slate-300 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg text-xs">
            Approved Admins
          </TabsTrigger>
          <TabsTrigger value="secret-codes" className="text-slate-300 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg text-xs">
            Secret Codes
          </TabsTrigger>
          <TabsTrigger value="activity" className="text-slate-300 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-lg text-xs">
            Admin Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md overflow-hidden shadow-xl">
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-cyan-950/20" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-cyan-500/15 hover:bg-transparent">
                    <TableHead className="text-cyan-300/80">Name</TableHead>
                    <TableHead className="text-cyan-300/80">Email</TableHead>
                    <TableHead className="text-cyan-300/80">Organization</TableHead>
                    <TableHead className="text-cyan-300/80">Registration Date</TableHead>
                    <TableHead className="text-cyan-300/80">Status</TableHead>
                    <TableHead className="text-cyan-300/80 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingAdmins.length > 0 ? (
                    pendingAdmins.map((admin: AdminAccount) => (
                      <TableRow key={admin.id} className="border-cyan-500/10 hover:bg-cyan-950/20 transition-colors">
                        <TableCell className="text-slate-100 font-medium">{admin.full_name}</TableCell>
                        <TableCell className="text-slate-300 text-xs font-mono">{admin.email}</TableCell>
                        <TableCell className="text-slate-400 text-xs">{admin.organization || "N/A"}</TableCell>
                        <TableCell className="text-slate-400 text-xs font-mono">
                          {formatDate(admin.created_at)}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30">Pending</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleApprove(admin.id)}
                              className="h-8 w-8 text-emerald-400 hover:bg-emerald-500/10"
                              title="Approve Admin"
                            >
                              <CheckCircle className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openRejectDialog(admin)}
                              className="h-8 w-8 text-rose-400 hover:bg-rose-500/10"
                              title="Reject Admin"
                            >
                              <XCircle className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="p-0">
                        <AdminEmptyState
                          icon={<CheckCircle className="size-8 text-emerald-400" />}
                          title="No pending requests"
                          description="All administrative registration applications have been reviewed."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="approved" className="mt-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md overflow-hidden shadow-xl">
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-cyan-950/20" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-cyan-500/15 hover:bg-transparent">
                    <TableHead className="text-cyan-300/80">Name</TableHead>
                    <TableHead className="text-cyan-300/80">Email</TableHead>
                    <TableHead className="text-cyan-300/80">Admin Code</TableHead>
                    <TableHead className="text-cyan-300/80">Role</TableHead>
                    <TableHead className="text-cyan-300/80">Last Login</TableHead>
                    <TableHead className="text-cyan-300/80 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvedAdmins.length > 0 ? (
                    approvedAdmins.map((admin: AdminAccount) => (
                      <TableRow key={admin.id} className="border-cyan-500/10 hover:bg-cyan-950/20 transition-colors">
                        <TableCell className="text-slate-100 font-medium">{admin.full_name}</TableCell>
                        <TableCell className="text-slate-300 text-xs font-mono">{admin.email}</TableCell>
                        <TableCell className="text-cyan-300/90 font-mono text-xs">
                          {admin.admin_code || "N/A"}
                        </TableCell>
                        <TableCell className="text-slate-300 capitalize text-xs">{admin.role}</TableCell>
                        <TableCell className="text-slate-400 text-xs font-mono">
                          {formatDateTime(admin.last_login_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openActivity(admin)}
                              className="h-8 w-8 text-cyan-400 hover:bg-cyan-950/30"
                              title="View Activity"
                            >
                              <Activity className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setViewAdmin(admin)}
                              className="h-8 w-8 text-slate-300 hover:bg-cyan-950/30"
                              title="Admin Details"
                            >
                              <Eye className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="p-0">
                        <AdminEmptyState
                          icon={<CheckCircle className="size-8 text-cyan-400" />}
                          title="No approved admins found"
                          description="Active administrators with approved credentials will appear here."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="secret-codes" className="mt-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md overflow-hidden shadow-xl">
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-cyan-950/20" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-cyan-500/15 hover:bg-transparent">
                    <TableHead className="text-cyan-300/80">Admin Email</TableHead>
                    <TableHead className="text-cyan-300/80">Secret Code</TableHead>
                    <TableHead className="text-cyan-300/80">Created</TableHead>
                    <TableHead className="text-cyan-300/80">Expires</TableHead>
                    <TableHead className="text-cyan-300/80">Status</TableHead>
                    <TableHead className="text-right text-cyan-300/80">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {secretCodes.length > 0 ? (
                    secretCodes.map((code) => (
                      <TableRow key={code.id} className="border-cyan-500/10 hover:bg-cyan-950/20 transition-colors">
                        <TableCell className="text-slate-100 font-medium text-xs font-mono">{code.admin_email || "unassigned"}</TableCell>
                        <TableCell className="text-cyan-300 font-mono text-xs font-semibold">
                          {code.code || "N/A"}
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs font-mono">
                          {formatDate(code.created_at)}
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs font-mono">
                          {formatDate(code.expires_at)}
                        </TableCell>
                        <TableCell>
                           <Badge className={code.is_used ? "bg-slate-800/40 text-slate-400 border-slate-700/40" : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"}>
                            {code.is_used ? "Used" : "Active"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => copyCode(code.code)}
                              className="h-8 w-8 text-cyan-400 hover:bg-cyan-950/30"
                              title="Copy code"
                            >
                              {copiedCode === code.code ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="p-0">
                        <AdminEmptyState
                          icon={<Eye className="size-8 text-cyan-400" />}
                          title="No secret codes generated"
                          description="One-time secret authorization codes issued to approved admins will be listed here."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="activity" className="mt-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-cyan-500/20 bg-[#111A32]/90 backdrop-blur-md p-6 shadow-xl">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-cyan-950/20" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {approvedAdmins.length > 0 ? (
                  approvedAdmins.map((admin: AdminAccount) => (
                    <div key={admin.id} className="flex items-center justify-between rounded-xl border border-cyan-500/15 bg-[#090b18] p-4 hover:border-cyan-500/30 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white shadow-md shadow-cyan-950/40">
                          {admin.full_name?.charAt(0).toUpperCase() || "A"}
                        </div>
                        <div>
                          <p className="text-slate-100 font-medium text-sm">{admin.full_name}</p>
                          <p className="text-xs text-slate-400 font-mono">{admin.email}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActivity(admin)}
                        className="border-cyan-500/20 bg-[#111A32] text-slate-200 hover:bg-cyan-950/30 hover:text-cyan-300 text-xs"
                      >
                        <Activity className="mr-2 size-3.5 text-cyan-400" /> View Activity
                      </Button>
                    </div>
                  ))
                ) : (
                  <AdminEmptyState
                    icon={<Activity className="size-8 text-cyan-400" />}
                    title="No admin activity found"
                    description="When administrators perform system changes, their audit timeline will appear here."
                  />
                )}
              </div>
            )}
          </motion.div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!viewAdmin} onOpenChange={() => setViewAdmin(null)}>
        <DialogContent className="bg-[#080d22]/95 border-violet-500/30 text-slate-100 max-w-lg rounded-2xl shadow-2xl shadow-cyan-950/40 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
              Administrator Profile
            </DialogTitle>
            <DialogDescription className="text-violet-300/60 text-xs">
              View authorized administrator profile, privileges, and verification status
            </DialogDescription>
          </DialogHeader>
          {viewAdmin && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4 p-3 rounded-xl border border-violet-500/20 bg-violet-950/20">
                <div className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-cyan-500 to-violet-600 text-lg font-bold text-white shadow-lg shadow-cyan-500/20">
                  {viewAdmin.full_name?.charAt(0).toUpperCase() || "A"}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-white truncate">{viewAdmin.full_name}</h3>
                  <p className="text-xs text-cyan-300 font-mono truncate">{viewAdmin.email}</p>
                  <span className="inline-block mt-1 text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-violet-950/60 border border-violet-500/30 text-violet-300">
                    {viewAdmin.role}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-violet-500/15 bg-violet-950/10">
                  <p className="text-violet-300/50 uppercase tracking-wider text-[10px]">Account Status</p>
                  <p className="text-sm font-semibold text-emerald-400 capitalize mt-0.5">{viewAdmin.status}</p>
                </div>
                <div className="p-3 rounded-xl border border-violet-500/15 bg-violet-950/10">
                  <p className="text-violet-300/50 uppercase tracking-wider text-[10px]">Security Code</p>
                  <p className="text-sm font-mono font-semibold text-cyan-300 mt-0.5">{viewAdmin.admin_code}</p>
                </div>
                <div className="p-3 rounded-xl border border-violet-500/15 bg-violet-950/10">
                  <p className="text-violet-300/50 uppercase tracking-wider text-[10px]">Registered Date</p>
                  <p className="text-slate-200 mt-0.5">
                    {new Date(viewAdmin.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-violet-500/15 bg-violet-950/10">
                  <p className="text-violet-300/50 uppercase tracking-wider text-[10px]">Verified Timestamp</p>
                  <p className="text-slate-200 mt-0.5">{viewAdmin.verified_at ? new Date(viewAdmin.verified_at).toLocaleDateString() : "Pending"}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <AlertDialogContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Admin Request</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              Are you sure you want to reject the request from {rejectTarget?.full_name}? A rejection email will be sent to them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReject} className="bg-cyan-600 hover:bg-cyan-700">Reject</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {secretCodeDisplay && (
        <Dialog open={!!secretCodeDisplay} onOpenChange={() => setSecretCodeDisplay(null)}>
          <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-sm">
            <DialogHeader>
              <DialogTitle>New Secret Code</DialogTitle>
              <DialogDescription className="text-violet-300/70">Share this code with the admin</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-lg bg-violet-950/40 p-3 text-center text-lg font-mono text-violet-400">
                {secretCodeDisplay}
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={() => copyCode(secretCodeDisplay)}
                className="border-violet-500/20 text-tx-primary hover:bg-violet-950/30"
              >
                {copiedCode === secretCodeDisplay ? <Check className="size-4 text-cyan-400" /> : <Copy className="size-4" />}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={activityOpen} onOpenChange={setActivityOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-2xl max-h-[80vh] overflow-y-auto scrollbar-hidden">
          <DialogHeader>
            <DialogTitle>Admin Activity</DialogTitle>
            <DialogDescription className="text-violet-300/70">
              {viewAdmin?.full_name ? `${viewAdmin.full_name}'s recent activity` : "Recent activity"}
            </DialogDescription>
          </DialogHeader>
          {activityLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full bg-violet-950/30" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {activityData.length > 0 ? (
                activityData.map((item: ActivityLog, index: number) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="flex items-start gap-3 rounded-lg border border-violet-500/15 bg-violet-950/40 p-3"
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-500/20">
                      <Activity className="size-4 text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-tx-primary">{item.action || "Activity"}</p>
                       <p className="text-xs text-violet-300/70">{item.entity || ""}</p>
                    </div>
                    <p className="text-xs text-violet-300/50 shrink-0">
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </motion.div>
                ))
              ) : (
                <p className="text-center text-violet-300/70 py-8">No activity found</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

