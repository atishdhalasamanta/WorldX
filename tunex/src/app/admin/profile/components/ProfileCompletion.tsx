"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Circle } from "lucide-react";

interface AdminProfile {
  profile_completion: number;
  avatar_url: string | null;
  cover_url: string | null;
  phone: string | null;
  address: string | null;
  bio: string | null;
  email_verified: boolean;
  secret_code_enabled: boolean;
  two_factor_enabled: boolean;
  country: string | null;
  city: string | null;
}

interface ProfileCompletionProps {
  profile: AdminProfile;
}

export default function ProfileCompletion({ profile }: ProfileCompletionProps) {
  const completionItems = [
    { label: "Profile Picture", completed: !!profile.avatar_url },
    { label: "Cover Image", completed: !!profile.cover_url },
    { label: "Phone Number", completed: !!profile.phone },
    { label: "Address", completed: !!profile.address },
    { label: "Bio", completed: !!profile.bio },
    { label: "Email Verified", completed: profile.email_verified },
    { label: "Secret Code", completed: profile.secret_code_enabled },
    { label: "Two-Factor Auth", completed: profile.two_factor_enabled },
    { label: "Country", completed: !!profile.country },
    { label: "City", completed: !!profile.city },
  ];

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardContent className="p-6">
        <div className="flex items-center gap-6">
          {/* Circular Progress */}
          <div className="relative w-24 h-24">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="rgba(255,228,230,0.1)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="url(#gradient)"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - profile.profile_completion / 100)}`}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#7c3aed" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-tx-heading">{profile.profile_completion}%</span>
            </div>
          </div>

          {/* Completion Items */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-tx-heading mb-3">Profile Completion</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {completionItems.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-sm">
                  {item.completed ? (
                    <CheckCircle className="w-4 h-4 text-cyan-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-violet-300/50" />
                  )}
                  <span className={item.completed ? "text-tx-primary" : "text-violet-300/70"}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Linear Progress */}
        <div className="mt-4">
          <Progress value={profile.profile_completion} className="h-2 bg-violet-950/30" />
        </div>
      </CardContent>
    </Card>
  );
}
