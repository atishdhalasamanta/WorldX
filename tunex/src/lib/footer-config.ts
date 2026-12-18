export const footerConfig = {
  companyName: "WorldX",
  companyUrl: "",
  productName: "TuneX",
  year: 2026,
  tagline: "Your sound. Your world.",
  description:
    "Discover, stream and experience music in a new dimension.",
  builtTagline: "Creators of modern digital experiences.",
  socials: [
    {
      name: "Instagram",
      href: "https://www.instagram.com/mr.a.2029/",
      icon: "Instagram" as const,
    },
    {
      name: "Facebook",
      href: "https://www.facebook.com/BabaYaga2001",
      icon: "Facebook" as const,
    },
    {
      name: "Threads",
      href: "https://www.threads.com/@mr.a.2029?hl=en",
      icon: "Threads" as const,
    },
    {
      name: "LinkedIn",
      href: "https://www.linkedin.com/in/atish-dhala-samanta-2b20ab233/",
      icon: "LinkedIn" as const,
    },
  ],
  links: {
    explore: [
      { label: "Discover", href: "/discover" },
      { label: "Artists", href: "/artists" },
      { label: "Playlists", href: "/playlists" },
    ],
    library: [
      { label: "Favorites", href: "/favorites" },
      { label: "Downloads", href: "/download" },
      { label: "Recently Played", href: "/recently-played" },
    ],
    support: [
      { label: "Help Center", href: "/support" },
      { label: "Contact Us", href: "/contact" },
      { label: "Report an Issue", href: "/report-issue" },
      { label: "FAQs", href: "/faqs" },
    ],
  },
  legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Copyright", href: "/copyright" },
    { label: "Cookies", href: "/cookies" },
  ],
} as const;

export type FooterConfig = typeof footerConfig;
