'use server';

import { revalidatePath } from 'next/cache';
import { getSupabaseClient, getAdminSupabaseClient, requireMember, requireAdmin, getAdminGymId } from '@/lib/auth';
import { validateGymQR, getGymQRPayload } from '@/lib/config';

// ===========================================
// STATIC QR CODE MANAGEMENT
// ===========================================

// Get the static QR code payload for the gym
export async function getGymQRData() {
  await requireAdmin();
  
  return {
    success: true,
    qrData: getGymQRPayload(),
  };
}

// Validate QR code (used by members when scanning)
export async function validateQRCode(qrData: string): Promise<{
  valid: boolean;
  error?: string;
}> {
  return validateGymQR(qrData);
}

// ===========================================
// MEMBER CHECK-IN/CHECK-OUT
// ===========================================

export async function checkInMember(qrData: string) {
  const user = await requireMember();
  
  // Validate the QR code
  const validation = validateGymQR(qrData);
  if (!validation.valid) {
    return {
      success: false,
      error: validation.error || 'Invalid QR code',
    };
  }

  const supabase = await getSupabaseClient();

  // Get member ID for current user
  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('id, status, gym_id')
    .eq('clerk_user_id', user.clerkId)
    .single();

  if (memberError || !member) {
    return {
      success: false,
      error: 'You are not registered as a member. Please contact the gym.',
    };
  }

  if ((member as any).status !== 'active') {
    return {
      success: false,
      error: 'Your membership is not active. Please contact the gym.',
    };
  }

  // Check if already checked in today
  const today = new Date().toISOString().split('T')[0];
  const { data: existingLog } = await supabase
    .from('attendance_logs')
    .select('id')
    .eq('member_id', (member as any).id)
    .is('check_out_time', null)
    .gte('check_in_time', `${today}T00:00:00`)
    .single();

  if (existingLog) {
    return {
      success: false,
      error: 'You are already checked in. Please check out first.',
      alreadyCheckedIn: true,
    };
  }

  // Create attendance log
  const { data: log, error: logError } = await (supabase
    .from('attendance_logs') as any)
    .insert({
      member_id: (member as any).id,
      gym_id: (member as any).gym_id,
      method: 'QR',
    })
    .select()
    .single();

  if (logError) {
    return {
      success: false,
      error: 'Failed to check in. Please try again.',
    };
  }

  revalidatePath('/member/dashboard');
  revalidatePath('/admin/dashboard');

  return {
    success: true,
    message: 'Successfully checked in!',
    checkInTime: log.check_in_time,
  };
}

export async function checkOutMember() {
  const user = await requireMember();
  const supabase = await getSupabaseClient();

  // Get member's active check-in
  const { data: member } = await supabase
    .from('members')
    .select('id, gym_id')
    .eq('clerk_user_id', user.clerkId)
    .single();

  if (!member) {
    return {
      success: false,
      error: 'Member not found',
    };
  }

  // Find and update the active attendance log
  const today = new Date().toISOString().split('T')[0];
  const { data: log, error } = await (supabase
    .from('attendance_logs') as any)
    .update({ check_out_time: new Date().toISOString() })
    .eq('member_id', (member as any).id)
    .eq('gym_id', (member as any).gym_id)
    .is('check_out_time', null)
    .gte('check_in_time', `${today}T00:00:00`)
    .select()
    .single();

  if (error || !log) {
    return {
      success: false,
      error: 'No active check-in found',
    };
  }

  revalidatePath('/member/dashboard');
  revalidatePath('/admin/dashboard');

  return {
    success: true,
    message: 'Successfully checked out!',
    checkOutTime: log.check_out_time,
  };
}

// ===========================================
// ADMIN ATTENDANCE MANAGEMENT
// ===========================================

export async function manualCheckInMember(memberId: string) {
  await requireAdmin();
  const gymId = await getAdminGymId();
  const supabase = getAdminSupabaseClient();

  const { data, error } = await (supabase
    .from('attendance_logs') as any)
    .insert({
      member_id: memberId,
      gym_id: gymId,
      method: 'manual',
    })
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/dashboard');
  revalidatePath('/admin/attendance');

  return {
    success: true,
    data,
  };
}

export async function manualCheckOutMember(memberId: string) {
  await requireAdmin();
  const gymId = await getAdminGymId();
  const supabase = getAdminSupabaseClient();

  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await (supabase
    .from('attendance_logs') as any)
    .update({ check_out_time: new Date().toISOString() })
    .eq('member_id', memberId)
    .eq('gym_id', gymId)
    .is('check_out_time', null)
    .gte('check_in_time', `${today}T00:00:00`)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidatePath('/admin/dashboard');
  revalidatePath('/admin/attendance');

  return {
    success: true,
    data,
  };
}
