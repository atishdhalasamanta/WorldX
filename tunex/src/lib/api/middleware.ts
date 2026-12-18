import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Simple in-memory rate limiter (for production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export function rateLimit(identifier: string, config: RateLimitConfig = { windowMs: 60000, maxRequests: 100 }) {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + config.windowMs,
    });
    return { success: true, remaining: config.maxRequests - 1 };
  }

  if (record.count >= config.maxRequests) {
    return { success: false, remaining: 0, resetTime: record.resetTime };
  }

  record.count++;
  return { success: true, remaining: config.maxRequests - record.count };
}

export async function withAuth(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Missing or invalid authorization header" },
      { status: 401 }
    );
  }

  const token = authHeader.substring(7);
  
  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Invalid token" },
        { status: 401 }
      );
    }

    return { success: true, user };
  } catch {
    return NextResponse.json(
      { error: "Unauthorized", message: "Token validation failed" },
      { status: 401 }
    );
  }
}

export async function withAdminAuth(request: NextRequest) {
  const authResult = await withAuth(request);
  
  if (authResult instanceof NextResponse) {
    return authResult;
  }

  // Check if user is an admin
  const { data: admin } = await supabaseAdmin
    .from("admin_accounts")
    .select("*")
    .eq("supabase_user_id", authResult.user.id)
    .single();

  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden", message: "Admin access required" },
      { status: 403 }
    );
  }

  return { success: true, user: authResult.user, admin };
}

export function withRateLimit(identifier: string, config?: RateLimitConfig) {
  const result = rateLimit(identifier, config);
  
  if (!result.success) {
    return NextResponse.json(
      { 
        error: "Too Many Requests", 
        message: "Rate limit exceeded",
        resetTime: result.resetTime 
      },
      { 
        status: 429,
        headers: {
          "X-RateLimit-Limit": config?.maxRequests.toString() || "100",
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": (result.resetTime || Date.now() + 60000).toString(),
        }
      }
    );
  }

  return null;
}

export function handleApiError(error: unknown) {
  console.error("API Error:", error);

  if (error instanceof Error) {
    return NextResponse.json(
      { error: "Internal Server Error", message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: "Internal Server Error", message: "An unexpected error occurred" },
    { status: 500 }
  );
}

export function validateRequired<T extends Record<string, unknown>>(data: T, fields: (keyof T)[]) {
  const missing = fields.filter(field => !data[field]);
  
  if (missing.length > 0) {
    return {
      valid: false,
      missing: missing as string[],
      error: `Missing required fields: ${missing.join(", ")}`
    };
  }

  return { valid: true };
}

export function validateEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function sanitizeInput(input: string) {
  return input.trim().replace(/[<>]/g, "");
}
