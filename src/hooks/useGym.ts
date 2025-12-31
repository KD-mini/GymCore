'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getGymStats, getLiveMembers } from '@/actions/gym';
import { checkInMember, checkOutMember, getGymQRData } from '@/actions/attendance';

// ===========================================
// ADMIN HOOKS
// ===========================================

export function useGymStats() {
  return useQuery({
    queryKey: ['gym-stats'],
    queryFn: () => getGymStats(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

export function useLiveMembers() {
  return useQuery({
    queryKey: ['live-members'],
    queryFn: () => getLiveMembers(),
    refetchInterval: 10000, // Refresh every 10 seconds for real-time feel
  });
}

export function useGymQRData() {
  return useQuery({
    queryKey: ['gym-qr-data'],
    queryFn: () => getGymQRData(),
    staleTime: Infinity, // Static QR never changes
  });
}

// ===========================================
// MEMBER HOOKS
// ===========================================

export function useCheckIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (qrData: string) => checkInMember(qrData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['live-members'] });
    },
  });
}

export function useCheckOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => checkOutMember(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['live-members'] });
    },
  });
}
