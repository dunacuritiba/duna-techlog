import React from 'react'
import { ArrowUpRight, ArrowDownRight, MoreVertical } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: {
    value: string
    isPositive?: boolean
    label?: string
  }
  icon?: React.ReactNode
  progress?: {
    value: number
    label?: string
    colorClass?: string
  }
  className?: string
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  icon,
  progress,
  className,
}) => {
  return (
    <Card className={cn("p-5 shadow-xs hover:shadow-sm transition-all border-border", className)}>
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {title}
        </span>
        {icon && (
          <div className="h-9 w-9 rounded-lg border border-border bg-slate-50 dark:bg-slate-900/60 flex items-center justify-center text-foreground shadow-xs shrink-0">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className="text-3xl font-extrabold tracking-tight text-foreground">
          {value}
        </div>

        {trend && (
          <div className="flex items-center gap-2 mt-2">
            <Badge
              variant={trend.isPositive !== false ? "success" : "destructive"}
              size="sm"
              className="gap-0.5 font-semibold"
            >
              {trend.isPositive !== false ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {trend.value}
            </Badge>
            {trend.label && (
              <span className="text-xs text-muted-foreground">{trend.label}</span>
            )}
          </div>
        )}

        {subtitle && !trend && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}

        {progress && (
          <div className="mt-4 pt-3 border-t border-border/60">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5 font-medium">
              <span>{progress.label || "Progresso"}</span>
              <span className="text-foreground font-semibold">{Math.round(progress.value)}%</span>
            </div>
            <Progress
              value={progress.value}
              indicatorClassName={progress.colorClass || "bg-primary"}
            />
          </div>
        )}
      </div>
    </Card>
  )
}
