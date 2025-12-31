import { Suspense } from 'react';
import { getGymStats, getLiveMembers } from '@/actions/gym';
import { DashboardCard, LiveMembersCount } from '@/components/dashboard';
import { DuePaymentsList } from '@/components/admin/DuePaymentsList';
import { MonthlyRevenueChart } from '@/components/admin/MonthlyRevenueChart';
import { GYM_CONFIG, formatCurrency } from '@/lib/config';
import {
  Users,
  UserCheck,
  Activity,
  Plus,
  QrCode,
  Settings,
} from 'lucide-react';

// Loading skeleton
function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-12 w-64 animate-pulse rounded-lg bg-gray-200" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-200" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl bg-gray-200" />
        <div className="h-80 animate-pulse rounded-xl bg-gray-200" />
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
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mb-6">
          <Settings className="w-10 h-10 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Welcome to {GYM_CONFIG.name}!</h2>
        <p className="text-gray-500 mb-6 max-w-md">
          Your gym management system is ready. Set up your gym details to get started.
        </p>
        <a
          href="/admin/setup"
          className="inline-flex items-center justify-center rounded-lg bg-red-500 px-6 py-3 text-sm font-semibold text-white hover:bg-red-600 transition-colors shadow-lg shadow-red-500/25"
        >
          Complete Setup
        </a>
      </div>
    );
  }

  const { gym, stats } = statsResult;

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-gray-500 mt-1">
            Welcome back! Here&apos;s what&apos;s happening at {gym.name} today.
          </p>
        </div>
        <div className="flex gap-3">
          <a
            href="/admin/qr-code"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <QrCode className="w-4 h-4" />
            QR Code
          </a>
          <a
            href="/admin/members/new"
            className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Member
          </a>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          title="Total Members"
          value={stats.totalMembers}
          subtitle="All registered members"
          iconName="users"
          variant="default"
        />
        <DashboardCard
          title="Active Members"
          value={stats.activeMembers}
          subtitle="With active subscriptions"
          iconName="userCheck"
          variant="success"
        />
        <DashboardCard
          title="Today's Check-ins"
          value={stats.todayCheckIns}
          subtitle="Unique visits today"
          iconName="activity"
          variant="info"
        />
        <DashboardCard
          title="Monthly Revenue"
          value={`$${stats.monthlyRevenue.toLocaleString()}`}
          subtitle="From active subscriptions"
          iconName="dollarSign"
          variant="success"
        />
      </div>

      {/* Secondary stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          title="Live in Gym"
          value={stats.liveCount}
          subtitle="Currently checked in"
          iconName="trendingUp"
          variant="success"
        />
        <DashboardCard
          title="Expiring Soon"
          value={stats.expiringSoon}
          subtitle="Subscriptions expiring in 7 days"
          iconName="alertTriangle"
          variant={stats.expiringSoon > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Live members and Due Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <LiveMembersCount
          count={stats.liveCount}
          members={liveMembers}
        />
        
        <DuePaymentsList />
      </div>

      {/* Revenue Chart */}
      <MonthlyRevenueChart />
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
