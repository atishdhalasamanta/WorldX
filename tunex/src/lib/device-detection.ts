/**
 * Device and Browser Detection Utilities
 * Parses user-agent strings to extract device, browser, and OS information
 */

export interface DeviceInfo {
  browser: string;
  browser_version: string;
  operating_system: string;
  device_type: "desktop" | "mobile" | "tablet" | "unknown";
  screen_resolution: string | null;
}

export function parseUserAgent(userAgent: string): DeviceInfo {
  const ua = userAgent.toLowerCase();
  
  // Browser detection
  let browser = "Unknown";
  let browser_version = "Unknown";
  
  if (ua.includes("chrome") && !ua.includes("edg")) {
    browser = "Chrome";
    const match = ua.match(/chrome\/(\d+\.\d+\.\d+\.\d+)/);
    if (match) browser_version = match[1];
  } else if (ua.includes("safari") && !ua.includes("chrome")) {
    browser = "Safari";
    const match = ua.match(/version\/(\d+\.\d+)/);
    if (match) browser_version = match[1];
  } else if (ua.includes("firefox")) {
    browser = "Firefox";
    const match = ua.match(/firefox\/(\d+\.\d+)/);
    if (match) browser_version = match[1];
  } else if (ua.includes("edg")) {
    browser = "Edge";
    const match = ua.match(/edg\/(\d+\.\d+\.\d+\.\d+)/);
    if (match) browser_version = match[1];
  } else if (ua.includes("opr") || ua.includes("opera")) {
    browser = "Opera";
    const match = ua.match(/(?:opr|opera)\/(\d+\.\d+)/);
    if (match) browser_version = match[1];
  }
  
  // OS detection
  let operating_system = "Unknown";
  
  if (ua.includes("windows")) {
    if (ua.includes("windows nt 10.0")) operating_system = "Windows 10/11";
    else if (ua.includes("windows nt 6.3")) operating_system = "Windows 8.1";
    else if (ua.includes("windows nt 6.2")) operating_system = "Windows 8";
    else if (ua.includes("windows nt 6.1")) operating_system = "Windows 7";
    else operating_system = "Windows";
  } else if (ua.includes("mac os x")) {
    const match = ua.match(/mac os x (\d+[._]\d+)/);
    if (match) operating_system = `macOS ${match[1].replace("_", ".")}`;
    else operating_system = "macOS";
  } else if (ua.includes("linux")) {
    if (ua.includes("android")) operating_system = "Android";
    else operating_system = "Linux";
  } else if (ua.includes("android")) {
    const match = ua.match(/android (\d+\.\d+)/);
    if (match) operating_system = `Android ${match[1]}`;
    else operating_system = "Android";
  } else if (ua.includes("iphone") || ua.includes("ipad")) {
    const match = ua.match(/os (\d+[._]\d+)/);
    if (match) operating_system = `iOS ${match[1].replace("_", ".")}`;
    else operating_system = "iOS";
  }
  
  // Device type detection
  let device_type: "desktop" | "mobile" | "tablet" | "unknown" = "unknown";
  
  if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) {
    device_type = "mobile";
  } else if (ua.includes("ipad") || ua.includes("tablet")) {
    device_type = "tablet";
  } else if (ua.includes("windows") || ua.includes("macintosh") || ua.includes("linux")) {
    device_type = "desktop";
  }
  
  return {
    browser,
    browser_version,
    operating_system,
    device_type,
    screen_resolution: null, // Will be set client-side
  };
}

/**
 * Get screen resolution (client-side only)
 */
export function getScreenResolution(): string | null {
  if (typeof window === "undefined") return null;
  
  const width = window.screen.width;
  const height = window.screen.height;
  return `${width}x${height}`;
}

/**
 * Get timezone
 */
export function getTimezone(): string | null {
  if (typeof window === "undefined") return null;
  
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
