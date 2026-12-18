"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Send, Loader2, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { createSupportTicket } from "@/app/actions/support";
import { CATEGORIES, PRIORITIES, RESPONSE_METHODS } from "./support-utils";
import type { TicketCategory, TicketPriority, ContactMethod } from "@/types";
import { SUPPORT_CONTACTS } from "@/lib/support-config";

type CreateState = {
  success: boolean;
  ticketId?: string;
  ticketNumber?: string;
  error?: string;
} | null;

export function SupportTicketForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CreateState>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<TicketCategory>("Other");
  const [priority, setPriority] = useState<TicketPriority>("Normal");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("Support Ticket");

  const [selectedEmail, setSelectedEmail] = useState<string>(SUPPORT_CONTACTS.emails[0]);
  const [selectedPhone, setSelectedPhone] = useState<string>(SUPPORT_CONTACTS.phones[0].value);
  const [selectedWhatsapp, setSelectedWhatsapp] = useState<string>(SUPPORT_CONTACTS.whatsapp[0]);

  const availableMethods = [
    ...RESPONSE_METHODS.filter((m) => m !== "Telegram" || SUPPORT_CONTACTS.telegram.enabled),
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);
    setResult(null);

    try {
      const res = await createSupportTicket({
        subject: subject.trim(),
        category,
        message: message.trim(),
        priority,
        contact_method: contactMethod,
        customer_name: customerName.trim() || undefined,
        customer_email: customerEmail.trim() || undefined,
      });

      if (res.success && res.ticket) {
        setResult({
          success: true,
          ticketId: res.ticket.id,
          ticketNumber: res.ticket.ticket_number,
        });
        setCustomerName("");
        setCustomerEmail("");
        setSubject("");
        setMessage("");
        setPriority("Normal");
        setContactMethod("Support Ticket");
        toast.success("Support ticket created successfully!");
      } else {
        setResult({ success: false, error: res.error || "Failed to create ticket." });
        toast.error(res.error || "Failed to create ticket.");
      }
    } catch {
      setResult({ success: false, error: "Unexpected error. Please try again." });
      toast.error("Unexpected error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (result?.success) {
    return (
      <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
        <CardContent className="p-6 sm:p-8 text-center">
          <div className="size-14 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
            <Send className="size-7 text-green-400" />
          </div>
          <h3 className="text-xl font-bold text-tx-heading mb-2">🎉 We&apos;ve Got Your Message!</h3>
          <p className="text-sm text-violet-300/70 mb-6 max-w-md mx-auto">
            Thank you for reaching out to TuneX Support. Your message has been received successfully.
            Don&apos;t worry — we&apos;ve got it. Our support team will review your request and get back
            to you through your selected contact method.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6 text-xs text-violet-300/50">
            <span className="px-3 py-1.5 rounded-full bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08]">
              Ticket: {result.ticketNumber}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08]">
              Status: Open
            </span>
            <span className="px-3 py-1.5 rounded-full bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08]">
              Method: {contactMethod}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              asChild
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
            >
              <a href="#my-tickets">View My Support Requests</a>
            </Button>
            <Button
              variant="ghost"
              onClick={() => setResult(null)}
              className="text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            >
              Back to Support Center
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="ticket-form" className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl scroll-mt-24">
      <CardHeader>
        <CardTitle className="text-tx-heading text-lg">💬 Create a Support Ticket</CardTitle>
        <CardDescription className="text-violet-300/70">
          Tell us what&apos;s happening and we&apos;ll do our best to help.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category" className="text-violet-200/90">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as TicketCategory)}>
                <SelectTrigger id="category" className="bg-violet-950/40 border-violet-500/20 text-tx-primary rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority" className="text-violet-200/90">Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
                <SelectTrigger id="priority" className="bg-violet-950/40 border-violet-500/20 text-tx-primary rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="customerName" className="text-violet-200/90">Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
                <Input
                  id="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name"
                  className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerEmail" className="text-violet-200/90">Email</Label>
              <Input
                id="customerEmail"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="your@email.com"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject" className="text-violet-200/90">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief description of your issue"
              required
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-violet-200/90">Message</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what&apos;s happening..."
              required
              rows={5}
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 resize-none"
            />
          </div>

          <div className="space-y-3">
            <Label className="text-violet-200/90">Preferred Response Method</Label>
            <RadioGroup
              value={contactMethod}
              onValueChange={(v) => setContactMethod(v as ContactMethod)}
              className="flex flex-wrap gap-4"
            >
              {availableMethods.map((method) => (
                <div key={method} className="flex items-center gap-2">
                  <RadioGroupItem
                    value={method}
                    id={`method-${method}`}
                    className="border-violet-500/20/20 text-cyan-500"
                  />
                  <Label
                    htmlFor={`method-${method}`}
                    className="text-sm text-violet-200/90 cursor-pointer"
                  >
                    {method}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {contactMethod === "Email" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-2"
            >
              <Label className="text-violet-200/90">Select Support Email</Label>
              <RadioGroup
                value={selectedEmail}
                onValueChange={setSelectedEmail}
                className="flex flex-col gap-2"
              >
                {SUPPORT_CONTACTS.emails.map((email) => (
                  <div key={email} className="flex items-center gap-2">
                    <RadioGroupItem value={email} id={`email-${email}`} className="border-violet-500/20/20 text-cyan-500" />
                    <Label htmlFor={`email-${email}`} className="text-sm text-violet-200/90 cursor-pointer">
                      {email}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </motion.div>
          )}

          {contactMethod === "Phone" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-2"
            >
              <Label className="text-violet-200/90">Select Support Phone</Label>
              <RadioGroup
                value={selectedPhone}
                onValueChange={setSelectedPhone}
                className="flex flex-col gap-2"
              >
                {SUPPORT_CONTACTS.phones.map((phone) => (
                  <div key={phone.value} className="flex items-center gap-2">
                    <RadioGroupItem value={phone.value} id={`phone-${phone.value}`} className="border-violet-500/20/20 text-cyan-500" />
                    <Label htmlFor={`phone-${phone.value}`} className="text-sm text-violet-200/90 cursor-pointer">
                      {phone.display}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </motion.div>
          )}

          {contactMethod === "WhatsApp" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-2"
            >
              <Label className="text-violet-200/90">Select WhatsApp Number</Label>
              <RadioGroup
                value={selectedWhatsapp}
                onValueChange={setSelectedWhatsapp}
                className="flex flex-col gap-2"
              >
                {SUPPORT_CONTACTS.whatsapp.map((phone) => {
                  const display = SUPPORT_CONTACTS.phones.find((p) => p.value === phone)?.display || phone;
                  return (
                    <div key={phone} className="flex items-center gap-2">
                      <RadioGroupItem value={phone} id={`wa-${phone}`} className="border-violet-500/20/20 text-cyan-500" />
                      <Label htmlFor={`wa-${phone}`} className="text-sm text-violet-200/90 cursor-pointer">
                        {display}
                      </Label>
                    </div>
                  );
                })}
              </RadioGroup>
            </motion.div>
          )}

          {result?.success === false && result.error && (
            <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
              <p className="text-sm text-cyan-400">😔 {result.error}</p>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setResult(null)}
                className="mt-2 text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 text-xs"
              >
                Try Again
              </Button>
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting || !subject.trim() || !message.trim()}
            className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary hover:from-cyan-700 hover:to-violet-700 disabled:opacity-50 rounded-xl"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="size-4 mr-2" />
                Send Support Request
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
