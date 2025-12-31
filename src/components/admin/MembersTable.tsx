'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MoreVertical, Mail, Phone, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { deleteMember } from '@/actions/members';
import { toast } from 'sonner';

interface Member {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  status: 'active' | 'inactive' | 'due' | 'suspended';
  join_date: string;
  subscriptions?: Array<{
    id: string;
    plan_name: string;
    price: number;
    due_date: string;
    status: string;
  }>;
}

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-800 hover:bg-green-100',
  inactive: 'bg-gray-100 text-gray-800 hover:bg-gray-100',
  due: 'bg-red-100 text-red-800 hover:bg-red-100',
  suspended: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
};

function MemberRow({ member }: { member: Member }) {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeSubscription = member.subscriptions?.find((s) => s.status === 'active');
  const isOverdue = activeSubscription
    ? new Date(activeSubscription.due_date) < new Date()
    : false;

  const handleDelete = async () => {
    setIsDeleting(true);
    const result = await deleteMember(member.id);

    if (result.success) {
      toast.success('Member deleted successfully');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to delete member');
    }
    setIsDeleting(false);
    setShowDeleteDialog(false);
  };

  return (
    <>
      <div className="flex items-center justify-between p-4 border-b hover:bg-muted/50 transition-colors">
        <div className="flex items-center gap-4 flex-1">
          {/* Avatar */}
          <Avatar className="h-10 w-10">
            {member.avatar_url ? (
              <img src={member.avatar_url} alt={member.full_name} />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-semibold">
                {member.full_name.charAt(0).toUpperCase()}
              </div>
            )}
          </Avatar>

          {/* Member Info */}
          <div className="flex-1">
            <Link
              href={`/admin/members/${member.id}`}
              className="font-semibold hover:underline"
            >
              {member.full_name}
            </Link>
            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground mt-1">
              {member.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {member.email}
                </span>
              )}
              {member.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {member.phone}
                </span>
              )}
            </div>
          </div>

          {/* Subscription Info */}
          <div className="hidden md:block text-sm">
            {activeSubscription ? (
              <div>
                <div className="font-medium">{activeSubscription.plan_name}</div>
                <div className="text-muted-foreground">
                  ${activeSubscription.price}/mo
                </div>
              </div>
            ) : (
              <span className="text-muted-foreground">No active plan</span>
            )}
          </div>

          {/* Due Date */}
          <div className="hidden lg:block text-sm">
            {activeSubscription ? (
              <div>
                <div className="text-muted-foreground text-xs">Due Date</div>
                <div className={isOverdue ? 'text-destructive font-medium' : ''}>
                  {formatDate(activeSubscription.due_date)}
                </div>
              </div>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>

          {/* Status */}
          <Badge variant="outline" className={STATUS_STYLES[member.status]}>
            {member.status}
          </Badge>

          {isOverdue && (
            <AlertTriangle className="h-5 w-5 text-destructive" />
          )}
        </div>

        {/* Actions Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/admin/members/${member.id}`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Member
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Member
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Member?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{member.full_name}</strong>?
              This action cannot be undone and will also delete all associated
              subscriptions, attendance logs, and payment history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function MembersTable({ members }: { members: Member[] }) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="divide-y">
          {members.map((member) => (
            <MemberRow key={member.id} member={member} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
