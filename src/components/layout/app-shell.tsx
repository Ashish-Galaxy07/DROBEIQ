"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  CalendarDays,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Shirt,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/wardrobe", label: "My Wardrobe", icon: Shirt },
  { href: "/wardrobe/add", label: "Add Clothing", icon: Plus },
  { href: "/studio", label: "Outfit Studio", icon: Layers },
  { href: "/recommendations", label: "Smart Picks", icon: Sparkles },
  { href: "/stylist", label: "AI Stylist", icon: WandSparkles },
  { href: "/planner", label: "Outfit Planner", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/studio", label: "Studio", icon: Layers },
  { href: "/recommendations", label: "Picks", icon: Sparkles },
  { href: "/planner", label: "Planner", icon: CalendarDays },
] as const;

export function AppShell({
  children,
  userSummary,
}: {
  children: ReactNode;
  userSummary: ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/wardrobe") {
      return pathname === "/wardrobe";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card/80 backdrop-blur-xs">
        <div className="flex h-20 items-center px-6 border-b border-border/70">
          <BrandLogo href="/dashboard" subtitle />
        </div>

        <nav
          aria-label="Primary Navigation"
          className="flex-1 space-y-1 px-3 py-6 overflow-y-auto"
        >
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">{userSummary}</div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md lg:hidden">
          <BrandLogo href="/dashboard" />
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost">
              <Link href="/stylist">
                <WandSparkles className="h-3.5 w-3.5" />
                Stylist
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/wardrobe/add">
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>IQ</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href="/stylist">
                    <WandSparkles className="h-4 w-4" />
                    AI Stylist
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="h-4 w-4" />
                    Settings & Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    void signOutAction();
                  }}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-8 sm:py-8 lg:px-10 lg:py-10 lg:pb-12 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    active && "stroke-[2.25]"
                  )}
                />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
