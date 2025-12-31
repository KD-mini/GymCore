'use server';

import { revalidatePath } from 'next/cache';
import { getAdminSupabaseClient, requireAdmin, getAdminGymId } from '@/lib/auth';
import type { Insertable, Updatable } from '@/types/database';

// ===========================================
// MEMBER MANAGEMENT
// ===========================================

export async function createMember(data: {
  fullName: string;
  email?: string;
  phone?: string;
  clerkUserId: string;
}) {
  await requireAdmin();
  const gymId = await getAdminGymId();
  const supabase = getAdminSupabaseClient();

  const { data: member, error } = await (supabase
    .from('members') as any)
    .insert({
      gym_id: gymId,
      clerk_user_id: data.clerkUserId,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/members');

  return {
    success: true,
    data: member,
  };
}

export async function updateMember(
  memberId: string,
  data: Partial<{
    fullName: string;
    email: string;
    phone: string;
    status: 'active' | 'inactive' | 'due' | 'suspended';
    notes: string;
  }>
) {
  await requireAdmin();
  const supabase = getAdminSupabaseClient();

  const updateData: Updatable<'members'> = {};
  if (data.fullName) updateData.full_name = data.fullName;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.phone !== undefined) updateData.phone = data.phone;
  if (data.status) updateData.status = data.status;
  if (data.notes !== undefined) updateData.notes = data.notes;

  const { data: member, error } = await (supabase
    .from('members') as any)
    .update(updateData)
    .eq('id', memberId)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/members');
  revalidatePath(`/admin/members/${memberId}`);

  return {
    success: true,
    data: member,
  };
}

export async function deleteMember(memberId: string) {
  await requireAdmin();
  const supabase = getAdminSupabaseClient();

  const { error } = await supabase
    .from('members')
    .delete()
    .eq('id', memberId);

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/members');

  return {
    success: true,
  };
}

// ===========================================
// SUBSCRIPTION MANAGEMENT
// ===========================================

export async function createSubscription(data: {
  memberId: string;
  planName: string;
  price: number;
  billingCycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  startDate?: string;
}) {
  await requireAdmin();
  const gymId = await getAdminGymId();
  const supabase = getAdminSupabaseClient();

  const startDate = data.startDate ? new Date(data.startDate) : new Date();
  
  // Calculate due date based on billing cycle
  const dueDate = new Date(startDate);
  switch (data.billingCycle) {
    case 'weekly':
      dueDate.setDate(dueDate.getDate() + 7);
      break;
    case 'monthly':
      dueDate.setMonth(dueDate.getMonth() + 1);
      break;
    case 'quarterly':
      dueDate.setMonth(dueDate.getMonth() + 3);
      break;
    case 'yearly':
      dueDate.setFullYear(dueDate.getFullYear() + 1);
      break;
  }

  const { data: subscription, error } = await (supabase
    .from('subscriptions') as any)
    .insert({
      member_id: data.memberId,
      gym_id: gymId,
      plan_name: data.planName,
      price: data.price,
      billing_cycle: data.billingCycle,
      start_date: startDate.toISOString().split('T')[0],
      due_date: dueDate.toISOString().split('T')[0],
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/subscriptions');
  revalidatePath(`/admin/members/${data.memberId}`);

  return {
    success: true,
    data: subscription,
  };
}

export async function updateSubscription(
  subscriptionId: string,
  data: Partial<{
    planName: string;
    price: number;
    dueDate: string;
    status: 'active' | 'expired' | 'cancelled' | 'pending';
    autoRenew: boolean;
  }>
) {
  await requireAdmin();
  const supabase = getAdminSupabaseClient();

  const updateData: Updatable<'subscriptions'> = {};
  if (data.planName) updateData.plan_name = data.planName;
  if (data.price !== undefined) updateData.price = data.price;
  if (data.dueDate) updateData.due_date = data.dueDate;
  if (data.status) updateData.status = data.status;
  if (data.autoRenew !== undefined) updateData.auto_renew = data.autoRenew;

  const { data: subscription, error } = await (supabase
    .from('subscriptions') as any)
    .update(updateData)
    .eq('id', subscriptionId)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/subscriptions');

  return {
    success: true,
    data: subscription,
  };
}

export async function renewSubscription(subscriptionId: string, durationMonths = 1) {
  await requireAdmin();
  const supabase = getAdminSupabaseClient();

  // Get current subscription
  const { data: current } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('id', subscriptionId)
    .single();

  if (!current) {
    return {
      success: false,
      error: 'Subscription not found',
    };
  }

  // Calculate new due date
  const newDueDate = new Date((current as any).due_date);
  newDueDate.setMonth(newDueDate.getMonth() + durationMonths);

  const { data: subscription, error } = await (supabase
    .from('subscriptions') as any)
    .update({
      due_date: newDueDate.toISOString().split('T')[0],
      status: 'active',
    })
    .eq('id', subscriptionId)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/subscriptions');
  revalidatePath('/member/dashboard');

  return {
    success: true,
    data: subscription,
  };
}
