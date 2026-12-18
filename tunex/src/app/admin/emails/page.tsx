"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { getEmailTemplates, getEmailHistory, sendEmail } from "../actions/admin-pages";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Mail,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Copy,
   Trash2,

} from "lucide-react";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string;
  created_at: string;
}

interface EmailHistory {
  id: string;
  to_email: string | null;
  subject: string | null;
  template_id: string | null;
  status: string;
  sent_at: string | null;
  sent_by_email: string | null;
}

const defaultTemplates: EmailTemplate[] = [
  {
    id: "default-1",
    name: "Password Reset",
    subject: "Reset your password",
    body: "Dear {name},\n\nYou have requested to reset your password. Please click the link below to proceed.\n\n{reset_link}\n\nIf you did not request this, please ignore this email.\n\nBest regards,\nTuneX Team\nTuneX made by WorldX • Powered by WorldX Team",
    category: "password_reset",
    created_at: new Date().toISOString(),
  },
  {
    id: "default-2",
    name: "Maintenance",
    subject: "Scheduled Maintenance Notice",
    body: "Dear {name},\n\nWe will be performing scheduled maintenance on our platform.\n\nStart: {start_time}\nEnd: {end_time}\n\nDuring this time, some features may be unavailable. We apologize for any inconvenience.\n\nBest regards,\nTuneX Team\nTuneX made by WorldX • Powered by WorldX Team",
    category: "maintenance",
    created_at: new Date().toISOString(),
  },
  {
    id: "default-3",
    name: "Newsletter",
    subject: "TuneX Weekly Newsletter",
    body: "Dear {name},\n\nHere is your weekly update from TuneX!\n\n{newsletter_content}\n\nStay tuned for more updates!\n\nBest regards,\nTuneX Team\nTuneX made by WorldX • Powered by WorldX Team",
    category: "newsletter",
    created_at: new Date().toISOString(),
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const statusConfig: Record<string, { color: string; icon: React.ElementType }> = {
  sent: { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: CheckCircle2 },
  failed: { color: "bg-rose-500/15 text-rose-400 border-rose-500/30", icon: XCircle },
  pending: { color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30", icon: Clock },
};

export default function AdminEmailsPage() {
  useAdminAuth()
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [history, setHistory] = useState<EmailHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [composeForm, setComposeForm] = useState({
    to: "",
    subject: "",
    body: "",
    templateId: "",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    async function loadData() {
      try {
        const [templatesResult, historyResult] = await Promise.all([
          getEmailTemplates(),
          getEmailHistory(),
        ]);
        if (templatesResult.success) {
          setTemplates(templatesResult.data || []);
        } else {
          setTemplates(defaultTemplates);
        }
        if (historyResult.success) {
          setHistory(historyResult.data || []);
        }
      } catch (err) {
        console.error("Failed to load email data:", err);
        setTemplates(defaultTemplates);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("to", composeForm.to);
    formData.append("subject", composeForm.subject);
    formData.append("body", composeForm.body);
    formData.append("templateId", composeForm.templateId);

    const result = await sendEmail(formData);

    if (result.success) {
      setHistory((prev) => [result.data, ...prev]);
      setComposeForm({ to: "", subject: "", body: "", templateId: "" });
      toast({
        title: "Email sent successfully",
        description: `Email has been sent to ${result.data?.to_email || composeForm.to}.`,
      });
    } else {
      toast({
        title: "Failed to send email",
        description: result.error,
        variant: "destructive",
      });
    }

    setIsSubmitting(false);
  }

  function handleTemplateSelect(templateId: string) {
    const template = templates.find((t) => (t.id || t.name) === templateId);
    if (template) {
      setComposeForm((prev) => ({
        ...prev,
        templateId,
        subject: template.subject,
        body: template.body,
      }));
    }
  }

  function handleCopyTemplate(template: EmailTemplate) {
    setComposeForm((prev) => ({
      ...prev,
      templateId: template.id || template.name,
      subject: template.subject,
      body: template.body,
    }));
    toast({
      title: "Template loaded",
      description: `${template.name} template has been loaded into the compose form.`,
    });
  }

  const filteredHistory = history.filter((email) => {
    const matchesSearch =
      email.to_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.subject?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || email.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-1"
      >
        <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC]">Email Center</h1>
        <p className="text-[#B8C4D9] text-sm">
          Manage transactional emails, custom templates, and system dispatch logs
        </p>
      </motion.div>

      <Tabs defaultValue="compose" className="space-y-4">
        <TabsList className="bg-[#111A32] border border-[#263451] p-1">
          <TabsTrigger value="compose" className="data-[state=active]:bg-[#17213B] data-[state=active]:text-[#06B6D4] text-[#B8C4D9]">
            <Send className="mr-2 size-4" />
            Compose
          </TabsTrigger>
          <TabsTrigger value="templates" className="data-[state=active]:bg-[#17213B] data-[state=active]:text-[#06B6D4] text-[#B8C4D9]">
            <Mail className="mr-2 size-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-[#17213B] data-[state=active]:text-[#06B6D4] text-[#B8C4D9]">
            <Clock className="mr-2 size-4" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Compose Tab */}
        <TabsContent value="compose">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-[#263451] bg-[#111A32]/80 backdrop-blur-md">
              <CardHeader>
                <CardTitle className="text-[#F8FAFC] flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#06B6D4]">
                    <Mail className="size-4 text-white" />
                  </div>
                  Compose Email
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSendEmail} className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-[#B8C4D9]">To</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8291AA]" />
                        <Input
                          value={composeForm.to}
                          onChange={(e) => setComposeForm((prev) => ({ ...prev, to: e.target.value }))}
                          placeholder="recipient@example.com"
                          className="pl-9 bg-[#0D1224] border-[#263451] text-[#F8FAFC] placeholder:text-[#8291AA] focus:border-[#6366F1]"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[#B8C4D9]">Template</Label>
                      <Select value={composeForm.templateId} onValueChange={handleTemplateSelect}>
                        <SelectTrigger className="bg-[#0D1224] border-[#263451] text-[#F8FAFC]">
                          <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                          <SelectItem value="none">Custom</SelectItem>
                          {templates.map((template) => (
                            <SelectItem key={template.id || template.name} value={template.id || template.name}>
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[#B8C4D9]">Subject</Label>
                    <Input
                      value={composeForm.subject}
                      onChange={(e) => setComposeForm((prev) => ({ ...prev, subject: e.target.value }))}
                      placeholder="Email subject"
                      className="bg-[#0D1224] border-[#263451] text-[#F8FAFC] placeholder:text-[#8291AA] focus:border-[#6366F1]"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[#B8C4D9]">Body</Label>
                    <Textarea
                      value={composeForm.body}
                      onChange={(e) => setComposeForm((prev) => ({ ...prev, body: e.target.value }))}
                      placeholder="Email content..."
                      rows={10}
                      className="bg-[#0D1224] border-[#263451] text-[#F8FAFC] placeholder:text-[#8291AA] focus:border-[#6366F1] resize-none"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] hover:from-[#4f46e5] hover:to-[#0891b2] text-white shadow-lg shadow-[#06B6D4]/20"
                    >
                      <Send className="mr-2 size-4" />
                      {isSubmitting ? "Sending..." : "Send Email"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setComposeForm({ to: "", subject: "", body: "", templateId: "" })}
                      className="border-[#263451] text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#F8FAFC]"
                    >
                      <Trash2 className="mr-2 size-4" />
                      Clear
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full bg-[#111A32]" />
              ))}
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {templates.map((template) => (
                <motion.div key={template.id || template.name} variants={itemVariants}>
                  <Card className="border-[#263451] bg-[#111A32]/80 backdrop-blur-md h-full transition-all duration-300 hover:border-[#6366F1]/50 hover:shadow-lg hover:shadow-[#06B6D4]/5 group">
                    <CardHeader>
                      <CardTitle className="text-[#F8FAFC] text-lg flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-md bg-[#06B6D4]/15 text-[#06B6D4]">
                            <Mail className="size-3.5" />
                          </span>
                          {template.name}
                        </span>
                        <Badge className="bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30 capitalize text-xs">
                          {template.category}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <p className="text-xs text-[#8291AA] uppercase tracking-wider mb-1">Subject</p>
                        <p className="text-sm text-[#F8FAFC] line-clamp-1">{template.subject}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#8291AA] uppercase tracking-wider mb-1">Preview</p>
                        <ScrollArea className="h-16 rounded-md scrollbar-hidden">
                          <p className="text-sm text-[#B8C4D9] line-clamp-3">{template.body}</p>
                        </ScrollArea>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyTemplate(template)}
                        className="w-full border-[#263451] text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#F8FAFC] transition-all"
                      >
                        <Copy className="mr-2 size-4" />
                        Use Template
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8291AA]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by email or subject..."
                  className="pl-9 bg-[#0D1224] border-[#263451] text-[#F8FAFC] placeholder:text-[#8291AA] focus:border-[#6366F1]"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="size-4 text-[#8291AA]" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-[#0D1224] border-[#263451] text-[#F8FAFC] w-40">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111A32] border-[#263451] text-[#F8FAFC]">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-xl border border-[#263451] bg-[#111A32]/80 backdrop-blur-md overflow-hidden"
            >
              {loading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full bg-[#17213B]" />
                  ))}
                </div>
              ) : (
                <ScrollArea className="max-h-[600px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[#263451] hover:bg-transparent">
                        <TableHead className="text-[#8291AA]">To</TableHead>
                        <TableHead className="text-[#8291AA]">Subject</TableHead>
                        <TableHead className="text-[#8291AA]">Template</TableHead>
                        <TableHead className="text-[#8291AA]">Status</TableHead>
                        <TableHead className="text-[#8291AA]">Sent At</TableHead>
                        <TableHead className="text-[#8291AA]">Sent By</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredHistory.length > 0 ? (
                        filteredHistory.map((email, index) => {
                          const status = statusConfig[email.status] || statusConfig.pending;
                          const StatusIcon = status.icon;
                          const template = templates.find((t) => t.id === email.template_id);

                          return (
                            <motion.tr
                              key={email.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.03 }}
                              className="border-[#263451] hover:bg-[#17213B]/50 transition-colors"
                            >
                              <TableCell className="text-[#F8FAFC] max-w-[200px] truncate">
                                {email.to_email}
                              </TableCell>
                              <TableCell className="text-[#B8C4D9] max-w-[250px] truncate">
                                {email.subject}
                              </TableCell>
                              <TableCell className="text-[#8291AA] text-sm">
                                {template ? (
                                  <Badge variant="secondary" className="bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30">
                                    {template.name}
                                  </Badge>
                                ) : (
                                  <span className="text-[#8291AA]">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge className={cn("border flex items-center gap-1 w-fit", status.color)}>
                                  <StatusIcon className="size-3.5" />
                                  <span className="capitalize">{email.status}</span>
                                </Badge>
                              </TableCell>
                              <TableCell className="text-[#8291AA] text-sm whitespace-nowrap">
                                {email.sent_at ? new Date(email.sent_at).toLocaleString() : "-"}
                              </TableCell>
                              <TableCell className="text-[#8291AA] text-sm max-w-[180px] truncate">
                                {email.sent_by_email}
                              </TableCell>
                            </motion.tr>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-[#8291AA] py-12">
                            <div className="flex flex-col items-center gap-2">
                              <Mail className="size-8 text-[#8291AA]/45" />
                              <p>No email history found</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </motion.div>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

