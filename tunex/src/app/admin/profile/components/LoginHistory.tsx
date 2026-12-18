"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { History, MapPin, Monitor, Clock, CheckCircle } from "lucide-react";
import { format, isValid } from "date-fns";

interface LoginHistoryProps {
  adminId: string;
}

interface LoginActivity {
  id: string;
  login_at: string;
  logout_at: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  browser: string | null;
  operating_system: string | null;
  device_type: string | null;
  ip_address: string | null;
  session_duration: number | null;
}

export default function LoginHistory({ adminId: _adminId }: LoginHistoryProps) {
  const [loading, setLoading] = useState(true);
  const [loginHistory, setLoginHistory] = useState<LoginActivity[]>([]);

  const safeFormat = (dateString: string | null | undefined, formatStr: string, fallback = "Unknown") => {
    if (!dateString) return fallback;
    const date = new Date(dateString);
    return isValid(date) ? format(date, formatStr) : fallback;
  };

  const loadLoginHistory = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/login-activity?role=admin&limit=50`);

      if (!response.ok) {
        throw new Error(`Failed to fetch login history: ${response.status}`);
      }

      const result = await response.json();
      setLoginHistory(result.data || []);
    } catch (error) {
      console.error("Error loading login history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadLoginHistory();
  }, [loadLoginHistory]);

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "N/A";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <History className="w-5 h-5" />
            Login History
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            View your recent login activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <History className="w-5 h-5" />
          Login History
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          View your recent login activity with location and device information
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loginHistory.length === 0 ? (
          <div className="text-center py-8 text-violet-300/70">
            <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No login history available</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-violet-500/20 hover:bg-transparent">
                  <TableHead className="text-violet-300/70">Login Time</TableHead>
                  <TableHead className="text-violet-300/70">Logout Time</TableHead>
                  <TableHead className="text-violet-300/70">Location</TableHead>
                  <TableHead className="text-violet-300/70">Device</TableHead>
                  <TableHead className="text-violet-300/70">IP Address</TableHead>
                  <TableHead className="text-violet-300/70">Duration</TableHead>
                  <TableHead className="text-violet-300/70">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loginHistory.map((login) => (
                  <TableRow key={login.id} className="border-violet-500/20 hover:bg-violet-950/40">
                    <TableCell className="text-tx-primary">
                      {safeFormat(login.login_at, "MMM dd, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="text-violet-300/70">
                      {login.logout_at ? safeFormat(login.logout_at, "MMM dd, yyyy HH:mm") : "Active"}
                    </TableCell>
                    <TableCell className="text-violet-300/70">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        <span>
                          {[login.city, login.state, login.country].filter(Boolean).join(", ") || "Unknown"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-violet-300/70">
                      <div className="flex items-center gap-2">
                        <Monitor className="w-4 h-4" />
                        <div className="flex flex-col">
                          <span className="text-xs">{login.browser || "Unknown"}</span>
                          <span className="text-xs text-violet-300/50">{login.operating_system || "Unknown OS"}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-violet-300/70 font-mono text-xs">
                      {login.ip_address || "N/A"}
                    </TableCell>
                    <TableCell className="text-violet-300/70">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {formatDuration(login.session_duration)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {login.logout_at ? (
                          <Badge variant="outline" className="border-cyan-500/50 text-cyan-400">
                            <CheckCircle className="w-3 h-3 mr-1" />
                          Completed
                        </Badge>
                      ) : (
                          <Badge className="bg-cyan-600">
                            Active
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
