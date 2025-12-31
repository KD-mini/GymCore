import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createServerSupabaseClient } from '@/lib/supabase/client';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    console.log('Creating gym for user:', userId);

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, address, phone, email, subscriptionPlan } = body;

    console.log('Gym data:', { name, email, subscriptionPlan });

    if (!name || !email) {
      return NextResponse.json(
        { success: false, error: 'Gym name and email are required' },
        { status: 400 }
      );
    }

    // Check if service role key is available
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('SUPABASE_SERVICE_ROLE_KEY is not set!');
      return NextResponse.json(
        { success: false, error: 'Server configuration error - missing service key' },
        { status: 500 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if gym already exists for this user
    const { data: existingGym, error: checkError } = await supabase
      .from('gyms')
      .select('id')
      .eq('owner_clerk_id', userId)
      .single();

    console.log('Existing gym check:', { existingGym, checkError });

    if (existingGym) {
      return NextResponse.json(
        { success: false, error: 'Gym already exists for this account' },
        { status: 400 }
      );
    }

    // Create new gym
    const { data: gym, error } = await (supabase
      .from('gyms') as any)
      .insert({
        name,
        owner_clerk_id: userId,
        address: address || null,
        phone: phone || null,
        email,
        subscription_plan: subscriptionPlan || 'free',
      })
      .select()
      .single();

    console.log('Create gym result:', { gym, error });

    if (error) {
      console.error('Error creating gym:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: gym });
  } catch (error: any) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'An error occurred' },
      { status: 500 }
    );
  }
}
