import { Suspense } from 'react';
import { getGymStats, getLiveMembers } from '@/actions/gym';
import { DashboardCard, LiveMembersCount } from '@/components/dashboard';
import {
  Users,
  UserCheck,
  Activity,
  DollarSign,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';

// Loading skeleton
function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
        <div className="h-80 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const [statsResult, liveMembers] = await Promise.all([
    getGymStats(),
    getLiveMembers(),
  ]);

  if (!statsResult) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-2xl font-bold mb-4">Welcome to GymCore!</h2>
        <p className="text-muted-foreground mb-6">
          You haven&apos;t set up your gym yet. Let&apos;s get started!
        </p>
        <a
          href="/admin/settings"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Set Up Your Gym
        </a>
      </div>
    );
  }

  const { gym, stats } = statsResult;

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {gym.name}
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s what&apos;s happening at your gym today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Members"
          value={stats.totalMembers}
          subtitle="All registered members"
          icon={Users}
          variant="default"
        />
        <DashboardCard
          title="Active Members"
          value={stats.activeMembers}
          subtitle="With active subscriptions"
          icon={UserCheck}
          variant="success"
        />
        <DashboardCard
          title="Today's Check-ins"
          value={stats.todayCheckIns}
          subtitle="Unique visits today"
          icon={Activity}
          variant="info"
        />
        <DashboardCard
          title="Monthly Revenue"
          value={`$${stats.monthlyRevenue.toLocaleString()}`}
          subtitle="From active subscriptions"
          icon={DollarSign}
          variant="success"
        />
      </div>

      {/* Secondary stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          title="Live in Gym"
          value={stats.liveCount}
          subtitle="Currently checked in"
          icon={TrendingUp}
          variant="success"
        />
        <DashboardCard
          title="Expiring Soon"
          value={stats.expiringSoon}
          subtitle="Subscriptions expiring in 7 days"
          icon={AlertTriangle}
          variant={stats.expiringSoon > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Live members panel */}
      <div className="grid gap-4 lg:grid-cols-2">
        <LiveMembersCount
          count={stats.liveCount}
          members={liveMembers}
        />
        
        {/* Quick actions */}
        <div className="rounded-lg border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
          <div className="grid gap-3">
            <a
              href="/admin/members/new"
              className="flex items-center gap-3 rounded-lg border p-4 hover:bg-accent transition-colors"
            >
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Add New Member</p>
                <p className="text-sm text-muted-foreground">
                  Register a new gym member
                </p>
              </div>
            </a>
            <a
              href="/admin/qr-code"
              className="flex items-center gap-3 rounded-lg border p-4 hover:bg-accent transition-colors"
            >
              <Activity className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="font-medium">Generate QR Code</p>
                <p className="text-sm text-muted-foreground">
                  Create today&apos;s check-in QR
                </p>
              </div>
            </a>
            <a
              href="/admin/analytics"
              className="flex items-center gap-3 rounded-lg border p-4 hover:bg-accent transition-colors"
            >
              <TrendingUp className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium">View Analytics</p>
                <p className="text-sm text-muted-foreground">
                  Detailed reports & insights
                </p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
