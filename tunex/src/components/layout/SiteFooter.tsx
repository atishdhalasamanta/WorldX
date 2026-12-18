"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { footerConfig } from "@/lib/footer-config";
import { Logo } from "@/components/shared/Logo";
import { Phone, Mail, MessageSquare } from "lucide-react";
import { FaInstagram, FaFacebook, FaLinkedin, FaThreads } from "react-icons/fa6";
import { SUPPORT_CONTACTS } from "@/lib/support-config";

function SocialIcon({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
      className="grid size-10 place-items-center rounded-xl border border-cyan-500/10 bg-cyan-500/5 text-cyan-300/80 transition-all hover:border-cyan-400/25 hover:text-cyan-200 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
    >
      {children}
    </motion.a>
  );
}

const socialIcons: Record<string, React.ReactNode> = {
  Instagram: <FaInstagram className="size-4" />,
  Facebook: <FaFacebook className="size-4" />,
  Threads: <FaThreads className="size-4" />,
  LinkedIn: <FaLinkedin className="size-4" />,
};

const contactIcons: Record<string, React.ReactNode> = {
  Phone: <Phone className="size-4" />,
  Mail: <Mail className="size-4" />,
  MessageSquare: <MessageSquare className="size-4" />,
};

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      staggerChildren: 0.08,
      ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number] },
  },
};

export default function SiteFooter() {
  const { productName, year, tagline, description, socials, links, legal } = footerConfig;

  return (
    <footer className="relative mt-auto border-t border-[#263451]/60 bg-[#080B16]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/4 size-64 rounded-full bg-[#06B6D4]/5 blur-[100px]" />
        <div className="absolute -bottom-20 right-1/4 size-64 rounded-full bg-[#6366F1]/5 blur-[100px]" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="py-12 md:py-16">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <motion.div variants={itemVariants} className="lg:col-span-4">
              <Link href="/" className="inline-flex items-center gap-3 group" aria-label="TuneX Home">
                <div className="relative grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600/30 to-cyan-500/20 border border-violet-500/30 shadow-[0_0_15px_rgba(139,92,246,0.25)] transition-transform group-hover:scale-105">
                  <Logo
                    variant="icon"
                    size={28}
                    glow
                    alt="TuneX Logo"
                  />
                </div>
                <span className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-100 bg-clip-text text-transparent group-hover:drop-shadow-[0_0_8px_rgba(6,182,212,0.4)] transition-all">
                  {productName}
                </span>
              </Link>

              <p className="mt-4 font-sans text-sm leading-relaxed text-slate-400">
                {description}
              </p>

              <p className="mt-3 font-sans text-xs text-slate-500">
                {tagline}
              </p>

              <div className="mt-6">
                <p className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  TuneX – Powered by WorldX Team
                </p>
              </div>

              {socials.length > 0 && (
                <div className="mt-6 flex items-center gap-3">
                  {socials.map((social) => (
                    <SocialIcon key={social.name} href={social.href} label={social.name}>
                      {socialIcons[social.icon] || social.name[0]}
                    </SocialIcon>
                  ))}
                </div>
              )}
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-2 lg:col-start-6">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                Explore
              </h3>
              <ul className="mt-4 space-y-2.5">
                {links.explore.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group relative inline-block font-sans text-sm text-slate-400 transition-colors hover:text-cyan-300"
                    >
                      {link.label}
                      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-cyan-400 to-cyan-600 transition-all duration-300 group-hover:w-full" />
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                Your Library
              </h3>
              <ul className="mt-4 space-y-2.5">
                {links.library.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group relative inline-block font-sans text-sm text-slate-400 transition-colors hover:text-cyan-300"
                    >
                      {link.label}
                      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-cyan-400 to-cyan-600 transition-all duration-300 group-hover:w-full" />
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-3">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                Customer Support
              </h3>
              <ul className="mt-4 space-y-2.5">
                {links.support.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group relative inline-block font-sans text-sm text-slate-400 transition-colors hover:text-cyan-300"
                    >
                      {link.label}
                      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-cyan-400 to-cyan-600 transition-all duration-300 group-hover:w-full" />
                    </Link>
                  </li>
                ))}
              </ul>
              
              {/* Quick Contact Section */}
              <div className="mt-6 pt-4 border-t border-cyan-500/10">
                <p className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400">Need immediate help?</p>
                <div className="mt-3 space-y-2">
                  <motion.a
                    href={`mailto:${SUPPORT_CONTACTS.emails[0]}`}
                    whileHover={{ x: 4 }}
                    className="flex items-center gap-2 font-mono text-xs text-slate-400 hover:text-cyan-300 transition-colors"
                  >
                    {contactIcons.Mail}
                    <span>{SUPPORT_CONTACTS.emails[0]}</span>
                  </motion.a>
                  <motion.a
                    href={`tel:${SUPPORT_CONTACTS.phones[0].value}`}
                    whileHover={{ x: 4 }}
                    className="flex items-center gap-2 font-mono text-numeric text-xs text-slate-400 hover:text-cyan-300 transition-colors"
                  >
                    {contactIcons.Phone}
                    <span>{SUPPORT_CONTACTS.phones[0].display}</span>
                  </motion.a>
                  <motion.a
                    href="/contact"
                    whileHover={{ x: 4 }}
                    className="flex items-center gap-2 font-sans text-xs text-slate-400 hover:text-cyan-300 transition-colors"
                  >
                    {contactIcons.MessageSquare}
                    <span>Send us a message</span>
                  </motion.a>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-cyan-500/10 py-6 sm:flex-row">
          <p className="font-sans text-xs text-slate-500">
            © <span className="font-mono text-numeric">{year}</span> {productName} made by WorldX &bull; Powered by WorldX Team.
          </p>

          <nav aria-label="Legal">
            <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {legal.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="font-sans text-xs text-slate-500 transition-colors hover:text-cyan-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </motion.div>
    </footer>
  );
}