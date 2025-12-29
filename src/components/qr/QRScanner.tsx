'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useCapacitor, useHaptics } from '@/hooks/useCapacitor';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Camera, X, Flashlight, FlashlightOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QRScannerProps {
  onScan: (data: string) => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
  className?: string;
}

export function QRScanner({ onScan, onError, onClose, className }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  const { isCapacitor, platform } = useCapacitor();
  const { notification } = useHaptics();

  // Native scanner for Capacitor
  const startNativeScanner = useCallback(async () => {
    if (!isCapacitor) return;

    try {
      const { BarcodeScanner } = await import('@capacitor-community/barcode-scanner');
      
      // Check permission
      const status = await BarcodeScanner.checkPermission({ force: true });
      
      if (!status.granted) {
        setHasPermission(false);
        onError?.(new Error('Camera permission denied'));
        return;
      }

      setHasPermission(true);
      setIsScanning(true);

      // Hide webview background
      document.querySelector('body')?.classList.add('scanner-active');
      await BarcodeScanner.hideBackground();

      // Start scanning
      const result = await BarcodeScanner.startScan();

      if (result.hasContent && result.content) {
        await notification('success');
        onScan(result.content);
      }
    } catch (error) {
      console.error('Native scanner error:', error);
      onError?.(error as Error);
    } finally {
      setIsScanning(false);
      document.querySelector('body')?.classList.remove('scanner-active');
    }
  }, [isCapacitor, onScan, onError, notification]);

  const stopNativeScanner = useCallback(async () => {
    if (!isCapacitor) return;

    try {
      const { BarcodeScanner } = await import('@capacitor-community/barcode-scanner');
      await BarcodeScanner.showBackground();
      await BarcodeScanner.stopScan();
      document.querySelector('body')?.classList.remove('scanner-active');
    } catch (error) {
      console.error('Error stopping native scanner:', error);
    }
    setIsScanning(false);
  }, [isCapacitor]);

  // Web-based scanner using getUserMedia
  const startWebScanner = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;
      setHasPermission(true);
      setIsScanning(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        scanFrame();
      }
    } catch (error) {
      console.error('Web scanner error:', error);
      setHasPermission(false);
      onError?.(error as Error);
    }
  }, [onError]);

  const stopWebScanner = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  }, []);

  // Scan video frames for QR codes (web fallback)
  const scanFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isScanning) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx || video.readyState !== video.HAVE_ENOUGH_DATA) {
      requestAnimationFrame(scanFrame);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    try {
      // Use the BarcodeDetector API if available
      if ('BarcodeDetector' in window) {
        const barcodeDetector = new (window as any).BarcodeDetector({
          formats: ['qr_code'],
        });
        const barcodes = await barcodeDetector.detect(canvas);
        
        if (barcodes.length > 0) {
          onScan(barcodes[0].rawValue);
          stopWebScanner();
          return;
        }
      }
    } catch (error) {
      // BarcodeDetector not available or failed
    }

    if (isScanning) {
      requestAnimationFrame(scanFrame);
    }
  }, [isScanning, onScan, stopWebScanner]);

  // Toggle torch
  const toggleTorch = async () => {
    if (isCapacitor) {
      try {
        const { BarcodeScanner } = await import('@capacitor-community/barcode-scanner');
        await BarcodeScanner.toggleTorch();
        setTorchOn(!torchOn);
      } catch (error) {
        console.error('Torch toggle error:', error);
      }
    } else if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      const capabilities = track.getCapabilities() as any;
      
      if (capabilities.torch) {
        await track.applyConstraints({
          advanced: [{ torch: !torchOn } as any],
        });
        setTorchOn(!torchOn);
      }
    }
  };

  // Start scanning
  const startScanning = () => {
    if (isCapacitor) {
      startNativeScanner();
    } else {
      startWebScanner();
    }
  };

  // Stop scanning
  const stopScanning = () => {
    if (isCapacitor) {
      stopNativeScanner();
    } else {
      stopWebScanner();
    }
    onClose?.();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isCapacitor) {
        stopNativeScanner();
      } else {
        stopWebScanner();
      }
    };
  }, [isCapacitor, stopNativeScanner, stopWebScanner]);

  // Permission denied state
  if (hasPermission === false) {
    return (
      <Card className={cn('overflow-hidden', className)}>
        <CardContent className="flex flex-col items-center justify-center p-8 text-center">
          <Camera className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Camera Access Required</h3>
          <p className="text-muted-foreground mb-4">
            Please allow camera access to scan QR codes.
          </p>
          <Button onClick={startScanning}>Try Again</Button>
        </CardContent>
      </Card>
    );
  }

  // Scanning state
  if (isScanning && !isCapacitor) {
    return (
      <div className={cn('relative overflow-hidden rounded-lg', className)}>
        {/* Video feed */}
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Scanning overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-64 h-64">
            {/* Corner markers */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg" />
            
            {/* Scanning line animation */}
            <div className="absolute left-4 right-4 h-0.5 bg-primary animate-scan" />
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full bg-black/50 hover:bg-black/70"
            onClick={toggleTorch}
          >
            {torchOn ? (
              <FlashlightOff className="h-5 w-5 text-white" />
            ) : (
              <Flashlight className="h-5 w-5 text-white" />
            )}
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full bg-black/50 hover:bg-black/70"
            onClick={stopScanning}
          >
            <X className="h-5 w-5 text-white" />
          </Button>
        </div>
      </div>
    );
  }

  // Initial state - ready to scan
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="flex flex-col items-center justify-center p-8 text-center">
        <div className="rounded-full bg-primary/10 p-6 mb-4">
          <Camera className="h-12 w-12 text-primary" />
        </div>
        <h3 className="text-lg font-semibold mb-2">Ready to Scan</h3>
        <p className="text-muted-foreground mb-6">
          Point your camera at the gym&apos;s QR code to check in or out.
        </p>
        <Button size="lg" onClick={startScanning} className="gap-2">
          <Camera className="h-5 w-5" />
          Open Scanner
        </Button>
      </CardContent>
    </Card>
  );
}
