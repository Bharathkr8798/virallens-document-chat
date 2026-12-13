import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-border bg-background text-foreground",
        brand: "border-primary/20 bg-primary/5 text-primary",
        cream: "border-[#efe3c8] bg-secondary text-foreground",
        success: "border-success/25 bg-success/10 text-success",
        warning: "border-warning/30 bg-[#fff3dc] text-warning",
        destructive: "border-destructive/40 bg-destructive/10 text-[#b92f12]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
