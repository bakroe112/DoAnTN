import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary-dark text-white hover:bg-primary-dark/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/85",
        "primary-outline":
          "border-primary/35 bg-brand-soft text-brand-ink hover:border-brand-ink hover:bg-primary/10 dark:hover:bg-primary/20",
        "secondary-outline":
          "border-secondary/30 bg-accent text-accent-foreground hover:border-secondary/50 hover:bg-secondary/15 dark:hover:bg-secondary/20",
        warning:
          "border-warning-ink/35 bg-warning-soft text-warning-ink hover:border-warning-ink focus-visible:border-warning-ink focus-visible:ring-warning-ink/30",
        outline:
          "border-border bg-input/30 hover:bg-input/50 hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-action-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--action-secondary),var(--foreground)_5%)] aria-expanded:bg-action-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "border-destructive bg-destructive text-white hover:border-danger-ink hover:bg-danger-ink focus-visible:border-destructive focus-visible:ring-destructive/30 dark:text-background dark:hover:border-destructive dark:hover:bg-destructive/90",
        "destructive-outline":
          "border-destructive/35 bg-danger-soft text-danger-ink hover:border-danger-ink focus-visible:border-destructive focus-visible:ring-destructive/25",
        link: "text-brand-ink underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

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
  )
}

export { Button, buttonVariants }
