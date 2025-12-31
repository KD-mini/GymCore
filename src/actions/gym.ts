'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@clerk/nextjs/server';
import { getSupabaseClient, getAdminSupabaseClient, requireAdmin, clerkClient } from '@/lib/auth';

// ===========================================
// GYM MANAGEMENT
// ===========================================

export async function createGym(data: {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
}) {
  const { userId } = await auth();

  if (!userId) {
    return {
      success: false,
      error: 'Not authenticated',
    };
  }

  const supabase = getAdminSupabaseClient();

  // Check if user already has a gym
  const { data: existingGym } = await supabase
    .from('gyms')
    .select('id')
    .eq('owner_clerk_id', userId)
    .single();

  if (existingGym) {
    return {
      success: false,
      error: 'You already have a gym registered',
    };
  }

  // Create the gym
  const { data: gym, error } = await (supabase
    .from('gyms') as any)
    .insert({
      name: data.name,
      owner_clerk_id: userId,
      address: data.address,
      phone: data.phone,
      email: data.email,
      subscription_plan: 'free',
    })
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  // Update Clerk user metadata with admin role and gym ID
  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, {
    publicMetadata: {
      role: 'admin',
      gymId: gym.id,
    },
  });

  revalidatePath('/admin/dashboard');
  revalidatePath('/admin/settings');

  return {
    success: true,
    data: gym,
  };
}

export async function updateGym(data: Partial<{
  name: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  settings: Record<string, unknown>;
}>) {
  const user = await requireAdmin();
  const supabase = await getSupabaseClient();

  const updateData: Record<string, unknown> = {};
  if (data.name) updateData.name = data.name;
  if (data.address !== undefined) updateData.address = data.address;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.logoUrl !== undefined) updateData.logo_url = data.logoUrl;
  if (data.settings) updateData.settings = data.settings;

  const { data: gym, error } = await (supabase
    .from('gyms') as any)
    .update(updateData)
    .eq('owner_clerk_id', user.clerkId)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/settings');

  return {
    success: true,
    data: gym,
  };
}

export async function getGymStats() {
  await requireAdmin();
  // Use admin client to bypass RLS
  const supabase = getAdminSupabaseClient();

  // Get the gym (single gym setup - just get the first one)
  const { data: gym, error } = await supabase
    .from('gyms')
    .select('*')
    .limit(1)
    .single();

  if (!gym) {
    return null;
  }

  const gymData = gym as any;

  // Get member counts
  const { count: totalMembers } = await supabase
    .from('members')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymData.id);

  const { count: activeMembers } = await supabase
    .from('members')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymData.id)
    .eq('status', 'active');

  // Get live count (count of open check-ins today)
  const today = new Date().toISOString().split('T')[0];
  const { count: liveCount } = await supabase
    .from('attendance_logs')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymData.id)
    .is('check_out_time', null)
    .gte('check_in_time', `${today}T00:00:00`);

  // Get today's check-ins
  const { count: todayCheckIns } = await supabase
    .from('attendance_logs')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymData.id)
    .gte('check_in_time', `${today}T00:00:00`);

  // Get active subscriptions revenue
  const { data: subscriptions } = await supabase
    .from('subscriptions')
    .select('price')
    .eq('gym_id', gymData.id)
    .eq('status', 'active');

  const monthlyRevenue = subscriptions?.reduce((sum, sub) => sum + Number((sub as any).price), 0) || 0;

  // Get subscriptions expiring soon (within 7 days)
  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  
  const { count: expiringSoon } = await supabase
    .from('subscriptions')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymData.id)
    .eq('status', 'active')
    .lte('due_date', weekFromNow.toISOString().split('T')[0]);

  return {
    gym: gymData,
    stats: {
      totalMembers: totalMembers || 0,
      activeMembers: activeMembers || 0,
      liveCount: liveCount || 0,
      todayCheckIns: todayCheckIns || 0,
      monthlyRevenue,
      expiringSoon: expiringSoon || 0,
    },
  };
}

// ===========================================
// LIVE MEMBERS DATA
// ===========================================

export async function getLiveMembers() {
  await requireAdmin();
  // Use admin client to bypass RLS
  const supabase = getAdminSupabaseClient();

  // Get the gym (single gym setup)
  const { data: gym } = await supabase
    .from('gyms')
    .select('id')
    .limit(1)
    .single();

  if (!gym) {
    return [];
  }

  const gymData = gym as any;
  const today = new Date().toISOString().split('T')[0];

  const { data: logs } = await supabase
    .from('attendance_logs')
    .select(`
      id,
      check_in_time,
      member:members (
        id,
        full_name,
        avatar_url
      )
    `)
    .eq('gym_id', gymData.id)
    .is('check_out_time', null)
    .gte('check_in_time', `${today}T00:00:00`)
    .order('check_in_time', { ascending: false });

  return logs?.map((log: any) => ({
    id: log.member?.id,
    fullName: log.member?.full_name,
    avatarUrl: log.member?.avatar_url,
    checkInTime: log.check_in_time,
  })) || [];
}
