import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { validateGymQR } from '@/lib/config';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { qrData } = body;

    // Validate the QR code
    const validation = validateGymQR(qrData);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error || 'Invalid QR code' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get the member record
    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('id, full_name, status, gym_id')
      .eq('clerk_user_id', userId)
      .single();

    if (memberError || !member) {
      return NextResponse.json(
        { success: false, error: 'Member not found. Please contact gym staff.' },
        { status: 404 }
      );
    }

    const memberData = member as any;

    // Check if member is active
    if (memberData.status !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Your membership is not active. Please contact gym staff.' },
        { status: 403 }
      );
    }

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Check for existing open attendance (check-in without check-out)
    const { data: openAttendance } = await supabase
      .from('attendance_logs')
      .select('id, check_in_time')
      .eq('member_id', memberData.id)
      .is('check_out_time', null)
      .gte('check_in_time', today.toISOString())
      .lt('check_in_time', tomorrow.toISOString())
      .order('check_in_time', { ascending: false })
      .limit(1)
      .single();

    const now = new Date().toISOString();
    const firstName = memberData.full_name.split(' ')[0];

    if (openAttendance) {
      const openRecord = openAttendance as any;
      
      // User is checked in - perform check-out
      const { error: updateError } = await (supabase
        .from('attendance_logs') as any)
        .update({ check_out_time: now })
        .eq('id', openRecord.id);

      if (updateError) {
        console.error('Check-out error:', updateError);
        return NextResponse.json(
          { success: false, error: 'Failed to check out. Please try again.' },
          { status: 500 }
        );
      }

      // Calculate duration
      const checkInTime = new Date(openRecord.check_in_time);
      const checkOutTime = new Date(now);
      const durationMs = checkOutTime.getTime() - checkInTime.getTime();
      const durationMins = Math.round(durationMs / 60000);
      const hours = Math.floor(durationMins / 60);
      const mins = durationMins % 60;
      const durationStr = hours > 0 ? `${hours}h ${mins}m` : `${mins} minutes`;

      return NextResponse.json({
        success: true,
        action: 'checkout',
        message: `Great workout, ${firstName}! Duration: ${durationStr}`,
        time: now,
        duration: durationMins,
      });
    } else {
      // No open attendance - perform check-in
      const { data: newAttendance, error: insertError } = await (supabase
        .from('attendance_logs') as any)
        .insert({
          member_id: memberData.id,
          gym_id: memberData.gym_id,
          check_in_time: now,
          method: 'QR',
        })
        .select('id')
        .single();

      if (insertError) {
        console.error('Check-in error:', insertError);
        return NextResponse.json(
          { success: false, error: 'Failed to check in. Please try again.' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        action: 'checkin',
        message: `Welcome, ${firstName}! Have a great workout!`,
        time: now,
        attendanceId: (newAttendance as any)?.id,
      });
    }
  } catch (error) {
    console.error('Attendance toggle error:', error);
    return NextResponse.json(
      { success: false, error: 'Server error. Please try again.' },
      { status: 500 }
    );
  }
}
