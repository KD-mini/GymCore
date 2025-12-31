import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { getAdminGymId } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { AlertTriangle, Mail, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export async function DuePaymentsList() {
  const gymId = await getAdminGymId();
  const supabase = createServerSupabaseClient();

  // Get members with overdue subscriptions
  const today = new Date().toISOString().split('T')[0];

  const { data: overdueMembersData } = await (supabase
    .from('members') as any)
    .select(`
      id,
      full_name,
      email,
      phone,
      avatar_url,
      subscriptions!inner (
        id,
        plan_name,
        price,
        due_date,
        status
      )
    `)
    .eq('gym_id', gymId)
    .eq('subscriptions.status', 'active')
    .lt('subscriptions.due_date', today)
    .order('subscriptions.due_date', { ascending: true })
    .limit(10);

  const overdueMembers = (overdueMembersData || []) as any[];

  if (!overdueMembers || overdueMembers.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            Payment Due
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">
              No overdue payments! All members are up to date. 🎉
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalOverdue = overdueMembers.reduce((sum, member) => {
    const subscription = member.subscriptions[0];
    return sum + (subscription?.price || 0);
  }, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Payment Due
          </CardTitle>
          <Badge variant="destructive" className="text-base font-bold">
            ${totalOverdue.toFixed(2)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {overdueMembers.map((member) => {
            const subscription = member.subscriptions[0];
            const daysOverdue = Math.floor(
              (new Date().getTime() - new Date(subscription.due_date).getTime()) /
                (1000 * 60 * 60 * 24)
            );

            return (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-lg border border-destructive/20 bg-destructive/5"
              >
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="h-10 w-10">
                    {member.avatar_url ? (
                      <img src={member.avatar_url} alt={member.full_name} />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-destructive/10 text-destructive font-semibold">
                        {member.full_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </Avatar>
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{member.full_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {subscription.plan_name} • ${subscription.price}
                    </div>
                    <div className="text-xs text-destructive font-medium mt-1">
                      {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {member.email && (
                    <a href={`mailto:${member.email}`}>
                      <Button size="sm" variant="outline">
                        <Mail className="h-3 w-3" />
                      </Button>
                    </a>
                  )}
                  <Link href={`/admin/members/${member.id}`}>
                    <Button size="sm" variant="outline">
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {overdueMembers.length >= 10 && (
          <Link href="/admin/members?status=due" className="block">
            <Button variant="outline" className="w-full">
              View All Overdue Payments
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
