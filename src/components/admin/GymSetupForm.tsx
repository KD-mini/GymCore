'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Dumbbell, Building2, Mail, Phone, MapPin, Check } from 'lucide-react';
import { toast } from 'sonner';

const PLAN_OPTIONS = [
  { 
    value: 'free', 
    label: 'Free', 
    description: 'Perfect for getting started',
    features: ['Up to 50 members', 'Basic analytics', 'QR check-ins'],
  },
  { 
    value: 'starter', 
    label: 'Starter', 
    description: 'For growing gyms',
    features: ['Up to 200 members', 'Advanced analytics', 'Email notifications'],
  },
  { 
    value: 'professional', 
    label: 'Professional', 
    description: 'For established gyms',
    features: ['Up to 500 members', 'Premium analytics', 'Priority support'],
  },
  { 
    value: 'enterprise', 
    label: 'Enterprise', 
    description: 'For large facilities',
    features: ['Unlimited members', 'Custom features', 'Dedicated support'],
  },
];

export function GymSetupForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    subscriptionPlan: 'professional',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/admin/gym/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();
      
      console.log('Create gym response:', result);

      if (result.success) {
        toast.success('🎉 Gym created successfully!');
        // Force a hard refresh to clear any cached data
        window.location.href = '/admin/dashboard';
      } else {
        toast.error(result.error || 'Failed to create gym');
        console.error('Create gym error:', result.error);
      }
    } catch (error: any) {
      toast.error('An unexpected error occurred');
      console.error('Create gym exception:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            Gym Information
          </CardTitle>
          <CardDescription>
            Tell us about your gym to create your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Gym Name */}
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Gym Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="FitZone Pro"
              required
              className="text-base"
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Contact Email <span className="text-destructive">*</span>
            </label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="contact@fitzone.com"
              required
              className="text-base"
            />
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Phone Number
            </label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              placeholder="+1 (555) 123-4567"
              className="text-base"
            />
          </div>

          {/* Address */}
          <div className="space-y-2">
            <label htmlFor="address" className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Address
            </label>
            <textarea
              id="address"
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              placeholder="123 Fitness Ave, New York, NY 10001"
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {/* Subscription Plan Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">
              Choose Your Plan <span className="text-destructive">*</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLAN_OPTIONS.map((plan) => (
                <Card
                  key={plan.value}
                  className={`cursor-pointer transition-all hover:border-primary ${
                    formData.subscriptionPlan === plan.value
                      ? 'border-primary border-2 bg-primary/5'
                      : 'border-border'
                  }`}
                  onClick={() =>
                    setFormData({ ...formData, subscriptionPlan: plan.value })
                  }
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{plan.label}</CardTitle>
                      {formData.subscriptionPlan === plan.value && (
                        <Check className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <CardDescription className="text-xs">
                      {plan.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Check className="h-3 w-3 text-green-600" />
                        {feature}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t">
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full text-base h-12"
              size="lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Creating Your Gym...
                </>
              ) : (
                <>
                  <Dumbbell className="h-5 w-5 mr-2" />
                  Create My Gym
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
