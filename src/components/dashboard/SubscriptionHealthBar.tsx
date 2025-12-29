'use client';

import { cn, getDaysRemaining, getHealthStatus } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface SubscriptionHealthBarProps {
  dueDate: string;
  planName: string;
  className?: string;
}

const healthConfig = {
  healthy: {
    color: 'bg-emerald-500',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    icon: CheckCircle2,
    label: 'Active',
    badgeVariant: 'success' as const,
  },
  warning: {
    color: 'bg-amber-500',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    textColor: 'text-amber-600 dark:text-amber-400',
    icon: Clock,
    label: 'Expiring Soon',
    badgeVariant: 'warning' as const,
  },
  critical: {
    color: 'bg-red-500',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    textColor: 'text-red-600 dark:text-red-400',
    icon: AlertCircle,
    label: 'Critical',
    badgeVariant: 'destructive' as const,
  },
  expired: {
    color: 'bg-gray-400',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
    textColor: 'text-gray-600 dark:text-gray-400',
    icon: XCircle,
    label: 'Expired',
    badgeVariant: 'secondary' as const,
  },
};

export function SubscriptionHealthBar({
  dueDate,
  planName,
  className,
}: SubscriptionHealthBarProps) {
  const daysRemaining = getDaysRemaining(dueDate);
  const healthStatus = getHealthStatus(daysRemaining);
  const config = healthConfig[healthStatus];
  const Icon = config.icon;

  // Calculate progress (30 days = 100%, 0 days = 0%)
  const maxDays = 30;
  const progressValue = Math.max(0, Math.min(100, (daysRemaining / maxDays) * 100));

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Subscription Status</CardTitle>
          <Badge variant={config.badgeVariant}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Plan</span>
          <span className="font-medium">{planName}</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Days Remaining</span>
            <span className={cn('font-bold text-lg', config.textColor)}>
              {daysRemaining > 0 ? daysRemaining : 0}
            </span>
          </div>
          
          <Progress
            value={progressValue}
            className="h-3"
            indicatorClassName={config.color}
          />
          
          <p className="text-xs text-muted-foreground text-center">
            {healthStatus === 'expired' ? (
              'Your subscription has expired. Please renew to continue access.'
            ) : healthStatus === 'critical' ? (
              'Your subscription expires very soon! Renew now to avoid interruption.'
            ) : healthStatus === 'warning' ? (
              'Your subscription will expire soon. Consider renewing.'
            ) : (
              'Your subscription is active and healthy.'
            )}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <span className="text-sm text-muted-foreground">Due Date</span>
          <span className="text-sm font-medium">
            {new Date(dueDate).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
