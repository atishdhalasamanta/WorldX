"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/tunex-auth/GoogleIcon";
import { Link2, Unlink, Loader2 } from "lucide-react";

export interface ConnectedAccountInfo {
  connected?: boolean;
  email?: string | null;
  connected_at?: string;
}

interface ConnectedAccountsProps {
  profile: {
    id: string;
    connected_accounts: Record<string, ConnectedAccountInfo>;
  };
  onRefresh: () => void;
}

type ConnectionState = "loading" | "connected" | "disconnected" | "unknown";

export default function ConnectedAccounts({ profile: _profile, onRefresh }: ConnectedAccountsProps) {
  const [state, setState] = useState<ConnectionState>("loading");
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [hasOtherIdentity, setHasOtherIdentity] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleIdentityRef, setGoogleIdentityRef] = useState<{
    user_id?: string;
    id?: string;
  } | null>(null);

  const refreshGoogleState = async () => {
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const googleIdentity = user?.identities?.find(
        (identity) => identity.provider === "google"
      );

      if (googleIdentity) {
        setState("connected");
        setGoogleEmail(
          (googleIdentity.identity_data as { email?: string } | undefined)?.email ||
            user?.email ||
            null
        );
        setGoogleIdentityRef({
          user_id: (googleIdentity as { user_id?: string }).user_id,
          id: googleIdentity.id,
        });
        setHasOtherIdentity(
          Boolean(user?.identities?.some((identity) => identity.provider !== "google"))
        );
      } else {
        setState("disconnected");
        setGoogleEmail(null);
        setGoogleIdentityRef(null);
        setHasOtherIdentity(false);
      }
    } catch {
      setState("unknown");
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshGoogleState();
  }, []);

  const handleConnect = async () => {
    setActionLoading(true);
    setError(null);

    try {
      const { error: linkError } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin/profile`,
        },
      });

      if (linkError) {
        setError(linkError.message || "Failed to connect Google account.");
        setActionLoading(false);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to connect Google account.";
      setError(message);
      setActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setActionLoading(true);
    setError(null);

    if (!googleIdentityRef?.id) {
      setError("Google account is not connected.");
      setActionLoading(false);
      return;
    }

    if (!hasOtherIdentity) {
      setError("Google is your only connected sign-in method.");
      setActionLoading(false);
      return;
    }

    try {
      const { error: unlinkError } = await supabase.auth.unlinkIdentity(
        googleIdentityRef as Parameters<typeof supabase.auth.unlinkIdentity>[0]
      );

      if (unlinkError) {
        setError(unlinkError.message || "Failed to disconnect Google account.");
        setActionLoading(false);
        return;
      }

      toast.success("Google account disconnected.");
      await refreshGoogleState();
      onRefresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to disconnect Google account.";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };

  const isConnected = state === "connected";
  const isLoadingState = state === "loading";
  const canDisconnect = isConnected && hasOtherIdentity;

  return (
    <Card className="border-cyan-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-cyan-100 flex items-center gap-2">
          <Link2 className="w-5 h-5" />
          Connected Accounts
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Manage your connected third-party accounts
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-cyan-500/20 bg-black/30 p-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90">
                <GoogleIcon className="size-6" />
              </div>
              <div>
                <p className="text-cyan-100 font-medium">Google</p>
                <p className="text-xs text-violet-300/70">Google Account</p>
                {isLoadingState ? (
                  <p className="mt-1 flex items-center gap-2 text-xs text-violet-300/70">
                    <Loader2 className="size-3 animate-spin" />
                    Checking connection...
                  </p>
                ) : isConnected ? (
                  <div className="mt-1 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
                      <span className="inline-flex size-1.5 rounded-full bg-emerald-400" />
                      Connected
                    </span>
                    {googleEmail && (
                      <span className="text-xs text-violet-300/70">{googleEmail}</span>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-violet-300/70">Not connected</p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              {error && <p className="text-xs text-red-400">{error}</p>}
              {isConnected ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnect}
                  disabled={actionLoading || !canDisconnect}
                  className="border-red-500/40 text-red-300 hover:bg-red-500/10 disabled:opacity-60"
                >
                  {actionLoading ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Unlink className="mr-2 size-4" />
                  )}
                  Disconnect
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConnect}
                  disabled={actionLoading}
                  className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 disabled:opacity-60"
                >
                  {actionLoading ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Link2 className="mr-2 size-4" />
                  )}
                  Connect Google
                </Button>
              )}
              {isConnected && !canDisconnect && (
                <p className="text-[11px] text-violet-300/70">
                  Google is your only connected sign-in method.
                </p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
