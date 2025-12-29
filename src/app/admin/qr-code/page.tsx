'use client';

import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { useGenerateQRToken } from '@/hooks/useGym';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Download, Copy, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function QRCodePage() {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrData, setQrData] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);

  const generateToken = useGenerateQRToken();

  const generateQR = async () => {
    try {
      const result = await generateToken.mutateAsync();
      if (result.success && result.qrData) {
        setQrData(result.qrData);
        
        // Generate QR code image
        const dataUrl = await QRCode.toDataURL(result.qrData, {
          width: 400,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF',
          },
        });
        setQrDataUrl(dataUrl);
        
        // Set expiration to end of day
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        setExpiresAt(tomorrow);
      }
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    }
  };

  // Generate QR on mount
  useEffect(() => {
    generateQR();
  }, []);

  const downloadQR = () => {
    if (!qrDataUrl) return;
    
    const link = document.createElement('a');
    link.download = `gymcore-qr-${new Date().toISOString().split('T')[0]}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const copyQRData = async () => {
    if (!qrData) return;
    
    await navigator.clipboard.writeText(qrData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTimeRemaining = () => {
    if (!expiresAt) return '';
    
    const now = new Date();
    const diff = expiresAt.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">QR Check-In Code</h1>
        <p className="text-muted-foreground">
          Display this QR code at your gym entrance for members to scan and check in.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* QR Code Display */}
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Today&apos;s QR Code</CardTitle>
                <CardDescription>
                  This code automatically rotates daily for security.
                </CardDescription>
              </div>
              <Badge variant="success" className="gap-1">
                <Clock className="h-3 w-3" />
                {getTimeRemaining()} remaining
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-6">
            {qrDataUrl ? (
              <div className="relative">
                <div className="rounded-2xl bg-white p-6 shadow-lg">
                  <img
                    src={qrDataUrl}
                    alt="Check-in QR Code"
                    className="h-72 w-72"
                  />
                </div>
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
                  <Badge className="shadow-md">Scan to Check In</Badge>
                </div>
              </div>
            ) : (
              <div className="flex h-72 w-72 items-center justify-center rounded-2xl bg-muted">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            )}

            <div className="flex gap-3">
              <Button
                onClick={generateQR}
                variant="outline"
                disabled={generateToken.isPending}
              >
                <RefreshCw className={cn('h-4 w-4 mr-2', generateToken.isPending && 'animate-spin')} />
                Regenerate
              </Button>
              <Button onClick={downloadQR} disabled={!qrDataUrl}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={copyQRData}
                variant="secondary"
                disabled={!qrData}
              >
                {copied ? (
                  <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4 mr-2" />
                )}
                {copied ? 'Copied!' : 'Copy Data'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  1
                </div>
                <div>
                  <p className="font-medium">Display the QR Code</p>
                  <p className="text-sm text-muted-foreground">
                    Print or display this QR code at your gym entrance.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  2
                </div>
                <div>
                  <p className="font-medium">Members Scan</p>
                  <p className="text-sm text-muted-foreground">
                    Members open the GymCore app and scan the code to check in.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                  3
                </div>
                <div>
                  <p className="font-medium">Automatic Logging</p>
                  <p className="text-sm text-muted-foreground">
                    Attendance is automatically recorded with timestamp.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  QR codes rotate daily at midnight
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Cryptographically signed for authenticity
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Only active members can check in
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Prevents duplicate check-ins
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
