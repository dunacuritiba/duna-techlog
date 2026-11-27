import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors select-none",
  {
    variants: {
      variant: {
        default:
          "border-orange-200 bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-800/70",
        secondary:
          "border-slate-200 bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
        destructive:
          "border-rose-200 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-900",
        outline: "border-border text-foreground bg-background",
        success:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
        warning:
          "border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
        info:
          "border-blue-200 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
        purple:
          "border-purple-200 bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800",
      },
      size: {
        sm: "px-2 py-0.2 text-[11px]",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  withDot?: boolean
}

function Badge({ className, variant = 'default', size, withDot = false, children, ...props }: BadgeProps) {
  const dotColors: Record<string, string> = {
    default: "bg-orange-500",
    secondary: "bg-slate-400",
    destructive: "bg-rose-500",
    outline: "bg-slate-400",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    info: "bg-blue-500",
    purple: "bg-purple-500",
  }

  const dotColor = dotColors[variant || 'default'] || "bg-primary"

  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {withDot && <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotColor)} />}
      {children}
    </div>
  )
}

export { Badge, badgeVariants }
