'use client';

import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';

interface LiveMember {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  checkInTime: string;
}

interface LiveMembersCountProps {
  count: number;
  members?: LiveMember[];
  className?: string;
  loading?: boolean;
}

export function LiveMembersCount({
  count,
  members = [],
  className,
  loading = false,
}: LiveMembersCountProps) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Live in Gym</CardTitle>
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <Badge variant="success" className="text-lg px-3 py-1">
              {loading ? '...' : count}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="space-y-1 flex-1">
                  <div className="h-4 w-32 bg-muted rounded" />
                  <div className="h-3 w-20 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : members.length > 0 ? (
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {members.slice(0, 10).map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Avatar className="h-10 w-10 border-2 border-emerald-500">
                  <AvatarImage src={member.avatarUrl || undefined} alt={member.fullName} />
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-medium">
                    {member.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{member.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    Since{' '}
                    {new Date(member.checkInTime).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            ))}
            {members.length > 10 && (
              <p className="text-sm text-muted-foreground text-center py-2">
                +{members.length - 10} more members
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mb-2 opacity-50" />
            <p className="text-sm">No members currently in the gym</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
