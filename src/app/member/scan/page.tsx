'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRScanner } from '@/components/qr';
import { useCheckIn, useCheckOut } from '@/hooks/useGym';
import { useHaptics } from '@/hooks/useCapacitor';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  LogIn,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type ScanState = 'idle' | 'scanning' | 'processing' | 'success' | 'error';

export default function ScanPage() {
  const router = useRouter();
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [message, setMessage] = useState<string>('');
  const [checkInTime, setCheckInTime] = useState<string | null>(null);

  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const { notification } = useHaptics();

  const handleScan = async (qrData: string) => {
    setScanState('processing');

    try {
      const result = await checkIn.mutateAsync(qrData);

      if (result.success) {
        setScanState('success');
        setMessage(result.message || 'Successfully checked in!');
        setCheckInTime(result.checkInTime || null);
        await notification('success');
      } else if (result.alreadyCheckedIn) {
        // User is already checked in, offer to check out
        setScanState('idle');
        setMessage('You are already checked in. Would you like to check out?');
      } else {
        setScanState('error');
        setMessage(result.error || 'Check-in failed');
        await notification('error');
      }
    } catch (error) {
      setScanState('error');
      setMessage('An unexpected error occurred');
      await notification('error');
    }
  };

  const handleCheckOut = async () => {
    setScanState('processing');

    try {
      const result = await checkOut.mutateAsync();

      if (result.success) {
        setScanState('success');
        setMessage(result.message || 'Successfully checked out!');
        await notification('success');
      } else {
        setScanState('error');
        setMessage(result.error || 'Check-out failed');
        await notification('error');
      }
    } catch (error) {
      setScanState('error');
      setMessage('An unexpected error occurred');
      await notification('error');
    }
  };

  const handleError = (error: Error) => {
    console.error('Scanner error:', error);
    setScanState('error');
    setMessage('Failed to access camera');
  };

  const resetScanner = () => {
    setScanState('idle');
    setMessage('');
    setCheckInTime(null);
  };

  const goToDashboard = () => {
    router.push('/member/dashboard');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={goToDashboard}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">QR Check-In</h1>
          <p className="text-muted-foreground">
            Scan the gym&apos;s QR code to check in or out
          </p>
        </div>
      </div>

      {/* Scanner / Status Card */}
      {scanState === 'idle' && (
        <>
          <QRScanner
            onScan={handleScan}
            onError={handleError}
            className="min-h-[400px]"
          />
          
          {/* Check out option if already checked in */}
          {message && (
            <Card>
              <CardContent className="p-6">
                <p className="text-center text-muted-foreground mb-4">{message}</p>
                <div className="flex justify-center gap-4">
                  <Button onClick={handleCheckOut} variant="outline" className="gap-2">
                    <LogOut className="h-4 w-4" />
                    Check Out
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {scanState === 'scanning' && (
        <QRScanner
          onScan={handleScan}
          onError={handleError}
          onClose={resetScanner}
          className="min-h-[400px]"
        />
      )}

      {scanState === 'processing' && (
        <Card className="min-h-[400px]">
          <CardContent className="flex flex-col items-center justify-center h-full p-8">
            <Loader2 className="h-16 w-16 text-primary animate-spin mb-4" />
            <h3 className="text-lg font-semibold">Processing...</h3>
            <p className="text-muted-foreground">Please wait</p>
          </CardContent>
        </Card>
      )}

      {scanState === 'success' && (
        <Card className="min-h-[400px] border-emerald-500">
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/30 p-6 mb-4">
              <CheckCircle2 className="h-16 w-16 text-emerald-600" />
            </div>
            <Badge variant="success" className="mb-4 text-lg px-4 py-1">
              Success!
            </Badge>
            <h3 className="text-xl font-semibold mb-2">{message}</h3>
            {checkInTime && (
              <p className="text-muted-foreground mb-6">
                Time: {new Date(checkInTime).toLocaleTimeString()}
              </p>
            )}
            <div className="flex gap-4">
              <Button onClick={goToDashboard}>Go to Dashboard</Button>
              <Button variant="outline" onClick={resetScanner}>
                Scan Again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {scanState === 'error' && (
        <Card className="min-h-[400px] border-destructive">
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="rounded-full bg-red-100 dark:bg-red-900/30 p-6 mb-4">
              <XCircle className="h-16 w-16 text-red-600" />
            </div>
            <Badge variant="destructive" className="mb-4 text-lg px-4 py-1">
              Error
            </Badge>
            <h3 className="text-xl font-semibold mb-2">Check-In Failed</h3>
            <p className="text-muted-foreground mb-6">{message}</p>
            <div className="flex gap-4">
              <Button onClick={resetScanner}>Try Again</Button>
              <Button variant="outline" onClick={goToDashboard}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardContent className="p-4">
          <h4 className="font-semibold mb-2">How to use:</h4>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Find the QR code displayed at the gym entrance</li>
            <li>Tap &quot;Open Scanner&quot; and point your camera at the code</li>
            <li>Wait for automatic detection and confirmation</li>
            <li>To check out, scan the same QR code again</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
