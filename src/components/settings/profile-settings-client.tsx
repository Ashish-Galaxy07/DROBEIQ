"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, LogOut, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { signOutAction, updateProfileAction } from "@/lib/actions/auth";
import { SEASONS, type Profile, type Season } from "@/types/database";

const STYLE_PREFERENCES = [
  "Minimalist",
  "Classic Tailored",
  "Smart Casual",
  "Relaxed Street",
  "Monochrome Editorial",
] as const;

export function ProfileSettingsClient({
  email,
  profile,
}: {
  email: string;
  profile: Profile | null;
}) {
  const [fullName, setFullName] = useState(
    profile?.full_name ?? email.split("@")[0] ?? ""
  );
  const [stylePreference, setStylePreference] = useState(
    profile?.style_preference ?? "Minimalist"
  );
  const [defaultSeason, setDefaultSeason] = useState<Season>(
    profile?.default_season ?? "All-Season"
  );
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await updateProfileAction({
        full_name: fullName,
        style_preference: stylePreference,
        default_season: defaultSeason,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success("Profile preferences updated.");
    });
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-taupe" />
            <CardTitle className="font-serif text-2xl font-medium">
              Personal Profile
            </CardTitle>
          </div>
          <CardDescription>
            Customize your profile details and default recommendation preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Account Email</Label>
              <Input id="email" value={email} disabled className="bg-muted/60" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Style Direction</Label>
                <Select
                  value={stylePreference}
                  onValueChange={setStylePreference}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    {STYLE_PREFERENCES.map((style) => (
                      <SelectItem key={style} value={style}>
                        {style}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Default Season Focus</Label>
                <Select
                  value={defaultSeason}
                  onValueChange={(value) => setDefaultSeason(value as Season)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select season" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEASONS.map((season) => (
                      <SelectItem key={season} value={season}>
                        {season}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={isPending}>
                <Check className="h-4 w-4" />
                {isPending ? "Saving Changes..." : "Save Preferences"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-taupe" />
            <CardTitle className="font-serif text-xl font-medium">
              Privacy & Session
            </CardTitle>
          </div>
          <CardDescription>
            Your wardrobe photos, outfits, and calendar plans are isolated to
            your authenticated account with row-level security.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Separator />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Sign out of CLOSETIQ
              </p>
              <p className="text-xs text-muted-foreground">
                Ends your current authenticated session on this browser.
              </p>
            </div>
            <form action={signOutAction}>
              <Button type="submit" variant="outline">
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
