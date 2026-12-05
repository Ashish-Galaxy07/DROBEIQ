import { Suspense } from "react";
import type { Metadata } from "next";
import { ProfileSettingsClient } from "@/components/settings/profile-settings-client";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserProfile } from "@/lib/data/wardrobe";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsLoader() {
  const { email, profile } = await getUserProfile();
  return <ProfileSettingsClient email={email} profile={profile} />;
}

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Account
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          Settings &amp; Profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your styling defaults and account session.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6 max-w-2xl">
            <Skeleton className="h-[380px] w-full rounded-xl" />
            <Skeleton className="h-[160px] w-full rounded-xl" />
          </div>
        }
      >
        <SettingsLoader />
      </Suspense>
    </div>
  );
}
