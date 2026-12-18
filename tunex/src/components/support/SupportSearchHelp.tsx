"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, MessageCircle, Mail } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  tags?: string[] | null;
}

const FALLBACK_FAQS: FAQ[] = [
  {
    id: "fallback-music",
    category: "Music",
    question: "Music isn't playing or keeps buffering — what should I do?",
    answer:
      "First, check your internet connection and try a different song. If playback still fails, sign out and back in. If the issue continues, please contact support and include the song name plus the device and browser you're using.",
  },
  {
    id: "fallback-download",
    category: "Downloads",
    question: "Why aren't my downloads appearing?",
    answer:
      "Downloads are only available for Premium users. Make sure you're signed in to the account with Premium access, and check that the song was fully downloaded before going offline.",
  },
  {
    id: "fallback-account",
    category: "Account",
    question: "How do I update my profile or change my email?",
    answer:
      "Open your profile from the TuneX sidebar, choose the section you want to edit, and save your changes. If you can't sign in, contact support using your registered email so we can verify ownership.",
  },
  {
    id: "fallback-playlist",
    category: "Playlists",
    question: "A playlist I made is missing — can you help?",
    answer:
      "Make sure you're signed in to the correct account. Playlists are tied to the account that created them. If it still doesn't appear, contact support with the playlist name and we'll investigate.",
  },
  {
    id: "fallback-contact",
    category: "Support",
    question: "How do I contact a real person?",
    answer:
      "You can reach TuneX Support through email, phone, WhatsApp, or a support ticket. Open this page, scroll to the Contact section, and choose the channel that works best for you.",
  },
];

export function SupportSearchHelp() {
  const [query, setQuery] = useState("");
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/support/faqs?limit=50", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load FAQs");
        const data = (await res.json()) as FAQ[];
        if (!cancelled) {
          setFaqs(Array.isArray(data) && data.length > 0 ? data : FALLBACK_FAQS);
        }
      } catch {
        if (!cancelled) setFaqs(FALLBACK_FAQS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter((f) => {
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [faqs, query]);

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardContent className="p-5 sm:p-7 space-y-5">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-tight flex items-center gap-2">
            🔎 How can we help you?
          </h2>
          <p className="text-sm text-violet-300/70">
            Search our help articles for quick answers. If you can&apos;t
            find what you need, our team is just a message away.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles, e.g. download, premium, login"
            aria-label="Search help articles"
            className="h-11 sm:h-12 pl-11 pr-4 rounded-xl bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        {loading ? (
          <p className="text-sm text-violet-300/50">Loading help articles…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] p-5 text-center space-y-3">
            <p className="text-sm text-violet-200/90">
              Couldn&apos;t find what you&apos;re looking for?
            </p>
            <p className="text-xs text-violet-300/50">
              Our support team is happy to help with anything else.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                asChild
                className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700 rounded-xl"
              >
                <a href="#ticket-form">
                  <MessageCircle className="size-4 mr-2" />
                  Contact Support
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-violet-500/20 text-tx-link hover:bg-violet-950/40 rounded-xl"
              >
                <a href="mailto:wx002368@gmail.com">
                  <Mail className="size-4 mr-2" />
                  Email Support
                </a>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-violet-300/50">
                {filtered.length} {filtered.length === 1 ? "result" : "results"}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs text-violet-300/70 hover:text-tx-hover transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            <Accordion type="single" collapsible className="space-y-2">
              {filtered.map((faq) => (
                <AccordionItem
                  key={faq.id}
                  value={faq.id}
                  className="border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] rounded-xl px-4 data-[state=open]:bg-[#0f021a]/[0.04]"
                >
                  <AccordionTrigger className="text-sm text-tx-primary hover:no-underline py-3">
                    <span className="text-left flex-1">{faq.question}</span>
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-violet-200/90 leading-relaxed pb-4">
                    <Badge
                      variant="outline"
                      className="border-violet-500/20 text-violet-300/70 text-[10px] mb-2"
                    >
                      {faq.category}
                    </Badge>
                    <p>{faq.answer}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
