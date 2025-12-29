'use client';

import { useState, useEffect } from 'react';

// Hook to detect if running in Capacitor (mobile app)
export function useCapacitor() {
  const [isCapacitor, setIsCapacitor] = useState(false);
  const [platform, setPlatform] = useState<'web' | 'ios' | 'android'>('web');

  useEffect(() => {
    const checkCapacitor = async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        setIsCapacitor(Capacitor.isNativePlatform());
        setPlatform(Capacitor.getPlatform() as 'web' | 'ios' | 'android');
      } catch {
        // Not running in Capacitor
        setIsCapacitor(false);
        setPlatform('web');
      }
    };

    checkCapacitor();
  }, []);

  return { isCapacitor, platform };
}

// Hook for haptic feedback on mobile
export function useHaptics() {
  const { isCapacitor } = useCapacitor();

  const impact = async (style: 'light' | 'medium' | 'heavy' = 'medium') => {
    if (!isCapacitor) return;

    try {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      const impactStyle = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      }[style];
      await Haptics.impact({ style: impactStyle });
    } catch {
      // Haptics not available
    }
  };

  const notification = async (type: 'success' | 'warning' | 'error' = 'success') => {
    if (!isCapacitor) return;

    try {
      const { Haptics, NotificationType } = await import('@capacitor/haptics');
      const notificationType = {
        success: NotificationType.Success,
        warning: NotificationType.Warning,
        error: NotificationType.Error,
      }[type];
      await Haptics.notification({ type: notificationType });
    } catch {
      // Haptics not available
    }
  };

  return { impact, notification };
}
