"use client";

import { Phone, Mail, MessageCircle, Copy, ExternalLink } from "lucide-react";
import { FaWhatsapp, FaTelegram, FaInstagram, FaFacebook } from "react-icons/fa";
import { Ghost } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SUPPORT_CONTACTS, getWhatsappUrl } from "@/lib/support-config";
import { cn } from "@/lib/utils";

export function SupportChannelGrid() {
  const showTelegram = SUPPORT_CONTACTS.telegram.enabled && SUPPORT_CONTACTS.telegram.url;

  return (
    <div className="space-y-8">
      {/* Direct Support */}
      <section>
        <h2 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-tight mb-4 sm:mb-6">
          Direct Support
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <CallSupportCard />
          <EmailSupportCard />
          <MessageSupportCard />
          <WhatsAppSupportCard />
          {showTelegram && <TelegramSupportCard />}
        </div>
      </section>

      {/* Social / Community Contact */}
      <section>
        <h2 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-tight mb-4 sm:mb-6">
          Social / Community Contact
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <SocialCard
            name="Instagram"
            handle={`@${SUPPORT_CONTACTS.instagram.username}`}
            url={SUPPORT_CONTACTS.instagram.url}
            icon={<FaInstagram className="size-5" />}
            description="Message TuneX on Instagram"
            primaryLabel="View Instagram"
            secondaryLabel="Message on Instagram"
            gradient="from-indigo-500/20 to-cyan-500/20 border-indigo-500/30"
            iconColor="text-indigo-400"
          />
          <SocialCard
            name="Facebook"
            handle={SUPPORT_CONTACTS.facebook.username}
            url={SUPPORT_CONTACTS.facebook.url}
            icon={<FaFacebook className="size-5" />}
            description="Message TuneX on Facebook"
            primaryLabel="View Facebook"
            secondaryLabel="Message on Facebook"
            gradient="from-blue-600/20 to-blue-500/20 border-blue-500/30"
            iconColor="text-blue-400"
          />
          <SocialCard
            name="Threads"
            handle={`@${SUPPORT_CONTACTS.threads.username}`}
            url={SUPPORT_CONTACTS.threads.url}
            icon={<MessageCircle className="size-5" />}
            description="Contact TuneX on Threads"
            primaryLabel="View Threads"
            secondaryLabel="Contact on Threads"
            gradient="from-violet-500/20 to-cyan-400/20 border-violet-500/15/30"
            iconColor="text-violet-300/70"
          />
          <SocialCard
            name="Snapchat"
            handle={`@${SUPPORT_CONTACTS.snapchat.username}`}
            url={SUPPORT_CONTACTS.snapchat.url}
            icon={<Ghost className="size-5" />}
            description="Follow / Contact on Snapchat"
            primaryLabel="Open Snapchat"
            secondaryLabel="Follow / Contact"
            gradient="from-lime-500/20 to-lime-400/20 border-lime-500/30"
            iconColor="text-lime-400"
          />
        </div>
      </section>

      <p className="text-xs text-violet-300/45 text-center pt-2">
        For fastest support, you can also use TuneX Message Support, email, phone, or WhatsApp.
        Social media messages may be handled through their respective platforms.
      </p>
    </div>
  );
}

