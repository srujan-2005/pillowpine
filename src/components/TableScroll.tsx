import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Every table sits in one of these: on a narrow screen the table keeps a readable width
 * and scrolls sideways inside the box, so the page itself never does.
 */
export function TableScroll({
  children,
  minWidth = 560,
  className,
}: {
  children: ReactNode;
  /** The narrowest the table is drawn before it starts to scroll. */
  minWidth?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto overscroll-x-contain", className)}>
      <div style={{ minWidth }}>{children}</div>
    </div>
  );
}
