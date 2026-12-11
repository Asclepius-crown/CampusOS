import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cn } from "@CampusOS/ui/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[24px] border border-transparent bg-clip-padding font-sans text-base font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "sketch-pill-gloss text-primary-foreground",
        outline:
          "border-[#000000] bg-card font-medium text-[#000000] hover:bg-muted dark:border-border dark:text-foreground",
        soft: "bg-[var(--sketch-canvas)] font-medium text-foreground hover:bg-[var(--sketch-mist)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[var(--sketch-mist)]",
        ghost:
          "font-medium hover:bg-muted hover:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20",
        link: "rounded-none text-foreground font-medium underline decoration-black/20 underline-offset-4 hover:decoration-foreground",
      },
      size: {
        default:
          "min-h-[47px] gap-2 px-6 py-2.5 text-base",
        xs: "min-h-[30px] gap-1 px-3 py-1 text-xs",
        sm: "min-h-[39px] gap-1.5 px-4 py-2 text-sm",
        lg: "min-h-[48px] gap-2 px-6 py-3 text-base",
        icon: "size-12 rounded-full",
        "icon-xs": "size-7 rounded-full [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-9 rounded-full",
        "icon-lg": "size-12 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
