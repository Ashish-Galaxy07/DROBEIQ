import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { WardrobeItemForm } from "@/components/wardrobe/wardrobe-item-form";

export const metadata: Metadata = {
  title: "Add Clothing",
};

export default function AddClothingPage() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-3">
        <Link
          href="/wardrobe"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Wardrobe
        </Link>
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
            Digitize Piece
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            Add Clothing Item
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload a clean photo and tag its attributes so Outfit Studio and
            Smart Picks can style it accurately.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <WardrobeItemForm />
        </CardContent>
      </Card>
    </div>
  );
}
