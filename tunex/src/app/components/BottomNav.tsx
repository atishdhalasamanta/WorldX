"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import { Home, Compass, Search, Library, User } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function BottomNav() {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();

  const NAV_ITEMS: NavItem[] = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/search", label: "Search", icon: Search },
    { href: "/library", label: "Library", icon: Library },
    { href: isSignedIn ? "/profile" : "/role", label: isSignedIn ? "Profile" : "Sign In", icon: User },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden pb-[env(safe-area-inset-bottom)] pointer-events-none select-none"
    >
      <div className="mx-auto max-w-lg px-3 pb-1.5 pointer-events-auto">
        <div className="flex items-center justify-around rounded-[24px] border border-[#263451] bg-[#111A32]/95 px-1 py-1.5 shadow-[0_-8px_32px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2.5 py-1 min-w-[3.25rem] min-h-[44px] transition-all duration-200 outline-none",
                  active
                    ? "text-[#06B6D4]"
                    : "text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B]"
                )}
                aria-current={active ? "page" : undefined}
              >
                <div
                  className={cn(
                    "grid size-6 place-items-center rounded-xl transition-all duration-200",
                    active
                      ? "bg-[#06B6D4]/15 text-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.35)]"
                      : "bg-transparent"
                  )}
                >
                  {item.href === "/" ? (
                    <Logo variant="icon" size={18} alt="TuneX Logo" glow={active} />
                  ) : (
                    <Icon className="size-4" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-[10px] font-medium leading-none transition-colors duration-200",
                    active ? "text-[#06B6D4] font-semibold" : "text-[#8291AA]"
                  )}
                >
                  {item.label}
                </span>
                {active && (
                  <span className="mt-0.5 size-1 rounded-full bg-[#06B6D4] shadow-[0_0_6px_#06b6d4]" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
