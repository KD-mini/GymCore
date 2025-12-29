import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dumbbell, Users, QrCode, BarChart3 } from 'lucide-react';

export default async function HomePage() {
  const { userId } = await auth();

  // If logged in, redirect to appropriate dashboard
  if (userId) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold gradient-primary bg-clip-text text-transparent">
              GymCore
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button>Get Started</Button>
            </Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Manage Your Gym
            <span className="block gradient-primary bg-clip-text text-transparent">
              Like Never Before
            </span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            The all-in-one platform for gym owners and members. Track attendance,
            manage subscriptions, and grow your fitness business with ease.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button size="lg" className="text-lg px-8">
                Start Free Trial
              </Button>
            </Link>
            <Link href="#features">
              <Button size="lg" variant="outline" className="text-lg px-8">
                Learn More
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <section id="features" className="mt-32 grid md:grid-cols-3 gap-8">
          <div className="p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border shadow-lg">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <QrCode className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">QR Check-In</h3>
            <p className="text-muted-foreground">
              Members scan a QR code to check in and out. No more manual logging
              or card systems.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border shadow-lg">
            <div className="h-12 w-12 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-emerald-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Member Management</h3>
            <p className="text-muted-foreground">
              Track subscriptions, payment history, and member activity all in
              one place.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border shadow-lg">
            <div className="h-12 w-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-4">
              <BarChart3 className="h-6 w-6 text-amber-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Real-Time Analytics</h3>
            <p className="text-muted-foreground">
              See live attendance, revenue trends, and subscription health at a
              glance.
            </p>
          </div>
        </section>
      </main>

      <footer className="container mx-auto px-4 py-8 mt-20 border-t">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-primary" />
            <span className="font-semibold">GymCore</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 GymCore. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
