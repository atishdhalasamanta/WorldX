import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cloudinary, ensureConfigured } from "@/lib/cloudinary/server";
import { getVerifiedTransport } from "@/lib/smtp/transporter";
import { clerkClient } from "@clerk/nextjs/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface ServiceHealth {
  name: string;
  status: "healthy" | "degraded" | "unhealthy";
  latencyMs: number;
  details: string;
  error?: string;
  lastChecked: string;
}

export interface SystemHealthReport {
  overall: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  services: {
    supabase: ServiceHealth;
    clerk: ServiceHealth;
    cloudinary: ServiceHealth;
    email: ServiceHealth;
    api: ServiceHealth;
  };
  system: {
    nodeVersion: string;
    uptimeSeconds: number;
    memoryUsedMb: number;
    memoryTotalMb: number;
    environment: string;
  };
}

export async function GET() {
  const timestamp = new Date().toISOString();

  // 1. Check Supabase
  let supabaseHealth: ServiceHealth;
  const sbStart = Date.now();
  try {
    const { error } = await supabaseAdmin
      .from("settings")
      .select("id")
      .limit(1);

    const sbLatency = Date.now() - sbStart;
    if (error) {
      supabaseHealth = {
        name: "Supabase Database & Storage",
        status: "unhealthy",
        latencyMs: sbLatency,
        details: "Database query returned an error",
        error: error.message,
        lastChecked: timestamp,
      };
    } else {
      supabaseHealth = {
        name: "Supabase Database & Storage",
        status: sbLatency > 800 ? "degraded" : "healthy",
        latencyMs: sbLatency,
        details: "Service-role connection authenticated and operational",
        lastChecked: timestamp,
      };
    }
  } catch (err) {
    supabaseHealth = {
      name: "Supabase Database & Storage",
      status: "unhealthy",
      latencyMs: Date.now() - sbStart,
      details: "Connection failed",
      error: err instanceof Error ? err.message : String(err),
      lastChecked: timestamp,
    };
  }

  // 2. Check Clerk Authentication
  let clerkHealth: ServiceHealth;
  const clerkStart = Date.now();
  try {
    const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    const secretKey = process.env.CLERK_SECRET_KEY;

    if (!publishableKey || !secretKey) {
      clerkHealth = {
        name: "Clerk Authentication Service",
        status: "unhealthy",
        latencyMs: 0,
        details: "Missing API keys in environment configuration",
        error: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY or CLERK_SECRET_KEY is undefined",
        lastChecked: timestamp,
      };
    } else {
      const client = await clerkClient();
      const count = await client.users.getCount();
      const clerkLatency = Date.now() - clerkStart;
      clerkHealth = {
        name: "Clerk Authentication Service",
        status: clerkLatency > 1200 ? "degraded" : "healthy",
        latencyMs: clerkLatency,
        details: `${count} registered listener accounts verified`,
        lastChecked: timestamp,
      };
    }
  } catch (err) {
    clerkHealth = {
      name: "Clerk Authentication Service",
      status: "unhealthy",
      latencyMs: Date.now() - clerkStart,
      details: "Authentication API unreachable",
      error: err instanceof Error ? err.message : String(err),
      lastChecked: timestamp,
    };
  }

  // 3. Check Cloudinary Media Engine
  let cloudinaryHealth: ServiceHealth;
  const cloudStart = Date.now();
  try {
    ensureConfigured();
    const pingResult = await cloudinary.api.ping();
    const cloudLatency = Date.now() - cloudStart;
    const isOk = pingResult && pingResult.status === "ok";
    cloudinaryHealth = {
      name: "Cloudinary CDN & Media Engine",
      status: isOk ? (cloudLatency > 1500 ? "degraded" : "healthy") : "degraded",
      latencyMs: cloudLatency,
      details: `Cloud name: ${process.env.CLOUDINARY_CLOUD_NAME || "configured"} (API ping: ${pingResult?.status || "unknown"})`,
      lastChecked: timestamp,
    };
  } catch (err) {
    cloudinaryHealth = {
      name: "Cloudinary CDN & Media Engine",
      status: "unhealthy",
      latencyMs: Date.now() - cloudStart,
      details: "Media server unreachable or credentials invalid",
      error: err instanceof Error ? err.message : String(err),
      lastChecked: timestamp,
    };
  }

  // 4. Check Email Service (SMTP)
  let emailHealth: ServiceHealth;
  const emailStart = Date.now();
  try {
    const hasUser = Boolean(process.env.EMAIL_USER || process.env.SMTP_USER);
    const hasPass = Boolean(process.env.EMAIL_APP_PASSWORD || process.env.SMTP_PASSWORD);

    if (!hasUser || !hasPass) {
      emailHealth = {
        name: "Transactional Email Service (SMTP)",
        status: "unhealthy",
        latencyMs: 0,
        details: "SMTP credentials not configured in environment",
        error: "Missing EMAIL_USER or EMAIL_APP_PASSWORD",
        lastChecked: timestamp,
      };
    } else {
      const transporter = await getVerifiedTransport();
      const emailLatency = Date.now() - emailStart;
      if (transporter) {
        emailHealth = {
          name: "Transactional Email Service (SMTP)",
          status: emailLatency > 1500 ? "degraded" : "healthy",
          latencyMs: emailLatency,
          details: `Connected to ${process.env.EMAIL_HOST || "smtp.gmail.com"}`,
          lastChecked: timestamp,
        };
      } else {
        emailHealth = {
          name: "Transactional Email Service (SMTP)",
          status: "unhealthy",
          latencyMs: emailLatency,
          details: "Transporter verification failed",
          error: "Could not establish secure SMTP handshake",
          lastChecked: timestamp,
        };
      }
    }
  } catch (err) {
    emailHealth = {
      name: "Transactional Email Service (SMTP)",
      status: "unhealthy",
      latencyMs: Date.now() - emailStart,
      details: "SMTP check failed",
      error: err instanceof Error ? err.message : String(err),
      lastChecked: timestamp,
    };
  }

  // 5. Check API & Node Engine
  const memory = process.memoryUsage();
  const apiHealth: ServiceHealth = {
    name: "TuneX Next.js Core API",
    status: "healthy",
    latencyMs: 1,
    details: `Turbopack Node.js ${process.version} - ${Math.round(process.uptime())}s uptime`,
    lastChecked: timestamp,
  };

  // Compute overall status
  const statuses = [supabaseHealth.status, clerkHealth.status, cloudinaryHealth.status, emailHealth.status, apiHealth.status];
  let overall: "healthy" | "degraded" | "unhealthy" = "healthy";
  if (statuses.includes("unhealthy")) {
    overall = statuses.filter((s) => s === "unhealthy").length >= 2 ? "unhealthy" : "degraded";
  } else if (statuses.includes("degraded")) {
    overall = "degraded";
  }

  const report: SystemHealthReport = {
    overall,
    timestamp,
    services: {
      supabase: supabaseHealth,
      clerk: clerkHealth,
      cloudinary: cloudinaryHealth,
      email: emailHealth,
      api: apiHealth,
    },
    system: {
      nodeVersion: process.version,
      uptimeSeconds: Math.round(process.uptime()),
      memoryUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
      memoryTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
      environment: process.env.NODE_ENV || "development",
    },
  };

  return NextResponse.json({ success: true, data: report });
}
