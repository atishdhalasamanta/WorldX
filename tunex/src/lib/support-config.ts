// ============================================================================
// TuneX Support Configuration
// ============================================================================
// Centralized configuration for all TuneX support contact information.
// Do NOT duplicate these values in components. Always import from here.
// ============================================================================

export const SUPPORT_CONTACTS = {
  emails: [
    "wx002368@gmail.com",
    "atishdhalasamanta@gmail.com",
    "atishdhalsamanta@gmail.com",
  ] as const,

  phones: [
    {
      display: "+91 76098 52929",
      value: "+917609852929",
    },
    {
      display: "+91 95563 06762",
      value: "+919556306762",
    },
  ] as const,

  whatsapp: [
    "+917609852929",
    "+919556306762",
  ] as const,

  telegram: {
    enabled: false,
    username: "",
    url: "",
  },

  instagram: {
    username: "mr.a.2029",
    url: "https://www.instagram.com/mr.a.2029/",
  },

  facebook: {
    username: "BabaYaga2001",
    url: "https://www.facebook.com/BabaYaga2001",
  },

  threads: {
    username: "mr.a.2029",
    url: "https://www.threads.com/@mr.a.2029?hl=en",
  },

  snapchat: {
    username: "atish2022504",
    url: "https://www.snapchat.com/add/atish2022504?share_id=pz8rDjs_qVQ&locale=en-IN",
  },
} as const;

export type SupportContacts = typeof SUPPORT_CONTACTS;

export function getWhatsappUrl(phone: string): string {
  const normalized = phone.replace(/\+/g, "");
  return `https://wa.me/${normalized}`;
}

export function getTelegramUrl(username: string): string {
  const normalized = username.replace(/^@/, "");
  return `https://t.me/${normalized}`;
}