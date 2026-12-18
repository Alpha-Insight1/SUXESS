"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Wraps wide/long tables so the page stays tidy on mobile and large datasets. */
export function ScrollableTable({
  children,
  maxHeightClass = "max-h-[32rem]",
  className,
}: {
  children: ReactNode;
  maxHeightClass?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-auto border border-gray-200 rounded-xl bg-white",
        maxHeightClass,
        className
      )}
    >
      {children}
    </div>
  );
}
