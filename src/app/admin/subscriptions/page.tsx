import { Suspense } from 'react';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { getAdminGymId } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { SubscriptionsTable } from '@/components/admin/SubscriptionsTable';

function SubscriptionsListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 animate-pulse rounded bg-muted" />
      <div className="h-96 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

async function SubscriptionsListContent() {
  const gymId = await getAdminGymId();
  const supabase = createServerSupabaseClient();

  const { data: subscriptions, error } = await supabase
    .from('subscriptions')
    .select(`
      *,
      member:members (
        id,
        full_name,
        email,
        avatar_url
      )
    `)
    .eq('gym_id', gymId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching subscriptions:', error);
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load subscriptions</p>
      </div>
    );
  }

  if (!subscriptions || subscriptions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <h3 className="text-lg font-semibold mb-2">No subscriptions found</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Start by creating subscriptions for your members
          </p>
        </CardContent>
      </Card>
    );
  }

  // Calculate stats
  const activeCount = subscriptions.filter((s: any) => s.status === 'active').length;
  const totalRevenue = subscriptions
    .filter((s: any) => s.status === 'active')
    .reduce((sum, s: any) => sum + s.price, 0);
  const expiringCount = subscriptions.filter((s: any) => {
    if (s.status !== 'active') return false;
    const daysUntilDue = Math.floor(
      (new Date(s.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilDue <= 7 && daysUntilDue >= 0;
  }).length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activeCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Expiring This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{expiringCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Subscriptions Table */}
      <SubscriptionsTable subscriptions={subscriptions} />
    </div>
  );
}

export default async function SubscriptionsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-muted-foreground">
            Manage all member subscriptions and plans
          </p>
        </div>
      </div>

      {/* Subscriptions List */}
      <Suspense fallback={<SubscriptionsListSkeleton />}>
        <SubscriptionsListContent />
      </Suspense>
    </div>
  );
}
