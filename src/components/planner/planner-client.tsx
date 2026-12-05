"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { OutfitThumbnailStrip } from "@/components/outfits/outfit-composition";
import {
  createOutfitPlanAction,
  deleteOutfitPlanAction,
  updateOutfitPlanAction,
} from "@/lib/actions/planner";
import {
  cn,
  formatShortDate,
  getStartOfWeek,
  getWeekDates,
  toISODate,
} from "@/lib/utils";
import type { OutfitPlan, OutfitWithItems } from "@/types/database";

export function PlannerClient({
  initialPlans,
  outfits,
  initialTodayIso,
}: {
  initialPlans: OutfitPlan[];
  outfits: OutfitWithItems[];
  initialTodayIso: string;
}) {
  const router = useRouter();
  const [plans, setPlans] = useState<OutfitPlan[]>(initialPlans);
  const [weekStart, setWeekStart] = useState<Date>(() => {
    const [y, m, d] = initialTodayIso.split("-").map(Number);
    return getStartOfWeek(new Date(y, m - 1, d));
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<OutfitPlan | null>(null);
  const [selectedDate, setSelectedDate] = useState(initialTodayIso);
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>(
    outfits[0]?.id ?? ""
  );
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const weekRangeLabel = useMemo(() => {
    const first = weekDates[0];
    const last = weekDates[6];
    const firstText = first.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const lastText = last.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${firstText} – ${lastText}`;
  }, [weekDates]);

  const plansByDate = useMemo(() => {
    const map = new Map<string, OutfitPlan[]>();
    for (const plan of plans) {
      const list = map.get(plan.planned_date) ?? [];
      list.push(plan);
      map.set(plan.planned_date, list);
    }
    return map;
  }, [plans]);

  const upcomingPlans = useMemo(
    () =>
      plans
        .filter((p) => p.planned_date >= initialTodayIso)
        .sort((a, b) => a.planned_date.localeCompare(b.planned_date)),
    [plans, initialTodayIso]
  );

  const shiftWeek = (offsetDays: number) => {
    setWeekStart(
      (prev) =>
        new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + offsetDays)
    );
  };

  const resetToThisWeek = () => {
    const [y, m, d] = initialTodayIso.split("-").map(Number);
    setWeekStart(getStartOfWeek(new Date(y, m - 1, d)));
  };

  const openAssignModal = (isoDate: string) => {
    setEditingPlan(null);
    setSelectedDate(isoDate);
    setSelectedOutfitId(outfits[0]?.id ?? "");
    setNotes("");
    setModalOpen(true);
  };

  const openEditModal = (plan: OutfitPlan) => {
    setEditingPlan(plan);
    setSelectedDate(plan.planned_date);
    setSelectedOutfitId(plan.outfit_id);
    setNotes(plan.notes ?? "");
    setModalOpen(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOutfitId) {
      toast.error("Please select an outfit.");
      return;
    }

    startTransition(async () => {
      const payload = {
        outfit_id: selectedOutfitId,
        planned_date: selectedDate,
        notes: notes || null,
      };

      if (editingPlan) {
        const res = await updateOutfitPlanAction(editingPlan.id, payload);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        const matchedOutfit = outfits.find((o) => o.id === selectedOutfitId);
        if (matchedOutfit) {
          setPlans((prev) =>
            prev.map((p) =>
              p.id === editingPlan.id
                ? {
                    ...p,
                    outfit_id: selectedOutfitId,
                    planned_date: selectedDate,
                    notes: notes || null,
                    outfit: matchedOutfit,
                  }
                : p
            )
          );
        }
        toast.success("Outfit plan updated.");
      } else {
        const res = await createOutfitPlanAction(payload);
        if (res.error || !res.id) {
          toast.error(res.error ?? "Failed to schedule outfit.");
          return;
        }
        const matchedOutfit = outfits.find((o) => o.id === selectedOutfitId);
        if (matchedOutfit) {
          setPlans((prev) => [
            ...prev,
            {
              id: res.id!,
              user_id: matchedOutfit.user_id,
              outfit_id: selectedOutfitId,
              planned_date: selectedDate,
              notes: notes || null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              outfit: matchedOutfit,
            },
          ]);
        }
        toast.success(`Outfit scheduled for ${formatShortDate(selectedDate)}.`);
      }

      setModalOpen(false);
      router.refresh();
    });
  };

  const handleDeletePlan = (plan: OutfitPlan) => {
    startTransition(async () => {
      const res = await deleteOutfitPlanAction(plan.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
      toast.success("Planned outfit removed.");
      router.refresh();
    });
  };

  if (outfits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <CalendarDays className="mx-auto h-7 w-7 text-taupe" />
        <h2 className="mt-4 font-serif text-2xl font-medium">
          Save an outfit before planning your week
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Create an outfit in Outfit Studio or save a Smart Pick first—then
          assign your looks across the weekly calendar.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/studio">
              <Layers className="h-4 w-4" />
              Open Outfit Studio
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/recommendations">Browse Smart Picks</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Week Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous week"
            onClick={() => shiftWeek(-7)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetToThisWeek}
          >
            This Week
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next week"
            onClick={() => shiftWeek(7)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="ml-2 font-serif text-xl font-medium text-foreground">
            {weekRangeLabel}
          </span>
        </div>

        <Button
          type="button"
          onClick={() => openAssignModal(initialTodayIso)}
        >
          <Plus className="h-4 w-4" />
          Plan Outfit
        </Button>
      </div>

      {/* 7-Day Weekly Calendar Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
        {weekDates.map((dateObj) => {
          const iso = toISODate(dateObj);
          const dayPlans = plansByDate.get(iso) ?? [];
          const isToday = iso === initialTodayIso;
          const weekday = dateObj.toLocaleDateString("en-US", {
            weekday: "short",
          });
          const dayNum = dateObj.getDate();

          return (
            <div
              key={iso}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-3.5 min-h-[220px] transition-colors",
                isToday
                  ? "border-taupe bg-[#F7F3EC]"
                  : "border-border bg-card"
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-border/70 pb-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      {weekday}
                    </p>
                    <p className="font-serif text-2xl font-medium text-foreground leading-none mt-0.5">
                      {dayNum}
                    </p>
                  </div>
                  {isToday && (
                    <Badge variant="default" className="text-[10px]">
                      Today
                    </Badge>
                  )}
                </div>

                {dayPlans.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Unplanned
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {dayPlans.map((plan) => (
                      <div
                        key={plan.id}
                        className="rounded-xl border border-border bg-background/90 p-2.5 space-y-2"
                      >
                        <OutfitThumbnailStrip outfit={plan.outfit} />
                        <div>
                          <p className="text-xs font-medium text-foreground line-clamp-1">
                            {plan.outfit.name}
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.1em] text-taupe">
                            {plan.outfit.occasion}
                          </p>
                          {plan.notes && (
                            <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                              {plan.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-end gap-1 pt-1 border-t border-border/60">
                          <button
                            type="button"
                            aria-label={`Edit plan for ${plan.outfit.name}`}
                            onClick={() => openEditModal(plan)}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove plan for ${plan.outfit.name}`}
                            onClick={() => handleDeletePlan(plan)}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openAssignModal(iso)}
                className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-border py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-taupe hover:text-foreground cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Assign
              </button>
            </div>
          );
        })}
      </div>

      {/* Upcoming Plans List */}
      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl font-medium">
            Upcoming Outfit Plans
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingPlans.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No outfits scheduled from today onward. Click Assign on any day
              above to plan ahead.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {upcomingPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-28 shrink-0">
                      <p className="font-mono text-xs font-medium text-foreground">
                        {formatShortDate(plan.planned_date)}
                      </p>
                    </div>
                    <OutfitThumbnailStrip outfit={plan.outfit} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {plan.outfit.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {plan.outfit.occasion}
                        {plan.notes ? ` · ${plan.notes}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(plan)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDeletePlan(plan)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assign / Edit Plan Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? "Edit Planned Outfit" : "Assign Outfit to Date"}
            </DialogTitle>
            <DialogDescription>
              Schedule a saved outfit from your studio onto your weekly
              calendar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSavePlan} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan-date">Date</Label>
              <Input
                id="plan-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Saved Outfit</Label>
              <Select
                value={selectedOutfitId}
                onValueChange={setSelectedOutfitId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose an outfit" />
                </SelectTrigger>
                <SelectContent>
                  {outfits.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name} ({o.occasion})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="plan-notes">Reminder / Event Note (Optional)</Label>
              <Textarea
                id="plan-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Client presentation, evening dinner, campus lecture..."
                className="min-h-[72px]"
                maxLength={300}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingPlan ? "Save Changes" : "Schedule Outfit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
