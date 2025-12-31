'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { createMember, updateMember } from '@/actions/members';
import { toast } from 'sonner';
import Link from 'next/link';

interface MemberFormProps {
  member?: {
    id: string;
    full_name: string;
    email?: string;
    phone?: string;
    clerk_user_id: string;
    status: 'active' | 'inactive' | 'due' | 'suspended';
    notes?: string;
  };
  mode: 'create' | 'edit';
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800' },
  { value: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-800' },
  { value: 'due', label: 'Payment Due', color: 'bg-red-100 text-red-800' },
  { value: 'suspended', label: 'Suspended', color: 'bg-yellow-100 text-yellow-800' },
];

export function MemberForm({ member, mode }: MemberFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: member?.full_name || '',
    email: member?.email || '',
    phone: member?.phone || '',
    clerkUserId: member?.clerk_user_id || '',
    status: member?.status || 'active',
    notes: member?.notes || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (mode === 'create') {
        const result = await createMember({
          fullName: formData.fullName,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          clerkUserId: formData.clerkUserId,
        });

        if (result.success) {
          toast.success('Member created successfully');
          router.push('/admin/members');
        } else {
          toast.error(result.error || 'Failed to create member');
        }
      } else {
        const result = await updateMember(member!.id, {
          fullName: formData.fullName,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          status: formData.status as any,
          notes: formData.notes || undefined,
        });

        if (result.success) {
          toast.success('Member updated successfully');
          router.push('/admin/members');
        } else {
          toast.error(result.error || 'Failed to update member');
        }
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/members">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {mode === 'create' ? 'Add New Member' : 'Edit Member'}
          </h1>
          <p className="text-muted-foreground">
            {mode === 'create'
              ? 'Create a new member profile'
              : 'Update member information'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Member Information</CardTitle>
            <CardDescription>
              Enter the member's basic information and contact details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Full Name */}
            <div className="space-y-2">
              <label htmlFor="fullName" className="text-sm font-medium">
                Full Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
                placeholder="John Doe"
                required
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="john@example.com"
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <label htmlFor="phone" className="text-sm font-medium">
                Phone
              </label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="+1 (555) 123-4567"
              />
            </div>

            {/* Clerk User ID (only for create) */}
            {mode === 'create' && (
              <div className="space-y-2">
                <label htmlFor="clerkUserId" className="text-sm font-medium">
                  Clerk User ID <span className="text-destructive">*</span>
                </label>
                <Input
                  id="clerkUserId"
                  value={formData.clerkUserId}
                  onChange={(e) =>
                    setFormData({ ...formData, clerkUserId: e.target.value })
                  }
                  placeholder="user_xxxxxxxxxxxxx"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  The Clerk user ID from the member's account
                </p>
              </div>
            )}

            {/* Status (only for edit) */}
            {mode === 'edit' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((option) => (
                    <Badge
                      key={option.value}
                      variant={
                        formData.status === option.value ? 'default' : 'outline'
                      }
                      className={
                        formData.status === option.value
                          ? option.color
                          : 'cursor-pointer'
                      }
                      onClick={() =>
                        setFormData({ ...formData, status: option.value as any })
                      }
                    >
                      {option.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Notes (only for edit) */}
            {mode === 'edit' && (
              <div className="space-y-2">
                <label htmlFor="notes" className="text-sm font-medium">
                  Notes
                </label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Add any additional notes about this member..."
                  rows={4}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-6 border-t">
              <Link href="/admin/members">
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {mode === 'create' ? 'Create Member' : 'Save Changes'}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
