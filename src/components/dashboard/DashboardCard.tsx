'use client';

import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  UserCheck,
  Activity,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Calendar,
  CreditCard,
  Clock,
  Bell,
} from 'lucide-react';

// Map of icon names to icon components
const iconMap = {
  users: Users,
  userCheck: UserCheck,
  activity: Activity,
  dollarSign: DollarSign,
  trendingUp: TrendingUp,
  alertTriangle: AlertTriangle,
  calendar: Calendar,
  creditCard: CreditCard,
  clock: Clock,
  bell: Bell,
} as const;

type IconName = keyof typeof iconMap;

interface DashboardCardProps {
  title: string;
  description?: string;
  value: string | number;
  subtitle?: string;
  iconName?: IconName;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  loading?: boolean;
}

const variantStyles = {
  default: {
    icon: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    trend: 'text-muted-foreground',
  },
  success: {
    icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    trend: 'text-emerald-600',
  },
  warning: {
    icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    trend: 'text-amber-600',
  },
  danger: {
    icon: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    trend: 'text-red-600',
  },
  info: {
    icon: 'bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400',
    trend: 'text-red-500',
  },
};

export function DashboardCard({
  title,
  description,
  value,
  subtitle,
  iconName,
  trend,
  variant = 'default',
  className,
  loading = false,
}: DashboardCardProps) {
  const styles = variantStyles[variant];
  const Icon = iconName ? iconMap[iconName] : null;

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          {description && (
            <CardDescription className="text-xs">{description}</CardDescription>
          )}
        </div>
        {Icon && (
          <div className={cn('rounded-lg p-2.5', styles.icon)}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <div className="h-8 w-24 animate-pulse rounded bg-muted" />
            <div className="h-4 w-16 animate-pulse rounded bg-muted" />
          </div>
        ) : (
          <>
            <div className="text-3xl font-bold tracking-tight">{value}</div>
            <div className="flex items-center gap-2 mt-1">
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
              {trend && (
                <span
                  className={cn(
                    'text-xs font-medium',
                    trend.isPositive ? 'text-emerald-600' : 'text-red-600'
                  )}
                >
                  {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
                </span>
              )}
            </div>
          </>
        )}
      </CardContent>
      
      {/* Decorative gradient */}
      <div
        className={cn(
          'absolute bottom-0 left-0 right-0 h-1',
          variant === 'success' && 'bg-gradient-to-r from-emerald-500 to-green-600',
          variant === 'warning' && 'bg-gradient-to-r from-amber-500 to-orange-500',
          variant === 'danger' && 'bg-gradient-to-r from-red-600 to-rose-700',
          variant === 'info' && 'bg-gradient-to-r from-red-400 to-red-500',
          variant === 'default' && 'bg-gradient-to-r from-red-500 to-red-600'
        )}
      />
    </Card>
  );
}
