import { Suspense } from 'react';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { getAdminGymId } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Plus, Search, Filter, UserPlus, AlertTriangle } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { MemberSearchFilter } from '@/components/admin/MemberSearchFilter';
import { MembersTable } from '@/components/admin/MembersTable';

function MembersListSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 animate-pulse rounded bg-muted" />
      <div className="h-96 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

async function MembersListContent({
  searchParams,
}: {
  searchParams: { search?: string; status?: string };
}) {
  const gymId = await getAdminGymId();
  const supabase = createServerSupabaseClient();

  // Build query
  let query = supabase
    .from('members')
    .select(`
      *,
      subscriptions!inner (
        id,
        plan_name,
        price,
        due_date,
        status
      )
    `)
    .eq('gym_id', gymId)
    .order('created_at', { ascending: false });

  // Apply search filter
  if (searchParams.search) {
    query = query.or(
      `full_name.ilike.%${searchParams.search}%,email.ilike.%${searchParams.search}%,phone.ilike.%${searchParams.search}%`
    );
  }

  // Apply status filter
  if (searchParams.status && searchParams.status !== 'all') {
    query = query.eq('status', searchParams.status);
  }

  const { data: members, error } = await query;

  if (error) {
    console.error('Error fetching members:', error);
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load members</p>
      </div>
    );
  }

  if (!members || members.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <UserPlus className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No members found</h3>
          <p className="text-sm text-muted-foreground mb-6">
            {searchParams.search || searchParams.status
              ? 'Try adjusting your filters'
              : 'Get started by adding your first member'}
          </p>
          <Link href="/admin/members/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  // Get stats
  const totalMembers = members.length;
  const activeMembers = members.filter((m: any) => m.status === 'active').length;
  const dueMembers = members.filter((m: any) => m.status === 'due').length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMembers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activeMembers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Payment Due
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{dueMembers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Members Table */}
      <MembersTable members={members} />
    </div>
  );
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: { search?: string; status?: string };
}) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Members</h1>
          <p className="text-gray-500 mt-1">
            Manage your gym members and their subscriptions
          </p>
        </div>
        <Link href="/admin/members/new">
          <Button className="bg-red-500 hover:bg-red-600 text-white shadow-sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Member
          </Button>
        </Link>
      </div>

      {/* Search and Filter */}
      <MemberSearchFilter />

      {/* Members List */}
      <Suspense fallback={<MembersListSkeleton />}>
        <MembersListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
