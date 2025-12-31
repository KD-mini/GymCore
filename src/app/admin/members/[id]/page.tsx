import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/client';
import { MemberForm } from '@/components/admin/MemberForm';

export default async function EditMemberPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createServerSupabaseClient();

  const { data: member } = await supabase
    .from('members')
    .select('*')
    .eq('id', params.id)
    .single();

  if (!member) {
    redirect('/admin/members');
  }

  return <MemberForm mode="edit" member={member} />;
}
