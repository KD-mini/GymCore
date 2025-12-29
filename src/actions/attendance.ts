'use server';

import { revalidatePath } from 'next/cache';
import { getSupabaseClient, getAdminSupabaseClient, requireMember, requireAdmin, getAdminGymId } from '@/lib/auth';
import { createHmac, randomBytes } from 'crypto';

// ===========================================
// QR TOKEN MANAGEMENT
// ===========================================

interface QRPayload {
  gymId: string;
  token: string;
  date: string;
  signature: string;
}

// Generate daily QR token for gym
export async function generateGymQRToken() {
  const user = await requireAdmin();
  const gymId = await getAdminGymId();
  const supabase = await getSupabaseClient();

  // Call the database function to generate/get today's token
  const { data, error } = await supabase.rpc('generate_daily_qr_token', {
    p_gym_id: gymId,
  });

  if (error) {
    throw new Error(`Failed to generate QR token: ${error.message}`);
  }

  const today = new Date().toISOString().split('T')[0];
  const secret = process.env.QR_TOKEN_SECRET || 'default-secret';
  
  // Create signature for verification
  const signature = createHmac('sha256', secret)
    .update(`${gymId}:${data}:${today}`)
    .digest('hex');

  const payload: QRPayload = {
    gymId,
    token: data,
    date: today,
    signature,
  };

  return {
    success: true,
    qrData: JSON.stringify(payload),
  };
}

// Validate QR token (used by members when scanning)
export async function validateQRToken(qrData: string): Promise<{
  valid: boolean;
  gymId?: string;
  error?: string;
}> {
  try {
    const payload: QRPayload = JSON.parse(qrData);
    const { gymId, token, date, signature } = payload;

    // Verify date is today
    const today = new Date().toISOString().split('T')[0];
    if (date !== today) {
      return { valid: false, error: 'QR code has expired' };
    }

    // Verify signature
    const secret = process.env.QR_TOKEN_SECRET || 'default-secret';
    const expectedSignature = createHmac('sha256', secret)
      .update(`${gymId}:${token}:${date}`)
      .digest('hex');

    if (signature !== expectedSignature) {
      return { valid: false, error: 'Invalid QR code signature' };
    }

    // Verify token in database
    const supabase = getAdminSupabaseClient();
    const { data: isValid } = await supabase.rpc('validate_qr_token', {
      p_gym_id: gymId,
      p_token: token,
    });

    if (!isValid) {
      return { valid: false, error: 'QR token not found or expired' };
    }

    return { valid: true, gymId };
  } catch (error) {
    return { valid: false, error: 'Invalid QR code format' };
  }
}

// ===========================================
// MEMBER CHECK-IN/CHECK-OUT
// ===========================================

export async function checkInMember(qrData: string) {
  const user = await requireMember();
  
  // Validate the QR code
  const validation = await validateQRToken(qrData);
  if (!validation.valid || !validation.gymId) {
    return {
      success: false,
      error: validation.error || 'Invalid QR code',
    };
  }

  const supabase = await getSupabaseClient();

  // Get member ID for current user at this gym
  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('id, status')
    .eq('clerk_user_id', user.clerkId)
    .eq('gym_id', validation.gymId)
    .single();

  if (memberError || !member) {
    return {
      success: false,
      error: 'You are not a member of this gym',
    };
  }

  if (member.status !== 'active') {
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
    .eq('member_id', member.id)
    .eq('gym_id', validation.gymId)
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
  const { data: log, error: logError } = await supabase
    .from('attendance_logs')
    .insert({
      member_id: member.id,
      gym_id: validation.gymId,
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
  const { data: log, error } = await supabase
    .from('attendance_logs')
    .update({ check_out_time: new Date().toISOString() })
    .eq('member_id', member.id)
    .eq('gym_id', member.gym_id)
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
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from('attendance_logs')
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
  const supabase = await getSupabaseClient();

  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('attendance_logs')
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
