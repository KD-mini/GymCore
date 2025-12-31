import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { getAdminGymId } from '@/lib/auth';
import { GymSettingsForm } from '@/components/admin/GymSettingsForm';

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 animate-pulse rounded bg-muted" />
      <div className="h-96 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

async function SettingsContent() {
  const gymId = await getAdminGymId();
  const supabase = createServerSupabaseClient();

  const { data: gym } = await supabase
    .from('gyms')
    .select('*')
    .eq('id', gymId)
    .single();

  if (!gym) {
    redirect('/admin/dashboard');
  }

  return <GymSettingsForm gym={gym} />;
}

export default async function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gym Settings</h1>
        <p className="text-muted-foreground">
          Manage your gym profile and configuration
        </p>
      </div>

      {/* Settings Form */}
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
