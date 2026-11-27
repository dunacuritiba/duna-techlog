import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-orange-600 active:bg-orange-700 focus-visible:ring-primary/20 border border-primary",
        destructive:
          "bg-rose-600 text-white shadow-xs hover:bg-rose-700 focus-visible:ring-rose-500/20 border border-rose-600",
        outline:
          "border border-input bg-card text-foreground shadow-xs hover:bg-muted/80 hover:text-foreground active:bg-muted focus-visible:ring-primary/20",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 focus-visible:ring-secondary/20",
        ghost: "hover:bg-accent hover:text-accent-foreground font-medium",
        link: "text-brand-600 underline-offset-4 hover:underline p-0 h-auto font-medium",
        success: "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 focus-visible:ring-emerald-500/20 border border-emerald-600",
      },
      size: {
        sm: "h-8 rounded-lg px-3 text-xs gap-1.5",
        default: "h-9 px-3.5 py-2 text-sm gap-2",
        lg: "h-11 rounded-lg px-5 text-base gap-2.5",
        icon: "h-9 w-9 rounded-lg p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        type={props.type || "button"}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
