"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import {
  getFailedLogins,
} from "../actions/security";
import { revokeApiKey, getApiKeys, createApiKey, backupDatabase } from "../actions/admin-pages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { cn } from "@/lib/utils";
import {
  Shield,
  UserX,
  Clock,
  CheckCircle,
  XCircle,
  Globe,
  Search,
  Plus,
  Trash2,
  AlertTriangle,
     UserCheck,
     Key,
     Lock,
     Download,
     Eye,
     EyeOff,
     Copy,
     History,
} from "lucide-react";

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const fadeSlideUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const } },
};

interface FailedLogin {
  id: string;
  email: string | null;
  ip_address: string;
  reason: string | null;
  status: string;
  created_at: string;
  last_attempt_at: string;
  user_agent: string | null;
  attempts: number;
}

interface ApiKeyRecord {
  id: string;
  name: string;
  key: string;
  is_active: boolean;
  revoked_at: string | null;
  permissions: string[];
  created_at: string;
}

interface SecretCode {
  id: string;
  admin_email: string;
  code: string;
  created_at: string;
  expires_at: string;
  is_used: boolean;
}

interface RoleRecord {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

interface BackupRecord {
  id: string;
  name: string;
  created_at: string;
  size: string;
}

export default function AdminSecurityPage() {
  useAdminAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [failedLogins, setFailedLogins] = useState<FailedLogin[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newApiKeyName, setNewApiKeyName] = useState("");
  const [newApiKeyPermissions, setNewApiKeyPermissions] = useState("");
  const [backupDialogOpen, setBackupDialogOpen] = useState(false);
  const [backupHistory, setBackupHistory] = useState<BackupRecord[]>([]);
  const [roles] = useState<RoleRecord[]>([]);
  const [secretCodes] = useState<SecretCode[]>([]);
   const [isCreatingKey] = useState(false);
   const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

   useEffect(() => {
     const fetchData = async () => {
       try {
      const results = await Promise.all([
            getFailedLogins(),
            getApiKeys(),
          ]);
          const failedLoginsResult = results[0] as unknown as FailedLogin[];
          const apiKeysResult = results[1] as unknown as { data: ApiKeyRecord[] };
          setFailedLogins(failedLoginsResult || []);
         setApiKeys(apiKeysResult.data || []);
       } catch (err) {
         console.error("Failed to load security data:", err);
         toast({ title: "Error", description: "Failed to load security data", variant: "destructive" });
       } finally {
         setLoading(false);
       }
     };
     fetchData();

     // Set up real-time subscriptions
     const channel = supabase
       .channel('security-changes')
       .on('postgres_changes', { event: '*', schema: 'public', table: 'failed_logins' }, () => fetchData())
       .subscribe();

     return () => {
       supabase.removeChannel(channel);
     };
   }, [toast]);

  async function handleCreateApiKey(e: React.FormEvent) {
     e.preventDefault();
     try {
       const result = await createApiKey(new FormData(e.currentTarget as HTMLFormElement));
       if (result.success) {
const apiKeysData = await getApiKeys();
          setApiKeys(apiKeysData.data || []);
         toast({ title: "API key created", description: "The API key has been created successfully." });
         setNewApiKeyName("");
         setNewApiKeyPermissions("");
       } else {
         toast({ title: "Error", description: result.error, variant: "destructive" });
       }
     } catch (err) {
       console.error("Failed to create API key:", err);
       toast({ title: "Error", description: "Failed to create API key", variant: "destructive" });
     }
   }

   async function handleRevokeKey(id: string) {
    const result = await revokeApiKey(id);
    if (result.success) {
      setApiKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, is_active: false, revoked_at: new Date().toISOString() } : k))
      );
      toast({
        title: "API key revoked",
        description: "The API key has been revoked successfully.",
      });
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      });
    }
  }

  function handleCopyKey(key: string) {
    navigator.clipboard.writeText(key);
    toast({
      title: "Copied to clipboard",
      description: "API key has been copied.",
    });
  }

  function maskApiKey(key: string): string {
    if (!key || key.length < 8) return key;
    const prefix = key.slice(0, 3);
    const suffix = key.slice(-4);
    return `${prefix}_****${suffix}`;
  }

  async function handleBackup() {
    setBackupDialogOpen(false);
    const result = await backupDatabase();
    if (result.success) {
      const record = {
        id: Date.now().toString(),
        name: result.data?.backupName || `tunex-backup-${Date.now()}`,
        created_at: new Date().toISOString(),
        size: "~2.4 MB",
      };
      setBackupHistory((prev) => [record, ...prev]);
      toast({
        title: "Backup initiated",
        description: result.data?.message || "Database backup initiated successfully.",
      });
    } else {
      toast({
        title: "Backup failed",
        description: result.error,
        variant: "destructive",
      });
    }
  }

  const safeLower = (val: string | null | undefined): string =>
    (val ?? "").toLowerCase();

  const filteredLoginHistory = failedLogins.filter((log) =>
    safeLower(log.email).includes(safeLower(searchQuery)) ||
    safeLower(log.ip_address).includes(safeLower(searchQuery))
  );

  const filteredFailedLogins = failedLogins.filter((log) =>
    safeLower(log.ip_address).includes(safeLower(searchQuery)) ||
    safeLower(log.reason).includes(safeLower(searchQuery))
  );

  const renderSkeletonRows = (count: number) =>
    Array.from({ length: count }).map((_, i) => (
      <Skeleton key={i} className="h-14 w-full bg-violet-950/30" />
    ));

  return (
    <motion.div
      className="space-y-6"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <AdminPageHeader
        title="Security & Access Control"
        description="Monitor login activity, failed authentication attempts, API keys, and database backup configurations."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Security" },
        ]}
      />

      {/* Security Stats */}
      <motion.div variants={fadeSlideUp} className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06] hover:shadow-lg hover:shadow-cyan-500/5">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <CheckCircle className="size-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-xs text-violet-300/50 uppercase tracking-wider">Success</p>
              <p className="text-lg font-bold text-tx-heading">
                {loading ? "..." : failedLogins.filter((l) => l.status === "success").length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06] hover:shadow-lg hover:shadow-cyan-500/5">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <XCircle className="size-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-xs text-violet-300/50 uppercase tracking-wider">Failed</p>
              <p className="text-lg font-bold text-tx-heading">
                {loading ? "..." : failedLogins.reduce((sum, f) => sum + f.attempts, 0)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06] hover:shadow-lg hover:shadow-cyan-500/5">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <Key className="size-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-xs text-violet-300/50 uppercase tracking-wider">API Keys</p>
              <p className="text-lg font-bold text-tx-heading">
                {loading ? "..." : apiKeys.filter((k) => k.is_active).length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06] hover:shadow-lg hover:shadow-cyan-500/5">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10">
              <Lock className="size-5 text-violet-400" />
            </div>
            <div>
              <p className="text-xs text-violet-300/50 uppercase tracking-wider">Active Roles</p>
              <p className="text-lg font-bold text-tx-heading">
                {loading ? "..." : roles.length}
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Tabs defaultValue="login-history" className="space-y-4">
        <TabsList className="bg-violet-950/40 border border-violet-500/20 flex-wrap h-auto gap-1 p-1">
          <TabsTrigger
            value="login-history"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <UserCheck className="size-4" />
            Login History
          </TabsTrigger>
          <TabsTrigger
            value="failed-attempts"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <UserX className="size-4" />
            Failed Attempts
          </TabsTrigger>
          <TabsTrigger
            value="secret-codes"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <Key className="size-4" />
            Secret Codes
          </TabsTrigger>
          <TabsTrigger
            value="role-permissions"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <Shield className="size-4" />
            Role Permissions
          </TabsTrigger>
          <TabsTrigger
            value="api-keys"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <Lock className="size-4" />
            API Keys
          </TabsTrigger>
          <TabsTrigger
            value="backup"
            className="data-[state=active]:bg-cyan-600/20 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm gap-2"
          >
            <Download className="size-4" />
            Backup
          </TabsTrigger>
        </TabsList>

        {/* Login History */}
        <TabsContent value="login-history" className="space-y-4">
          <motion.div variants={fadeSlideUp} className="flex items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by email or IP..."
                className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-cyan-500/30"
              />
            </div>
          </motion.div>
          <motion.div variants={fadeSlideUp} className="rounded-xl border border-violet-500/20 bg-violet-950/40 transition-colors hover:bg-[#0f021a]/[0.06]">
            {loading ? (
              <div className="space-y-3 p-4">{renderSkeletonRows(6)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Admin</TableHead>
                    <TableHead className="text-violet-300/70">Email</TableHead>
                    <TableHead className="text-violet-300/70">IP Address</TableHead>
                    <TableHead className="text-violet-300/70 hidden lg:table-cell">User Agent</TableHead>
                    <TableHead className="text-violet-300/70">Status</TableHead>
                    <TableHead className="text-violet-300/70">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLoginHistory.length > 0 ? (
                    filteredLoginHistory.map((log, index) => (
                      <motion.tr
                        key={log.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell className="text-tx-primary font-medium">Admin</TableCell>
                        <TableCell className="text-violet-200/90">{log.email}</TableCell>
                        <TableCell className="text-violet-200/90">
                          <div className="flex items-center gap-1.5">
                            <Globe className="size-3 text-violet-300/50" />
                            <span className="font-mono text-xs">{log.ip_address || "unknown"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-violet-300/70 text-sm truncate max-w-[200px] hidden lg:table-cell">
                          {log.user_agent || "unknown"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {log.status === "success" ? (
                              <CheckCircle className="size-4 text-cyan-400" />
                            ) : log.status === "blocked" ? (
                              <XCircle className="size-4 text-cyan-400" />
                            ) : (
                              <AlertTriangle className="size-4 text-cyan-400" />
                            )}
                            <span className="text-violet-200/90 capitalize text-sm">{log.status}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-violet-300/70 text-xs whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-3 text-violet-300/50" />
                            {new Date(log.created_at).toLocaleString()}
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-violet-300/50 py-10">
                        No login history found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* Failed Logins */}
        <TabsContent value="failed-attempts" className="space-y-4">
          <motion.div variants={fadeSlideUp} className="rounded-xl border border-violet-500/20 bg-violet-950/40 transition-colors hover:bg-[#0f021a]/[0.06]">
            {loading ? (
              <div className="space-y-3 p-4">{renderSkeletonRows(5)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Email</TableHead>
                    <TableHead className="text-violet-300/70">IP Address</TableHead>
                    <TableHead className="text-violet-300/70">Reason</TableHead>
                    <TableHead className="text-violet-300/70">Attempts</TableHead>
                    <TableHead className="text-violet-300/70">Last Attempt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredFailedLogins.length > 0 ? (
                    filteredFailedLogins.map((log, index) => (
                      <motion.tr
                        key={log.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell className="text-tx-metadata">{log.email || "unknown"}</TableCell>
                        <TableCell className="text-violet-200/90 font-mono text-xs">{log.ip_address}</TableCell>
                        <TableCell className="text-violet-300/70 text-sm">{log.reason || "Unknown"}</TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              log.attempts > 5
                                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                                : log.attempts > 2
                                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                                  : "bg-violet-950/40 text-violet-300/70 border border-violet-500/15/30"
                            )}
                          >
                            {log.attempts}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-violet-300/70 text-xs whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-3 text-violet-300/50" />
                            {new Date(log.last_attempt_at).toLocaleString()}
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-violet-300/50 py-10">
                        No failed login attempts
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* Secret Codes */}
        <TabsContent value="secret-codes" className="space-y-4">
          <motion.div variants={fadeSlideUp} className="rounded-xl border border-violet-500/20 bg-violet-950/40 transition-colors hover:bg-[#0f021a]/[0.06]">
            {loading ? (
              <div className="space-y-3 p-4">{renderSkeletonRows(5)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Admin</TableHead>
                    <TableHead className="text-violet-300/70">Code</TableHead>
                    <TableHead className="text-violet-300/70">Created</TableHead>
                    <TableHead className="text-violet-300/70">Expires</TableHead>
                    <TableHead className="text-violet-300/70">Status</TableHead>
                    <TableHead className="text-right text-violet-300/70">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {secretCodes.length > 0 ? (
                    secretCodes.map((code, index) => (
                      <motion.tr
                        key={code.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell className="text-tx-metadata">{code.admin_email || "unassigned"}</TableCell>
                        <TableCell className="text-tx-metadata font-mono font-bold text-sm">{code.code}</TableCell>
                        <TableCell className="text-violet-300/70 text-xs whitespace-nowrap">
                          {new Date(code.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-violet-300/70 text-xs whitespace-nowrap">
                          {new Date(code.expires_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border",
                              code.is_used
                                ? "bg-violet-950/30 text-violet-300/70 border-violet-500/15/30"
                                : new Date(code.expires_at) < new Date()
                                  ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                                  : "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                            )}
                          >
                            {code.is_used ? (
                              <>
                                <CheckCircle className="size-3" /> Used
                              </>
                            ) : new Date(code.expires_at) < new Date() ? (
                              <>
                                <XCircle className="size-3" /> Expired
                              </>
                            ) : (
                              <>
                                <CheckCircle className="size-3" /> Active
                              </>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="text-xs text-violet-300/50">Managed by admin</span>
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-violet-300/50 py-10">
                        No secret codes found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* Role Permissions */}
        <TabsContent value="role-permissions" className="space-y-4">
          <motion.div variants={fadeSlideUp} className="rounded-xl border border-violet-500/20 bg-violet-950/40 transition-colors hover:bg-[#0f021a]/[0.06]">
            {loading ? (
              <div className="space-y-3 p-4">{renderSkeletonRows(5)}</div>
            ) : (
              <Table>
                 <TableHeader>
                   <TableRow className="border-violet-500/20 hover:bg-transparent">
                     <TableHead className="text-violet-300/70">Full Name</TableHead>
                     <TableHead className="text-violet-300/70">Email</TableHead>
                     <TableHead className="text-violet-300/70">Role</TableHead>
                   </TableRow>
                 </TableHeader>
                <TableBody>
                  {roles.length > 0 ? (
                    roles.map((role, index) => (
                      <motion.tr
                        key={role.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell className="text-tx-primary font-medium">{role.full_name}</TableCell>
                        <TableCell className="text-violet-200/90 text-sm">{role.email}</TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              "border",
                               role.role === "admin"
                                 ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                                 : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                            )}
                          >
                            {role.role}
                          </Badge>
                        </TableCell>
                      </motion.tr>
                    ))
                    ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-violet-300/50 py-10">
                        No roles found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* API Keys */}
        <TabsContent value="api-keys" className="space-y-4">
          {/* Create API Key Form */}
          <motion.div variants={fadeSlideUp}>
            <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06]">
              <CardHeader>
                <CardTitle className="text-tx-heading text-lg flex items-center gap-2">
                  <Plus className="size-5 text-cyan-400" />
                  Create New API Key
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateApiKey} className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-2">
                    <Label className="text-violet-200/90 text-sm">Key Name</Label>
                    <Input
                      value={newApiKeyName}
                      onChange={(e) => setNewApiKeyName(e.target.value)}
                      placeholder="Production API Key"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-cyan-500/30"
                      required
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <Label className="text-violet-200/90 text-sm">Permissions (comma-separated)</Label>
                    <Input
                      value={newApiKeyPermissions}
                      onChange={(e) => setNewApiKeyPermissions(e.target.value)}
                      placeholder="read,write"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus-visible:ring-cyan-500/30"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isCreatingKey}
                    className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 text-tx-primary shadow-lg shadow-cyan-900/20 transition-all"
                  >
                    <Key className="mr-2 size-4" />
                    {isCreatingKey ? "Creating..." : "Create Key"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

          {/* API Keys Table */}
          <motion.div variants={fadeSlideUp} className="rounded-xl border border-violet-500/20 bg-violet-950/40 transition-colors hover:bg-[#0f021a]/[0.06]">
            {loading ? (
              <div className="space-y-3 p-4">{renderSkeletonRows(5)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-violet-500/20 hover:bg-transparent">
                    <TableHead className="text-violet-300/70">Name</TableHead>
                    <TableHead className="text-violet-300/70">Key</TableHead>
                    <TableHead className="text-violet-300/70 hidden md:table-cell">Permissions</TableHead>
                    <TableHead className="text-violet-300/70 hidden lg:table-cell">Created</TableHead>
                    <TableHead className="text-violet-300/70">Status</TableHead>
                    <TableHead className="text-right text-violet-300/70">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apiKeys.length > 0 ? (
                    apiKeys.map((key, index) => (
                      <motion.tr
                        key={key.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                      >
                        <TableCell className="text-tx-metadata font-medium">{key.name}</TableCell>
                        <TableCell className="text-violet-200/90 font-mono text-xs flex items-center gap-2">
                          {visibleKeys.has(key.id) ? key.key : maskApiKey(key.key)}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setVisibleKeys((prev) => {
                                const next = new Set(prev);
                                if (next.has(key.id)) next.delete(key.id);
                                else next.add(key.id);
                                return next;
                              })
                            }
                            className="h-6 w-6 text-violet-300/50 hover:text-tx-hover"
                          >
                            {visibleKeys.has(key.id) ? (
                              <EyeOff className="size-3.5" />
                            ) : (
                              <Eye className="size-3.5" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCopyKey(key.key)}
                            className="h-6 w-6 text-violet-300/50 hover:text-tx-hover"
                          >
                            <Copy className="size-3.5" />
                          </Button>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {(key.permissions || []).map((perm: string) => (
                              <Badge
                                key={perm}
                                className="bg-violet-950/40 text-violet-200/90 text-xs border border-violet-500/20"
                              >
                                {perm}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-violet-300/70 text-xs whitespace-nowrap hidden lg:table-cell">
                          {new Date(key.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border",
                              key.is_active
                                ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                                : "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                            )}
                          >
                            {key.is_active ? (
                              <>
                                <CheckCircle className="size-3" /> Active
                              </>
                            ) : (
                              <>
                                <XCircle className="size-3" /> Revoked
                              </>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          {key.is_active && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRevokeKey(key.id)}
                              className="h-8 w-8 text-violet-300/70 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-violet-300/50 py-10">
                        No API keys found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </motion.div>
        </TabsContent>

        {/* Backup */}
        <TabsContent value="backup" className="space-y-6">
          <motion.div variants={fadeSlideUp}>
            <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06]">
              <CardHeader>
                <CardTitle className="text-tx-heading flex items-center gap-2">
                  <Download className="size-5 text-cyan-400" />
                  Database Backup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-violet-300/70 text-sm">
                  Create a full backup of your database. This includes all tables, data, and configurations.
                  Backups are stored securely and can be restored when needed.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    onClick={() => setBackupDialogOpen(true)}
                    className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 text-tx-primary shadow-lg shadow-cyan-900/20 transition-all"
                  >
                    <Download className="mr-2 size-4" />
                    Backup Database
                  </Button>
                  <span className="text-xs text-violet-300/50">
                    Last backup: {backupHistory.length > 0 ? new Date(backupHistory[0].created_at).toLocaleString() : "No backups yet"}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Backup History */}
          {backupHistory.length > 0 && (
            <motion.div variants={fadeSlideUp}>
              <Card className="border-violet-500/20 bg-[#0f021a]/[0.03]">
                <CardHeader>
                  <CardTitle className="text-tx-heading flex items-center gap-2 text-sm font-medium uppercase tracking-wider">
                    <History className="size-4 text-cyan-400" />
                    Backup History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-violet-500/20 hover:bg-transparent">
                        <TableHead className="text-violet-300/70">Backup Name</TableHead>
                        <TableHead className="text-violet-300/70">Created</TableHead>
                        <TableHead className="text-violet-300/70">Size</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backupHistory.map((backup, index) => (
                        <motion.tr
                          key={backup.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                        >
                          <TableCell className="text-tx-metadata font-mono text-sm">{backup.name}</TableCell>
                          <TableCell className="text-violet-300/70 text-xs whitespace-nowrap">
                            {new Date(backup.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-violet-300/70 text-xs">{backup.size || "Unknown"}</TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>

      {/* Backup Confirmation Dialog */}
      <AlertDialog open={backupDialogOpen} onOpenChange={setBackupDialogOpen}>
        <AlertDialogContent className="border-violet-500/20 bg-[#111A32] text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Download className="size-5 text-cyan-400" />
              Confirm Database Backup
            </AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              This will create a full backup of your database including all tables, data, and configurations.
              This action may take a few moments to complete.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30 hover:text-tx-hover">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBackup}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 text-tx-primary"
            >
              Confirm Backup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

