import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/client';

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get the member record - find by clerk_user_id
    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('id, gym_id')
      .eq('clerk_user_id', userId)
      .single();

    if (memberError || !member) {
      return NextResponse.json(
        { isCheckedIn: false, error: 'Member not found' },
        { status: 200 }
      );
    }

    // Check if there's an open attendance record (checked in but not out)
    const { data: attendance } = await supabase
      .from('attendance_logs')
      .select('id, check_in_time')
      .eq('member_id', (member as any).id)
      .is('check_out_time', null)
      .gte('check_in_time', today.toISOString())
      .lt('check_in_time', tomorrow.toISOString())
      .order('check_in_time', { ascending: false })
      .limit(1)
      .single();

    return NextResponse.json({
      isCheckedIn: !!attendance,
      checkInTime: (attendance as any)?.check_in_time || null,
      attendanceId: (attendance as any)?.id || null,
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { isCheckedIn: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
