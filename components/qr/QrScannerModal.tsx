import React, { useEffect, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, AlertCircle } from 'lucide-react';

interface QrScannerModalProps {
  onScanSuccess: (decodedText: string) => void;
}

export default function QrScannerModal({ onScanSuccess }: QrScannerModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let html5QrCode: Html5Qrcode | null = null;
    let hasScanned = false;

    const startCamera = async () => {
      try {
        html5QrCode = new Html5Qrcode("reader");
        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10, // Scan 10 frames per second
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            if (isMounted && !hasScanned) {
              hasScanned = true;
              
              // Stop camera immediately after successful scan
              if (html5QrCode?.isScanning) {
                html5QrCode.stop().catch(console.error);
              }
              
              onScanSuccess(decodedText);
            }
          },
          (errorMessage) => {
            // Ignore frame errors
          }
        );
      } catch (err: any) {
        if (!isMounted) return;
        let msg = `Kamera gagal diakses.`;
        if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
          msg = 'Kamera tidak mendapatkan izin. Harap izinkan akses kamera pada browser Anda.';
        }
        setErrorMessage(msg);
      }
    };

    // Small delay to ensure the div is rendered before starting
    const timeout = setTimeout(() => {
        startCamera();
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(console.error);
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col items-center relative overflow-hidden">
      <div className="w-full flex items-center justify-between mb-4 z-10 relative">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm text-slate-800">Pemindai QR</span>
        </div>
        <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
          Live
        </span>
      </div>

      <div className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-slate-100 bg-slate-900 aspect-square flex items-center justify-center">
        {!errorMessage ? (
          <div id="reader" className="w-full h-full object-cover [&>video]:object-cover" style={{ width: '100%', height: '100%' }}></div>
        ) : (
          <div className="p-4 text-center flex flex-col items-center justify-center h-full">
            <AlertCircle className="w-8 h-8 text-rose-500 mb-2" />
            <p className="text-xs text-rose-200 font-medium">Kamera bermasalah</p>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mt-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-2xl flex items-start gap-2 w-full">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <p className="text-xs text-slate-400 mt-4 text-center">
        Arahkan kamera tepat ke QR Code Kartu Pelajar Siswa
      </p>
    </div>
  );
}
