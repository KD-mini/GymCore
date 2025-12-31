'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { MoreVertical, Calendar, RefreshCw, Ban } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDate } from '@/lib/utils';
import { renewSubscription, updateSubscription } from '@/actions/members';
import { toast } from 'sonner';

interface Subscription {
  id: string;
  plan_name: string;
  price: number;
  billing_cycle: string;
  due_date: string;
  status: string;
  member: {
    id: string;
    full_name: string;
    email?: string;
    avatar_url?: string;
  };
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-800 hover:bg-green-100',
  expired: 'bg-red-100 text-red-800 hover:bg-red-100',
  cancelled: 'bg-gray-100 text-gray-800 hover:bg-gray-100',
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
};

function SubscriptionRow({ subscription }: { subscription: Subscription }) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);

  const daysUntilDue = Math.floor(
    (new Date(subscription.due_date).getTime() - new Date().getTime()) /
      (1000 * 60 * 60 * 24)
  );

  const isOverdue = daysUntilDue < 0;
  const isExpiringSoon = daysUntilDue <= 7 && daysUntilDue >= 0;

  const handleRenew = async () => {
    setIsProcessing(true);
    const result = await renewSubscription(subscription.id, 1);

    if (result.success) {
      toast.success('Subscription renewed successfully');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to renew subscription');
    }
    setIsProcessing(false);
  };

  const handleCancel = async () => {
    setIsProcessing(true);
    const result = await updateSubscription(subscription.id, {
      status: 'cancelled',
    });

    if (result.success) {
      toast.success('Subscription cancelled');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to cancel subscription');
    }
    setIsProcessing(false);
  };

  return (
    <div className="flex items-center justify-between p-4 border-b hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-4 flex-1">
        {/* Member Avatar */}
        <Avatar className="h-10 w-10">
          {subscription.member.avatar_url ? (
            <img src={subscription.member.avatar_url} alt={subscription.member.full_name} />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold">
              {subscription.member.full_name.charAt(0).toUpperCase()}
            </div>
          )}
        </Avatar>

        {/* Member & Plan Info */}
        <div className="flex-1">
          <Link
            href={`/admin/members/${subscription.member.id}`}
            className="font-semibold hover:underline"
          >
            {subscription.member.full_name}
          </Link>
          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground mt-1">
            <span className="font-medium">{subscription.plan_name}</span>
            <span>•</span>
            <span>${subscription.price}/{subscription.billing_cycle}</span>
          </div>
        </div>

        {/* Due Date */}
        <div className="hidden lg:block text-sm">
          <div className="text-muted-foreground text-xs">Due Date</div>
          <div
            className={
              isOverdue
                ? 'text-destructive font-medium'
                : isExpiringSoon
                ? 'text-amber-600 font-medium'
                : ''
            }
          >
            {formatDate(subscription.due_date)}
            {isOverdue && (
              <span className="ml-2 text-xs">({Math.abs(daysUntilDue)} days overdue)</span>
            )}
            {isExpiringSoon && (
              <span className="ml-2 text-xs">({daysUntilDue} days left)</span>
            )}
          </div>
        </div>

        {/* Status */}
        <Badge variant="outline" className={STATUS_STYLES[subscription.status]}>
          {subscription.status}
        </Badge>
      </div>

      {/* Actions Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={isProcessing}>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {subscription.status === 'active' && (
            <>
              <DropdownMenuItem onClick={handleRenew}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Renew Subscription
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCancel} className="text-destructive">
                <Ban className="h-4 w-4 mr-2" />
                Cancel Subscription
              </DropdownMenuItem>
            </>
          )}
          {subscription.status !== 'active' && (
            <DropdownMenuItem onClick={handleRenew}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Reactivate
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function SubscriptionsTable({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="divide-y">
          {subscriptions.map((subscription) => (
            <SubscriptionRow key={subscription.id} subscription={subscription} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
