"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock, Mail } from "lucide-react";

import { AdminAuthShell } from "@/components/admin-approval/shell";

function RegistrationSuccessContent() {
  const params = useSearchParams();
  const email = params.get("email");

  return (
    <AdminAuthShell>
      <div className="flex flex-col items-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Clock className="size-8" />
        </div>

        <h1 className="text-2xl font-bold text-heading">
          Registration request submitted successfully.
        </h1>
        <p className="mt-3 text-base text-secondary-text">
          Waiting for Company Approval.
        </p>

        <div className="mt-6 w-full rounded-2xl border border-border bg-violet-950/40 p-4 text-sm text-muted-foreground">
          {email ? (
            <p className="flex items-center justify-center gap-2">
              <Mail className="size-4" /> A request for{" "}
              <span className="font-medium text-foreground">{email}</span> has
              been sent to the company administrator.
            </p>
          ) : (
            <p>
              A request has been sent to the company administrator for review.
            </p>
          )}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          You will be able to log in once your request is approved.{" "}
          <Link href="/admin/login" className="text-link hover:underline">
            Go to login
          </Link>
        </p>
      </div>
    </AdminAuthShell>
  );
}

export default function RegistrationSuccessPage() {
  return (
    <Suspense fallback={<AdminAuthShell />}>
      <RegistrationSuccessContent />
    </Suspense>
  );
}
