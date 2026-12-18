"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { ui } from "@clerk/ui";

export default function ClientClerkProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      ui={ui}
      signInUrl="/user/login"
      signUpUrl="/user/signup"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
