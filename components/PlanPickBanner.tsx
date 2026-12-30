"use client";

import Link from "next/link";
import { formatDay } from "@/lib/ids";
import type { PlannedMeal } from "@/lib/types";

export function PlanPickBanner({ meal }: { meal: PlannedMeal | null }) {
  if (!meal) return null;
  return (
    <div className="card plan-pick-banner">
      <p>
        Choosing dinner for <strong>{formatDay(meal.date)}</strong>
      </p>
      <Link className="text-btn" href={`/plan?focus=${meal.date}`}>
        Back to plan
      </Link>
    </div>
  );
}
