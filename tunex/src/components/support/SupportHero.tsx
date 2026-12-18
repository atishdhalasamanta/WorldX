"use client";

import { Heart, Headphones, MessageCircle, Clock, Phone, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { SUPPORT_CONTACTS } from "@/lib/support-config";

const supportEmail = SUPPORT_CONTACTS.emails[0];
const supportPhone = SUPPORT_CONTACTS.phones[0];

export function SupportHero() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-center mb-10 sm:mb-14"
    >
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-medium mb-6">
        <span className="size-2 rounded-full bg-green-500 animate-pulse" />
        24/7 SUPPORT
      </div>

      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-tx-heading tracking-tight mb-4">
        💙 TuneX Support
      </h1>

      <h2 className="text-xl sm:text-2xl font-semibold text-violet-200/90 mb-4">
        We&apos;re Always Here to Help
      </h2>

      <p className="text-base sm:text-lg text-violet-300/70 max-w-2xl mx-auto mb-6 leading-relaxed">
        Having a problem with TuneX? Don&apos;t worry!
      </p>

      <p className="text-sm sm:text-base text-violet-300/50 max-w-2xl mx-auto mb-6 leading-relaxed">
        Whether you&apos;re having trouble with music playback, your account, playlists,
        artists, movies, downloads, or anything else — feel free to reach out to us.
        Tell us what&apos;s happening and we&apos;ll do our best to help.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-violet-300/50">
        <span className="flex items-center gap-2">
          <MessageCircle className="size-4 text-cyan-400" />
          Message Support
        </span>
        <span className="flex items-center gap-2">
          <Clock className="size-4 text-green-400" />
          Anytime
        </span>
        <span className="flex items-center gap-2">
          <Headphones className="size-4 text-blue-400" />
          Friendly Team
        </span>
      </div>
    </motion.div>
  );
}

export function SupportReassurance() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-center mb-10 sm:mb-14"
    >
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
        <Heart className="size-3.5" />
        YOUR PROBLEM MATTERS
      </div>

      <h3 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-tight mb-3">
        ❤️ Your Problem Matters to Us
      </h3>

      <p className="text-sm sm:text-base text-violet-300/70 max-w-2xl mx-auto mb-4 leading-relaxed">
        We understand that technical problems can be frustrating. Please don&apos;t worry
        or hesitate to contact us.
      </p>

      <p className="text-sm text-violet-300/50 max-w-xl mx-auto leading-relaxed">
        Tell us what happened, and we&apos;ll do our best to help.
        Whether it&apos;s a small question or a bigger issue, we&apos;re always happy
        to hear from you.
      </p>
    </motion.div>
  );
}

export function SupportFooter() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-center pt-8 pb-12 border-t border-violet-500/20/[0.06]"
    >
      <h3 className="text-lg sm:text-xl font-bold text-tx-heading tracking-tight mb-3">
        🌟 We&apos;re Glad You&apos;re Here
      </h3>

      <p className="text-sm text-violet-300/70 max-w-xl mx-auto mb-6 leading-relaxed">
        Thank you for using TuneX! If you ever need help, have a suggestion, or simply
        want to share feedback, please reach out to us. We&apos;re always happy to hear
        from you.
      </p>

      <div className="mt-8 max-w-xl mx-auto rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/10 to-cyan-500/5 p-5 sm:p-6 shadow-[0_0_40px_rgba(139,92,246,0.12)]">
        <h4 className="text-base font-semibold text-tx-heading">
          Need Direct Help?
        </h4>
        <p className="mt-1 text-xs text-violet-300/60">
          Our support team is always ready to assist you.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3 text-xs">
          <a
            href={`mailto:${supportEmail}`}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-400/10 px-4 py-2.5 font-medium text-tx-link transition-all hover:bg-violet-400/20 hover:text-tx-hover"
          >
            <Mail className="size-4 text-cyan-400" />
            <span>{supportEmail}</span>
          </a>
          <a
            href={`tel:${supportPhone.value}`}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-400/10 px-4 py-2.5 font-medium text-tx-link transition-all hover:bg-violet-400/20 hover:text-tx-hover"
          >
            <Phone className="size-4 text-green-400" />
            <span>{supportPhone.display}</span>
          </a>
        </div>
      </div>

      <p className="mt-8 text-sm text-violet-300/50">
        Take care, and enjoy your music! 🎵❤️
      </p>
    </motion.div>
  );
}