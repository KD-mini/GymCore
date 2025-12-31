'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QRScannerProps {
  onScan: (data: string) => void;
  onError?: (error: string) => void;
  onClose?: () => void;
  scanning: boolean;
  className?: string;
}

export function QRScannerHtml5({
  onScan,
  onError,
  onClose,
  scanning,
  className,
}: QRScannerProps) {
  const scannerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Mark component as mounted
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === 2) { // SCANNING state
          await scannerRef.current.stop();
        }
      } catch (error) {
        console.error('Error stopping scanner:', error);
      }
    }
  }, []);

  const startScanner = useCallback(async () => {
    if (!scanning || !isMounted) return;
    
    // Wait for DOM element to be ready
    const readerElement = document.getElementById('qr-reader');
    if (!readerElement) {
      console.log('QR reader element not found, retrying...');
      setTimeout(() => startScanner(), 100);
      return;
    }
    
    setIsInitializing(true);
    
    try {
      // Dynamically import html5-qrcode to avoid SSR issues
      const { Html5Qrcode } = await import('html5-qrcode');
      
      // Initialize scanner if not exists
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }

      const state = scannerRef.current.getState();
      if (state === 2) { // Already scanning
        setIsInitializing(false);
        return;
      }

      await scannerRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText: string) => {
          // Success callback
          onScan(decodedText);
          stopScanner();
        },
        () => {
          // Ignore scan errors (no QR found)
        }
      );
      
      setHasPermission(true);
    } catch (error: any) {
      console.error('Scanner error:', error);
      setHasPermission(false);
      onError?.(error.message || 'Failed to start camera');
    } finally {
      setIsInitializing(false);
    }
  }, [scanning, isMounted, onScan, onError, stopScanner]);

  useEffect(() => {
    if (scanning && isMounted) {
      // Small delay to ensure DOM is ready
      const timer = setTimeout(() => {
        startScanner();
      }, 100);
      return () => clearTimeout(timer);
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [scanning, isMounted, startScanner, stopScanner]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  return (
    <div className={cn('relative', className)} ref={containerRef}>
      {/* Scanner container */}
      <div className="relative overflow-hidden rounded-2xl bg-black">
        <div id="qr-reader" className="w-full" style={{ minHeight: '300px' }} />
        
        {/* Loading overlay */}
        {isInitializing && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80">
            <div className="text-center text-white">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-sm">Starting camera...</p>
            </div>
          </div>
        )}

        {/* Permission denied */}
        {hasPermission === false && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-4">
            <div className="text-center text-white">
              <Camera className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium mb-2">Camera Access Required</p>
              <p className="text-sm text-gray-300 mb-4">
                Please allow camera access to scan QR codes
              </p>
              <Button
                onClick={() => startScanner()}
                variant="outline"
                size="sm"
              >
                Try Again
              </Button>
            </div>
          </div>
        )}

        {/* Close button */}
        {onClose && (
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white rounded-full"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* Scanning indicator */}
      {!isInitializing && hasPermission && (
        <div className="text-center mt-4">
          <p className="text-sm text-gray-500">
            Position the QR code within the frame
          </p>
        </div>
      )}
    </div>
  );
}
