import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { GymSetupForm } from '@/components/admin/GymSetupForm';

export default async function SetupPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-primary/5 p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Welcome to GymCore! 🎉</h1>
          <p className="text-muted-foreground text-lg">
            Let's set up your gym to get started
          </p>
        </div>
        <GymSetupForm />
      </div>
    </div>
  );
}
