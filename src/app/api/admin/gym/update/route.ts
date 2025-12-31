import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient, requireAdmin } from '@/lib/auth';

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await getSupabaseClient();

    const body = await request.json();
    const { gymId, name, address, phone, email, logoUrl } = body;

    if (!gymId || !name) {
      return NextResponse.json(
        { success: false, error: 'Gym ID and name are required' },
        { status: 400 }
      );
    }

    const { data, error } = await (supabase
      .from('gyms') as any)
      .update({
        name,
        address: address || null,
        phone: phone || null,
        email: email || null,
        logo_url: logoUrl || null,
      })
      .eq('id', gymId)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'An error occurred' },
      { status: 500 }
    );
  }
}
