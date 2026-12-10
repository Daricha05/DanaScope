import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Bouton (DESIGN_SYSTEM.md §6) : primary, ghost, secondary, link, danger ; sm 40, md 44, lg 52 px. */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        ghost:
          "border border-line-strong bg-card text-ink hover:border-primary-line hover:bg-primary-soft",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
        link: "h-auto! px-0! text-primary underline-offset-4 hover:underline",
        danger: "bg-err text-white hover:bg-err/90",
      },
      size: {
        sm: "h-10 px-3.5 text-sm",
        md: "h-11 px-4.5 text-[15px]",
        lg: "h-13 px-6 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Rend l'enfant (ex. un lien) avec le style du bouton. */
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = "button",
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
