'use client';

import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { GYM_CONFIG, getGymQRPayload } from '@/lib/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Printer, QrCode, Info, CheckCircle2 } from 'lucide-react';

export default function QRCodePage() {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // Generate static QR on mount
  useEffect(() => {
    const generateQR = async () => {
      const payload = getGymQRPayload();
      const dataUrl = await QRCode.toDataURL(payload, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H',
      });
      setQrDataUrl(dataUrl);
    };
    generateQR();
  }, []);

  const downloadQR = async () => {
    if (!qrDataUrl) return;
    
    const payload = getGymQRPayload();
    const highResUrl = await QRCode.toDataURL(payload, {
      width: 1024,
      margin: 4,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    });
    
    const link = document.createElement('a');
    link.download = `${GYM_CONFIG.name.replace(/\s+/g, '-')}-QR-Code.png`;
    link.href = highResUrl;
    link.click();
  };

  const printQR = () => {
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${GYM_CONFIG.name} - Check-in QR Code</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              font-family: system-ui, -apple-system, sans-serif;
              background: white;
            }
            .container {
              text-align: center;
              padding: 40px;
              border: 3px solid #dc2626;
              border-radius: 16px;
              max-width: 400px;
            }
            h1 {
              color: #dc2626;
              margin: 0 0 8px 0;
              font-size: 28px;
            }
            .subtitle {
              color: #666;
              margin: 0 0 24px 0;
              font-size: 16px;
            }
            img {
              width: 280px;
              height: 280px;
            }
            .instruction {
              margin-top: 24px;
              padding: 16px;
              background: #fef2f2;
              border-radius: 8px;
              color: #991b1b;
              font-size: 14px;
            }
            .footer {
              margin-top: 16px;
              color: #999;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>${GYM_CONFIG.name}</h1>
            <p class="subtitle">Member Check-In</p>
            <img src="${qrDataUrl}" alt="QR Code" />
            <div class="instruction">
              📱 Scan this QR code with your<br/>
              GymCore app to check in/out
            </div>
            <p class="footer">Powered by GymCore</p>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
          Gym QR Code
        </h1>
        <p className="text-gray-500 mt-1">
          Print this QR code and display it at your gym entrance for member check-ins.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* QR Code Display */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-red-500 to-red-600 text-white">
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              {GYM_CONFIG.name}
            </CardTitle>
            <CardDescription className="text-red-100">
              Static QR Code - Does not expire
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <div className="flex flex-col items-center">
              {qrDataUrl ? (
                <div className="bg-white p-4 rounded-xl shadow-lg border-2 border-gray-100">
                  <img
                    src={qrDataUrl}
                    alt="Gym QR Code"
                    className="w-64 h-64"
                  />
                </div>
              ) : (
                <div className="w-64 h-64 bg-gray-100 animate-pulse rounded-xl" />
              )}
              
              <p className="mt-4 text-sm text-gray-500 text-center">
                Members scan this to check in & out
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-6 justify-center">
              <Button
                onClick={downloadQR}
                variant="outline"
                className="gap-2"
                disabled={!qrDataUrl}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
              <Button
                onClick={printQR}
                className="gap-2 bg-red-500 hover:bg-red-600"
                disabled={!qrDataUrl}
              >
                <Printer className="h-4 w-4" />
                Print
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Info className="h-5 w-5 text-red-500" />
                How It Works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Print & Display</p>
                  <p className="text-sm text-gray-500">
                    Print this QR code and place it at your gym entrance or reception desk.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Member Scans</p>
                  <p className="text-sm text-gray-500">
                    When a member arrives, they open the GymCore app and scan the QR code.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Auto Check-In/Out</p>
                  <p className="text-sm text-gray-500">
                    The app automatically determines if this is a check-in or check-out based on their current status.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Static QR - No daily regeneration needed
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Only active members can check in
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Automatic entry/exit detection
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Real-time attendance tracking
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/20">
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <div className="flex-shrink-0 text-amber-600">
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-amber-800 dark:text-amber-200">Important</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                    This QR code is permanent. Keep it secure and only display it inside your gym premises.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
