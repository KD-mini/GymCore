'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { QRScannerHtml5 } from '@/components/qr/QRScannerHtml5';
import { validateGymQR, GYM_CONFIG } from '@/lib/config';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  LogIn,
  LogOut,
  QrCode,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type ScanState = 'idle' | 'scanning' | 'processing' | 'checkin-success' | 'checkout-success' | 'error';

interface AttendanceStatus {
  isCheckedIn: boolean;
  checkInTime?: string;
}

export default function ScanPage() {
  const router = useRouter();
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [message, setMessage] = useState<string>('');
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus | null>(null);
  const [lastAction, setLastAction] = useState<{ type: 'in' | 'out'; time: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check current attendance status on mount
  useEffect(() => {
    checkAttendanceStatus();
  }, []);

  const checkAttendanceStatus = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/member/attendance/status');
      if (response.ok) {
        const data = await response.json();
        setAttendanceStatus(data);
      }
    } catch (error) {
      console.error('Failed to check status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleScan = async (qrData: string) => {
    setScanState('processing');

    // Validate QR code
    const validation = validateGymQR(qrData);
    if (!validation.valid) {
      setScanState('error');
      setMessage(validation.error || 'Invalid QR code');
      return;
    }

    try {
      // Determine if check-in or check-out based on current status
      const isCheckingIn = !attendanceStatus?.isCheckedIn;
      
      const response = await fetch('/api/member/attendance/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrData }),
      });

      const result = await response.json();

      if (result.success) {
        if (result.action === 'checkin') {
          setScanState('checkin-success');
          setLastAction({ type: 'in', time: result.time });
          setAttendanceStatus({ isCheckedIn: true, checkInTime: result.time });
        } else {
          setScanState('checkout-success');
          setLastAction({ type: 'out', time: result.time });
          setAttendanceStatus({ isCheckedIn: false });
        }
        setMessage(result.message);
      } else {
        setScanState('error');
        setMessage(result.error || 'Action failed');
      }
    } catch (error) {
      setScanState('error');
      setMessage('Network error. Please try again.');
    }
  };

  const handleScanError = (error: string) => {
    console.error('Scanner error:', error);
  };

  const startScanning = () => {
    setScanState('scanning');
    setMessage('');
  };

  const stopScanning = () => {
    setScanState('idle');
  };

  const resetState = () => {
    setScanState('idle');
    setMessage('');
    setLastAction(null);
  };

  const goToDashboard = () => {
    router.push('/member/dashboard');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={goToDashboard} className="shrink-0">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            QR Check-In
          </h1>
          <p className="text-gray-500 text-sm">
            Scan the gym QR code
          </p>
        </div>
      </div>

      {/* Current Status */}
      {attendanceStatus && scanState === 'idle' && (
        <Card className={cn(
          'border-2',
          attendanceStatus.isCheckedIn 
            ? 'border-green-200 bg-green-50 dark:bg-green-900/20' 
            : 'border-gray-200'
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-3 h-3 rounded-full',
                attendanceStatus.isCheckedIn ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
              )} />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  {attendanceStatus.isCheckedIn ? 'Currently in gym' : 'Not checked in'}
                </p>
                {attendanceStatus.isCheckedIn && attendanceStatus.checkInTime && (
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Since {new Date(attendanceStatus.checkInTime).toLocaleTimeString()}
                  </p>
                )}
              </div>
              {attendanceStatus.isCheckedIn ? (
                <LogOut className="h-5 w-5 text-green-600" />
              ) : (
                <LogIn className="h-5 w-5 text-gray-400" />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Idle State - Show scan button */}
      {scanState === 'idle' && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="bg-gradient-to-br from-red-500 to-red-600 p-8 text-white text-center">
              <QrCode className="h-16 w-16 mx-auto mb-4 opacity-90" />
              <h2 className="text-xl font-bold mb-2">
                {attendanceStatus?.isCheckedIn ? 'Ready to Check Out?' : 'Ready to Check In?'}
              </h2>
              <p className="text-red-100 text-sm mb-6">
                Scan the QR code at the gym entrance
              </p>
              <Button 
                onClick={startScanning}
                size="lg"
                className="bg-white text-red-600 hover:bg-gray-100 font-semibold px-8"
              >
                Open Scanner
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* QR Scanner - always mounted but only active when scanning */}
      <div className={cn(scanState === 'scanning' ? 'block' : 'hidden')}>
        <div className="space-y-4">
          <QRScannerHtml5
            onScan={handleScan}
            onError={handleScanError}
            onClose={stopScanning}
            scanning={scanState === 'scanning'}
          />
        </div>
      </div>

      {/* Processing State */}
      {scanState === 'processing' && (
        <Card className="min-h-[300px]">
          <CardContent className="flex flex-col items-center justify-center h-full p-8">
            <Loader2 className="h-16 w-16 text-red-500 animate-spin mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Processing...</h3>
            <p className="text-gray-500">Please wait</p>
          </CardContent>
        </Card>
      )}

      {/* Check-in Success */}
      {scanState === 'checkin-success' && (
        <Card className="min-h-[300px] border-2 border-green-200 bg-green-50 dark:bg-green-900/20">
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="rounded-full bg-green-100 dark:bg-green-900/50 p-6 mb-4">
              <LogIn className="h-16 w-16 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-green-700 dark:text-green-400 mb-2">
              Checked In! ✓
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-2">{message}</p>
            {lastAction && (
              <p className="text-sm text-gray-500 mb-6">
                Time: {new Date(lastAction.time).toLocaleTimeString()}
              </p>
            )}
            <div className="flex gap-3">
              <Button onClick={goToDashboard} className="bg-green-600 hover:bg-green-700">
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Check-out Success */}
      {scanState === 'checkout-success' && (
        <Card className="min-h-[300px] border-2 border-blue-200 bg-blue-50 dark:bg-blue-900/20">
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="rounded-full bg-blue-100 dark:bg-blue-900/50 p-6 mb-4">
              <LogOut className="h-16 w-16 text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-blue-700 dark:text-blue-400 mb-2">
              Checked Out! ✓
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-2">{message}</p>
            {lastAction && (
              <p className="text-sm text-gray-500 mb-6">
                Time: {new Date(lastAction.time).toLocaleTimeString()}
              </p>
            )}
            <div className="flex gap-3">
              <Button onClick={goToDashboard} className="bg-blue-600 hover:bg-blue-700">
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {scanState === 'error' && (
        <Card className="min-h-[300px] border-2 border-red-200 bg-red-50 dark:bg-red-900/20">
          <CardContent className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="rounded-full bg-red-100 dark:bg-red-900/50 p-6 mb-4">
              <XCircle className="h-16 w-16 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-red-700 dark:text-red-400 mb-2">
              Something went wrong
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">{message}</p>
            <div className="flex gap-3">
              <Button onClick={resetState} variant="outline">
                Try Again
              </Button>
              <Button onClick={goToDashboard}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      {scanState === 'idle' && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white mb-3">How it works:</h4>
            <div className="space-y-3 text-sm">
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">1</div>
                <p className="text-gray-600 dark:text-gray-300">Find the QR code at the gym entrance</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">2</div>
                <p className="text-gray-600 dark:text-gray-300">Tap &quot;Open Scanner&quot; and point camera at QR</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">3</div>
                <p className="text-gray-600 dark:text-gray-300">App will auto check you in or out</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
