import { auth, currentUser } from '@clerk/nextjs/server';
import { clerkClient } from '@clerk/nextjs/server';
import { createAuthenticatedClient, createServerSupabaseClient } from '@/lib/supabase/client';

export type UserRole = 'admin' | 'member';

export interface AuthUser {
  clerkId: string;
  email: string | null;
  fullName: string | null;
  imageUrl: string | null;
  role: UserRole;
  gymId?: string;
  memberId?: string;
}

// Get the current authenticated user with role
export async function getAuthUser(): Promise<AuthUser | null> {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  const user = await currentUser();

  if (!user) {
    return null;
  }

  const role = (user.publicMetadata?.role as UserRole) || 'member';
  const gymId = user.publicMetadata?.gymId as string | undefined;
  const memberId = user.publicMetadata?.memberId as string | undefined;

  return {
    clerkId: userId,
    email: user.emailAddresses[0]?.emailAddress || null,
    fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || null,
    imageUrl: user.imageUrl,
    role,
    gymId,
    memberId,
  };
}

// Get Supabase client with user's JWT for RLS
export async function getSupabaseClient() {
  const { getToken, userId } = await auth();
  
  // Try to get Supabase JWT token
  let token: string | null = null;
  try {
    token = await getToken({ template: 'supabase' });
  } catch (error) {
    console.warn('Supabase JWT template not configured. Using service role client.');
  }

  if (!token) {
    // Fall back to service role client if no JWT template is configured
    // Note: This bypasses RLS - configure JWT template for production!
    console.warn('No Supabase token available. Using service role client.');
    return createServerSupabaseClient();
  }

  return createAuthenticatedClient(token);
}

// Get admin-only Supabase client (bypasses RLS)
export function getAdminSupabaseClient() {
  return createServerSupabaseClient();
}

// Verify user is an admin
export async function requireAdmin() {
  const user = await getAuthUser();

  if (!user || user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required');
  }

  return user;
}

// Verify user is a member
export async function requireMember() {
  const user = await getAuthUser();

  if (!user) {
    throw new Error('Unauthorized: Authentication required');
  }

  return user;
}

// Get gym ID - simplified for single gym setup
// Returns the first (and only) gym in the database
export async function getAdminGymId(): Promise<string> {
  await requireAdmin();

  // Use service role client to bypass RLS
  const supabase = createServerSupabaseClient();
  
  // Get the gym (there should only be one for single-gym setup)
  const { data: gym, error } = await (supabase
    .from('gyms') as any)
    .select('id')
    .limit(1)
    .single();

  if (!gym) {
    // Redirect to setup page instead of throwing error
    const { redirect } = await import('next/navigation');
    return redirect('/admin/setup');
  }

  return (gym as any).id;
}

// Get member info for the current user
export async function getMemberInfo() {
  const user = await requireMember();

  const supabase = await getSupabaseClient();
  const { data: member } = await supabase
    .from('members')
    .select('*, gym:gyms(*)')
    .eq('clerk_user_id', user.clerkId)
    .single();

  return member;
}

// Export clerkClient for user updates
export { clerkClient };
