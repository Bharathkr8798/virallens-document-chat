import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  {
    variants: {
      variant: {
        default: "rounded-control bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "rounded-control bg-secondary text-secondary-foreground border border-border hover:bg-[#fff3dc]",
        outline: "rounded-control border border-border bg-background text-foreground hover:bg-secondary",
        ghost: "rounded-control text-foreground hover:bg-secondary",
        destructive: "rounded-control bg-destructive text-destructive-foreground hover:bg-destructive/90",
        "destructive-outline":
          "rounded-control border border-destructive/50 text-[#c2371a] bg-background hover:bg-destructive/10",
        link: "rounded-sm text-primary underline-offset-4 hover:underline",
        /* Brand CTA: pill, uppercase, 2px tracking */
        cta: "rounded-pill bg-primary text-primary-foreground uppercase tracking-[2px] hover:bg-primary/90",
        "cta-ink": "rounded-pill bg-foreground text-background uppercase tracking-[2px] hover:bg-foreground/85",
        "cta-outline":
          "rounded-pill border border-foreground/80 bg-transparent text-foreground uppercase tracking-[2px] hover:bg-foreground hover:text-background",
        "cta-cream": "rounded-pill bg-secondary text-foreground uppercase tracking-[2px] hover:bg-[#fff3dc]",
      },
      size: {
        default: "h-10 px-4 text-sm",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-11 px-6 text-sm",
        xl: "h-12 px-8 text-[13px]",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size }), className);
    if (asChild) {
      return (
        <Slot className={classes} ref={ref} {...props}>
          {children}
        </Slot>
      );
    }
    return (
      <button ref={ref} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
