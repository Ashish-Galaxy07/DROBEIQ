import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { LogOut, Settings } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { signOutAction } from "@/lib/actions/auth";
import { getUserProfile } from "@/lib/data/wardrobe";

async function SidebarUserFooter() {
  await connection();
  const { email, profile } = await getUserProfile();
  const displayName =
    profile?.full_name?.trim() || email.split("@")[0] || "Member";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-3">
      <Link
        href="/settings"
        className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted"
      >
        <Avatar className="h-9 w-9">
          <AvatarFallback>{initials || "IQ"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </div>
        <Settings className="h-4 w-4 text-muted-foreground shrink-0" />
      </Link>

      <form action={signOutAction}>
        <button
          type="submit"
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-destructive cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </form>
    </div>
  );
}

export default function AuthenticatedLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <AppShell
      userSummary={
        <Suspense
          fallback={
            <div className="flex items-center gap-3 p-2">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          }
        >
          <SidebarUserFooter />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
