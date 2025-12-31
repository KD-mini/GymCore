import { Suspense } from 'react';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { SubscriptionHealthBar, DashboardCard } from '@/components/dashboard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  QrCode,
  Calendar,
  Clock,
  LogIn,
  LogOut,
} from 'lucide-react';
import { formatTime, formatDate } from '@/lib/utils';

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="h-48 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 grid-cols-2">
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const supabase = createServerSupabaseClient();

  // Get member data
  const { data: memberData } = await (supabase
    .from('members') as any)
    .select(`
      *,
      gym:gyms (name)
    `)
    .eq('clerk_user_id', userId)
    .single();

  const member = memberData as any;

  if (!member) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Welcome to GymCore!</h2>
        <p className="text-muted-foreground mb-6">
          You&apos;re not registered at any gym yet. Ask your gym admin to add
          you as a member.
        </p>
      </div>
    );
  }

  // Get active subscription
  const { data: subscription } = await (supabase
    .from('subscriptions') as any)
    .select('*')
    .eq('member_id', member.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Get today's attendance
  const today = new Date().toISOString().split('T')[0];
  const { data: todayAttendance } = await (supabase
    .from('attendance_logs') as any)
    .select('*')
    .eq('member_id', member.id)
    .gte('check_in_time', `${today}T00:00:00`)
    .order('check_in_time', { ascending: false })
    .limit(1)
    .single();

  // Get this month's attendance count
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { count: monthlyVisits } = await (supabase
    .from('attendance_logs') as any)
    .select('*', { count: 'exact', head: true })
    .eq('member_id', member.id)
    .gte('check_in_time', startOfMonth.toISOString());

  const isCheckedIn = todayAttendance && !todayAttendance.check_out_time;

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Hi, {member.full_name.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">{(member.gym as any)?.name}</p>
        </div>
        <Badge
          variant={member.status === 'active' ? 'success' : 'destructive'}
          className="capitalize"
        >
          {member.status}
        </Badge>
      </div>

      {/* Check-in Status Card */}
      <Card className={isCheckedIn ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' : ''}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className={`rounded-full p-3 ${
                  isCheckedIn
                    ? 'bg-emerald-100 dark:bg-emerald-900/50'
                    : 'bg-muted'
                }`}
              >
                {isCheckedIn ? (
                  <LogIn className="h-6 w-6 text-emerald-600" />
                ) : (
                  <LogOut className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <div>
                <p className="font-semibold">
                  {isCheckedIn ? 'Currently Checked In' : 'Not Checked In'}
                </p>
                {isCheckedIn && todayAttendance && (
                  <p className="text-sm text-muted-foreground">
                    Since {formatTime(todayAttendance.check_in_time)}
                  </p>
                )}
              </div>
            </div>
            <Link href="/member/scan">
              <Button size="lg" className="gap-2">
                <QrCode className="h-5 w-5" />
                {isCheckedIn ? 'Check Out' : 'Check In'}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Subscription Health */}
      {subscription ? (
        <SubscriptionHealthBar
          dueDate={subscription.due_date}
          planName={subscription.plan_name}
        />
      ) : (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              No active subscription found. Contact your gym admin.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 grid-cols-2">
        <DashboardCard
          title="This Month"
          value={monthlyVisits || 0}
          subtitle="Gym visits"
          iconName="trendingUp"
          variant="success"
        />
        <DashboardCard
          title="Member Since"
          value={formatDate(member.join_date, { month: 'short', year: 'numeric' })}
          subtitle={`${Math.floor((Date.now() - new Date(member.join_date).getTime()) / (1000 * 60 * 60 * 24))} days`}
          iconName="calendar"
          variant="info"
        />
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {todayAttendance ? (
            <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div className="flex-1">
                <p className="font-medium">Today&apos;s Visit</p>
                <p className="text-sm text-muted-foreground">
                  Checked in at {formatTime(todayAttendance.check_in_time)}
                  {todayAttendance.check_out_time &&
                    ` • Out at ${formatTime(todayAttendance.check_out_time)}`}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              No activity today. Ready to work out?
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function MemberDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
