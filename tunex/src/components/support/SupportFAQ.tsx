"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  tags?: string[] | null;
}

const FAQ_CATEGORIES = [
  "All",
  "Music",
  "Account",
  "Playlists",
  "Downloads",
  "Artists",
  "Movies",
  "Premium",
  "Technical",
  "Support",
];

export function SupportFAQ() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/support/faqs?limit=50", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load FAQs");
        const data = (await res.json()) as FAQ[];
        if (!cancelled) setFaqs(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setFaqs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => {
    const filtered =
      activeCategory === "All"
        ? faqs
        : faqs.filter((f) => f.category.toLowerCase() === activeCategory.toLowerCase());
    return filtered;
  }, [faqs, activeCategory]);

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading text-base sm:text-lg flex items-center gap-2">
          ❓ FAQ / Help Center
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Browse frequently asked questions about TuneX.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={
                "px-3 py-1.5 rounded-full text-xs border transition-colors " +
                (activeCategory === cat
                  ? "bg-gradient-to-r from-cyan-600/20 to-cyan-500/15 border-cyan-500/30 text-tx-primary"
                  : "bg-[#0f021a]/[0.02] border-violet-500/20 text-violet-300/70 hover:text-tx-hover hover:border-violet-500/20/20")
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-violet-300/50">Loading FAQs…</p>
        ) : grouped.length === 0 ? (
          <div className="rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] p-6 text-center space-y-2">
            <p className="text-sm text-violet-200/90">
              No FAQs in this category yet.
            </p>
            <p className="text-xs text-violet-300/50">
              Try a different category or contact our support team directly.
            </p>
            <Button
              asChild
              className="mt-2 bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700 rounded-xl"
            >
              <a href="#ticket-form">Contact Support</a>
            </Button>
          </div>
        ) : (
          <Accordion type="single" collapsible className="space-y-2">
            {grouped.map((faq) => (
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
        )}
      </CardContent>
    </Card>
  );
}

