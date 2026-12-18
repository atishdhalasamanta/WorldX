import { SupportHero } from "@/components/support/SupportHero";
import { SupportReassurance } from "@/components/support/SupportHero";
import { SupportFooter } from "@/components/support/SupportHero";
import { SupportChannelGrid } from "@/components/support/SupportChannelGrid";
import { SupportQuickHelp } from "@/components/support/SupportQuickHelp";
import { SupportSearchHelp } from "@/components/support/SupportSearchHelp";
import { SupportFAQ } from "@/components/support/SupportFAQ";
import { SupportTicketForm } from "@/components/support/SupportTicketForm";
import { SupportTicketList } from "@/components/support/SupportTicketList";
import { SupportDownloadHelp } from "@/components/support/SupportDownloadHelp";
import { SupportFeatureRequest } from "@/components/support/SupportFeatureRequest";
import { SupportFeedback } from "@/components/support/SupportFeedback";

export default function SupportPage() {
  return (
    <div className="py-8 sm:py-12 bg-[#090b18]">
      <SupportHero />

      <div className="mb-10 sm:mb-14">
        <SupportSearchHelp />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportQuickHelp />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportFAQ />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportChannelGrid />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportDownloadHelp />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportTicketForm />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportTicketList />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportFeatureRequest />
      </div>

      <div className="mb-10 sm:mb-14">
        <SupportFeedback />
      </div>

      <SupportReassurance />
      <SupportFooter />
    </div>
  );
}
