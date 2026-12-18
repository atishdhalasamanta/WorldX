"use client";

import { Mail, Phone, Copy, ExternalLink, MessageCircle } from "lucide-react";
import { FaWhatsapp, FaTelegram, FaInstagram, FaFacebook } from "react-icons/fa";
import { Ghost } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SUPPORT_CONTACTS, getWhatsappUrl } from "@/lib/support-config";
import { cn } from "@/lib/utils";

export function AdminSupportChannels() {
  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-tight mb-2">
          Official Support Channels
        </h3>
        <p className="text-sm text-violet-300/70">
          These are the official TuneX support contact channels. Configure them in Support Settings.
        </p>
      </div>

      {/* Direct Support */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <AdminContactCard
          title="Email"
          description="Official TuneX support emails"
          items={SUPPORT_CONTACTS.emails.map((email) => ({
            label: email,
            href: `mailto:${email}`,
            copyValue: email,
            copyLabel: "Email copied",
          }))}
          icon={<Mail className="size-5 text-cyan-400" />}
          gradient="from-cyan-500/20 to-violet-500/20 border-cyan-500/30"
        />

        <AdminContactCard
          title="Phone"
          description="Official TuneX support phone numbers"
          items={SUPPORT_CONTACTS.phones.map((phone) => ({
            label: phone.display,
            href: `tel:${phone.value}`,
            copyValue: phone.display,
            copyLabel: "Phone number copied",
          }))}
          icon={<Phone className="size-5 text-emerald-400" />}
          gradient="from-emerald-500/20 to-green-500/20 border-emerald-500/30"
        />

        <AdminContactCard
          title="WhatsApp"
          description="Official TuneX WhatsApp support numbers"
          items={SUPPORT_CONTACTS.whatsapp.map((phone) => {
            const display = SUPPORT_CONTACTS.phones.find((p) => p.value === phone)?.display || phone;
            return {
              label: display,
              href: getWhatsappUrl(phone),
              copyValue: phone,
              copyLabel: "WhatsApp number copied",
              external: true,
            };
          })}
          icon={<FaWhatsapp className="size-5 text-green-400" />}
          gradient="from-green-500/20 to-emerald-500/20 border-green-500/30"
        />

        {SUPPORT_CONTACTS.telegram.enabled && SUPPORT_CONTACTS.telegram.url && (
          <AdminContactCard
            title="Telegram"
            description="Official TuneX Telegram account"
            items={[
              {
                label: `@${SUPPORT_CONTACTS.telegram.username}`,
                href: SUPPORT_CONTACTS.telegram.url,
                copyValue: SUPPORT_CONTACTS.telegram.username,
                copyLabel: "Username copied",
                external: true,
              },
            ]}
            icon={<FaTelegram className="size-5 text-blue-400" />}
            gradient="from-blue-500/20 to-cyan-500/20 border-blue-500/30"
          />
        )}
      </div>

      {/* Social / Community */}
      <div>
        <h4 className="text-lg font-semibold text-tx-heading mb-4">Social / Community Contact</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <AdminSocialCard
            title="Instagram"
            handle={`@${SUPPORT_CONTACTS.instagram.username}`}
            url={SUPPORT_CONTACTS.instagram.url}
            icon={<FaInstagram className="size-5" />}
            gradient="from-indigo-500/20 to-cyan-500/20 border-indigo-500/30"
            iconColor="text-indigo-400"
          />
          <AdminSocialCard
            title="Facebook"
            handle={SUPPORT_CONTACTS.facebook.username}
            url={SUPPORT_CONTACTS.facebook.url}
            icon={<FaFacebook className="size-5" />}
            gradient="from-blue-600/20 to-blue-500/20 border-blue-500/30"
            iconColor="text-blue-400"
          />
          <AdminSocialCard
            title="Threads"
            handle={`@${SUPPORT_CONTACTS.threads.username}`}
            url={SUPPORT_CONTACTS.threads.url}
            icon={<MessageCircle className="size-5" />}
            gradient="from-violet-500/20 to-cyan-400/20 border-violet-500/15/30"
            iconColor="text-violet-300/70"
          />
          <AdminSocialCard
            title="Snapchat"
            handle={`@${SUPPORT_CONTACTS.snapchat.username}`}
            url={SUPPORT_CONTACTS.snapchat.url}
            icon={<Ghost className="size-5" />}
            gradient="from-lime-500/20 to-lime-400/20 border-lime-500/30"
            iconColor="text-lime-400"
          />
        </div>
      </div>
    </div>
  );
}

function AdminContactCard({
  title,
  description,
  items,
  icon,
  gradient,
}: {
  title: string;
  description: string;
  items: { label: string; href: string; copyValue: string; copyLabel: string; external?: boolean }[];
  icon: React.ReactNode;
  gradient: string;
}) {
  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <div className={cn("p-3 rounded-xl bg-gradient-to-br border mb-3", gradient)}>
          {icon}
        </div>
        <CardTitle className="text-tx-heading text-lg">{title}</CardTitle>
        <CardDescription className="text-violet-300/70">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]"
          >
            <a
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="text-sm text-violet-200/90 hover:text-tx-hover transition-colors truncate mr-2"
            >
              {item.label}
            </a>
            <div className="flex gap-1 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard.writeText(item.copyValue);
                  toast.success(item.copyLabel);
                }}
                className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
                aria-label={`Copy ${title.toLowerCase()}`}
              >
                <Copy className="size-4" />
              </Button>
              <Button
                asChild
                size="icon"
                variant="ghost"
                className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
                aria-label={`Open ${title.toLowerCase()}`}
              >
                <a href={item.href} target={item.external ? "_blank" : undefined} rel={item.external ? "noopener noreferrer" : undefined}>
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function AdminSocialCard({
  title,
  handle,
  url,
  icon,
  gradient,
  iconColor,
}: {
  title: string;
  handle: string;
  url: string;
  icon: React.ReactNode;
  gradient: string;
  iconColor: string;
}) {
  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <div className={cn("p-3 rounded-xl bg-gradient-to-br border mb-3", gradient)}>
          <div className={iconColor}>{icon}</div>
        </div>
        <CardTitle className="text-tx-heading text-lg">{title}</CardTitle>
        <CardDescription className="text-violet-300/70">
          <span className="font-medium text-violet-200/90">{handle}</span>
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs ml-2">
            Official
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2">
          <Button
            asChild
            className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
          >
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open {title}
              <ExternalLink className="ml-2 size-4" />
            </a>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              navigator.clipboard.writeText(url);
              toast.success("Link copied to clipboard");
            }}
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

