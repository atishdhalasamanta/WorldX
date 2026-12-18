"use client";

import { Mail, Phone, Copy, ExternalLink } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SUPPORT_CONTACTS } from "@/lib/support-config";

export function EmailSupportCard() {
  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    toast.success("Email copied to clipboard");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 mb-3">
          <Mail className="size-5 text-cyan-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">Email Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            24/7
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-violet-300/70">
          Email us for detailed support. We typically respond within 24 hours.
        </p>
        <div className="space-y-2">
          {SUPPORT_CONTACTS.emails.map((email) => (
            <div
              key={email}
              className="flex items-center justify-between p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]"
            >
              <span className="text-sm text-violet-200/90">{email}</span>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleCopyEmail(email)}
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
                  title="Copy email"
                  aria-label="Copy email address"
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  asChild
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
                  title="Send email"
                  aria-label="Send email"
                >
                  <a href={`mailto:${email}`}>
                    <ExternalLink className="size-4" />
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function PhoneSupportCard() {
  const handleCopyPhone = (phone: string) => {
    navigator.clipboard.writeText(phone);
    toast.success("Phone number copied to clipboard");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/30 mb-3">
          <Phone className="size-5 text-emerald-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">Phone Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            24/7
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-violet-300/70">
          Call us or message us on WhatsApp for urgent support. Available 24/7 for TuneX users.
        </p>
        <div className="space-y-2">
          {SUPPORT_CONTACTS.phones.map((phone) => (
            <div
              key={phone.value}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]"
            >
              <a
                href={`tel:${phone.value}`}
                className="text-sm text-violet-200/90 hover:text-tx-hover transition-colors underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005] rounded"
                aria-label="Call TuneX Support"
                title={`Call ${phone.display}`}
              >
                {phone.display}
              </a>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleCopyPhone(phone.display)}
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
                  title="Copy phone number"
                  aria-label="Copy phone number"
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  asChild
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
                  title="Call TuneX Support"
                  aria-label="Call TuneX Support"
                >
                  <a href={`tel:${phone.value}`}>
                    <Phone className="size-4" />
                  </a>
                </Button>
                <Button
                  asChild
                  size="icon"
                  className="h-8 w-8 rounded-lg bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20 hover:text-green-300 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
                  title="Chat with TuneX Support on WhatsApp"
                  aria-label="Chat with TuneX Support on WhatsApp"
                >
                  <a href={`https://wa.me/${phone.value.replace(/\+/g, "")}`} target="_blank" rel="noopener noreferrer">
                    <FaWhatsapp className="size-4" />
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </div>
        <Button
          asChild
          className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-tx-link hover:from-green-700 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:ring-offset-2 focus:ring-offset-[#0f0005]"
          aria-label="Chat with TuneX Support on WhatsApp"
        >
          <a
            href={`https://wa.me/${SUPPORT_CONTACTS.phones[0].value.replace(/\+/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaWhatsapp className="size-4 mr-2" />
            Chat on WhatsApp
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