function CallSupportCard() {
  const handleCopy = (phone: string) => {
    navigator.clipboard.writeText(phone);
    toast.success("Phone number copied");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/30 mb-3">
          <Phone className="size-5 text-emerald-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">📞 Call Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            24/7
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-violet-300/70">
          Call us directly for urgent support. We&apos;re available 24/7.
        </p>
        <div className="space-y-2">
          {SUPPORT_CONTACTS.phones.map((phone) => (
            <div
              key={phone.value}
              className="flex items-center justify-between p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]"
            >
              <a
                href={`tel:${phone.value}`}
                className="text-sm text-violet-200/90 hover:text-tx-hover transition-colors underline underline-offset-2"
              >
                {phone.display}
              </a>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => handleCopy(phone.display)}
                className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
                title="Copy phone number"
                aria-label="Copy phone number"
              >
                <Copy className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function EmailSupportCard() {
  const handleCopy = (email: string) => {
    navigator.clipboard.writeText(email);
    toast.success("Email copied");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 mb-3">
          <Mail className="size-5 text-cyan-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">📧 Email Support</CardTitle>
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
              <span className="text-sm text-violet-200/90 truncate mr-2">{email}</span>
              <div className="flex gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleCopy(email)}
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
                  aria-label="Copy email"
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  asChild
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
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

function MessageSupportCard() {
  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/30 mb-3">
          <MessageCircle className="size-5 text-blue-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">💬 Message Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            Secure Ticket
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-violet-300/70">
          Talk to TuneX through our secure support ticket system. Create a ticket and
          our team will get back to you.
        </p>
        <Button
          asChild
          className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
        >
          <a href="#ticket-form">
            <MessageCircle className="size-4 mr-2" />
            Create Support Ticket
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

function WhatsAppSupportCard() {
  const handleCopy = (phone: string) => {
    navigator.clipboard.writeText(phone);
    toast.success("WhatsApp number copied");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/30 mb-3">
          <FaWhatsapp className="size-5 text-green-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">🟢 WhatsApp Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            24/7
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-violet-300/70">
          Need help quickly? Send us a WhatsApp message and tell us what&apos;s going on.
          We&apos;re happy to help. 😊
        </p>
        <div className="space-y-2">
          {SUPPORT_CONTACTS.whatsapp.map((phone) => (
            <div
              key={phone}
              className="flex items-center justify-between p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]"
            >
              <span className="text-sm text-violet-200/90">
                {SUPPORT_CONTACTS.phones.find((p) => p.value === phone)?.display || phone}
              </span>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleCopy(phone)}
                  className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
                  aria-label="Copy WhatsApp number"
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  asChild
                  size="icon"
                  className="h-8 w-8 rounded-lg bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20"
                  aria-label="Chat on WhatsApp"
                >
                  <a href={getWhatsappUrl(phone)} target="_blank" rel="noopener noreferrer">
                    <FaWhatsapp className="size-4" />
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

function TelegramSupportCard() {
  const telegram = SUPPORT_CONTACTS.telegram;

  if (!telegram.enabled || !telegram.url || !telegram.username) {
    return null;
  }

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 mb-3">
          <FaTelegram className="size-5 text-blue-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">✈️ Telegram Support</CardTitle>
        <CardDescription className="text-violet-300/70">
          <span className="font-medium text-violet-200/90">@{telegram.username}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-violet-300/70">
          You can also reach TuneX through Telegram when our official Telegram account is configured.
        </p>
        <Button
          asChild
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-tx-link hover:from-blue-700 hover:to-cyan-700"
        >
          <a href={telegram.url} target="_blank" rel="noopener noreferrer">
            Message on Telegram
            <ExternalLink className="ml-2 size-4" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

function SocialCard({
  name,
  handle,
  url,
  icon,
  description,
  primaryLabel,
  secondaryLabel,
  gradient,
  iconColor,
}: {
  name: string;
  handle: string;
  url: string;
  icon: React.ReactNode;
  description: string;
  primaryLabel: string;
  secondaryLabel?: string;
  gradient: string;
  iconColor: string;
}) {
  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className={cn("p-3 rounded-xl bg-gradient-to-br border mb-3", gradient)}>
          <div className={iconColor}>{icon}</div>
        </div>
        <CardTitle className="text-tx-heading text-lg">{name}</CardTitle>
        <CardDescription className="text-violet-300/70 flex items-center gap-2">
          <span className="font-medium text-violet-200/90">{handle}</span>
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            Official
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-violet-300/70">{description}</p>
        <div className="flex flex-col gap-2">
          <Button
            asChild
            className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              {primaryLabel}
              <ExternalLink className="ml-2 size-4" />
            </a>
          </Button>
          {secondaryLabel && (
            <Button
              asChild
              variant="outline"
              className="w-full border-violet-500/20 text-tx-link hover:bg-violet-950/40"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                {secondaryLabel}
                <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={handleCopy}
            className="w-full text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
          >
            <Copy className="size-4 mr-2" />
            Copy Link
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

