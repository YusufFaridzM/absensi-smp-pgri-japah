'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Html5Qrcode, CameraDevice } from 'html5-qrcode';
import { Camera, AlertCircle, RefreshCw, SwitchCamera } from 'lucide-react';

interface QrScannerModalProps {
  onScanSuccess: (decodedText: string) => void;
  title?: string;
  helperText?: string;
  continuous?: boolean;
}

// Suara Beep Sukses Presensi
function playSuccessBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz (A5)
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    }
  } catch {
    // ignore audio block
  }
}

export default function QrScannerModal({
  onScanSuccess,
  title = 'Pemindai QR',
  helperText = 'Arahkan kamera ke QR Code',
  continuous = false,
}: QrScannerModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const hasScannedRef = useRef<boolean>(false);
  const lastScannedTextRef = useRef<string>('');
  const lastScanTimeRef = useRef<number>(0);
  const containerId = 'qr-reader-container';

  // 1. Pilih kamera utama (bukan ultrawide / bukan front)
  const pickBestMainCamera = (devices: CameraDevice[]): CameraDevice | null => {
    if (!devices || devices.length === 0) return null;

    // Filter kamera belakang
    const backCameras = devices.filter((d) => {
      const label = (d.label || '').toLowerCase();
      return (
        !label.includes('front') &&
        !label.includes('depan') &&
        !label.includes('selfie') &&
        !label.includes('user')
      );
    });

    if (backCameras.length === 0) return devices[0];

    // Filter keluar ultrawide, 0.5x, macro, wide-angle sekunder
    const mainCamera = backCameras.find((d) => {
      const label = (d.label || '').toLowerCase();
      return (
        !label.includes('wide') &&
        !label.includes('ultra') &&
        !label.includes('macro') &&
        !label.includes('0.5') &&
        !label.includes('depth') &&
        !label.includes('tele')
      );
    });

    return mainCamera || backCameras[0] || devices[0];
  };

  // 2. Mulai Scanner dengan ID Kamera atau Facing Mode
  const startScanner = useCallback(
    async (cameraId?: string) => {
      setIsStarting(true);
      setErrorMessage(null);
      hasScannedRef.current = false;

      // Hentikan instance sebelumnya jika aktif
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        try {
          await html5QrCodeRef.current.stop();
        } catch {
          // ignore
        }
      }

      try {
        // Ambil daftar kamera jika belum
        let availableCameras = cameras;
        if (availableCameras.length === 0) {
          try {
            availableCameras = await Html5Qrcode.getCameras();
            setCameras(availableCameras);
          } catch {
            // ignore
          }
        }

        let targetCameraId = cameraId;
        if (!targetCameraId && availableCameras.length > 0) {
          const best = pickBestMainCamera(availableCameras);
          if (best) {
            targetCameraId = best.id;
            setSelectedCameraId(best.id);
          }
        }

        if (!html5QrCodeRef.current) {
          html5QrCodeRef.current = new Html5Qrcode(containerId);
        }

        const cameraConfig = targetCameraId
          ? { deviceId: { exact: targetCameraId } }
          : { facingMode: 'environment' };

        const qrConfig = {
          fps: 15,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const qrEdge = Math.floor(minEdge * 0.72);
            return {
              width: Math.max(qrEdge, 200),
              height: Math.max(qrEdge, 200),
            };
          },
          aspectRatio: 1.0,
        };

        await html5QrCodeRef.current.start(
          cameraConfig,
          qrConfig,
          (decodedText) => {
            const now = Date.now();
            // Jika continuous: cegah scan barcode yang sama persis dalam waktu 2.5 detik
            if (continuous) {
              if (
                decodedText === lastScannedTextRef.current &&
                now - lastScanTimeRef.current < 2500
              ) {
                return;
              }
              lastScannedTextRef.current = decodedText;
              lastScanTimeRef.current = now;
              playSuccessBeep();
              onScanSuccess(decodedText);
              return;
            }

            // Jika single-scan mode: hentikan kamera setelah dapat 1 hasil
            if (!hasScannedRef.current) {
              hasScannedRef.current = true;
              playSuccessBeep();
              if (html5QrCodeRef.current?.isScanning) {
                html5QrCodeRef.current.stop().catch(console.error);
                setIsScanning(false);
              }
              onScanSuccess(decodedText);
            }
          },
          () => {
            // Abaikan frame error biasa
          }
        );

        setIsScanning(true);
        setIsStarting(false);
      } catch (err: any) {
        setIsStarting(false);
        setIsScanning(false);
        setIsScanning(false);

        // Coba fallback dengan facingMode environment generik
        if (cameraId) {
          try {
            if (html5QrCodeRef.current) {
              await html5QrCodeRef.current.start(
                { facingMode: 'environment' },
                { fps: 15, qrbox: { width: 250, height: 250 } },
                (decodedText) => {
                  if (!hasScannedRef.current) {
                    hasScannedRef.current = true;
                    html5QrCodeRef.current?.stop().catch(console.error);
                    onScanSuccess(decodedText);
                  }
                },
                () => {}
              );
              setIsScanning(true);
              return;
            }
          } catch {
            // fallback error
          }
        }

        let msg = 'Kamera tidak dapat diakses.';
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          msg = 'Izin kamera ditolak. Harap izinkan akses kamera pada pengaturan browser Anda.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          msg = 'Kamera tidak ditemukan pada perangkat Anda.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          msg = 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi lain lalu coba lagi.';
        }
        setErrorMessage(msg);
      }
    },
    [cameras, onScanSuccess]
  );

  // 3. Switch Camera (Toggle ke kamera berikutnya)
  const handleSwitchCamera = () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex((c) => c.id === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCam = cameras[nextIndex];
    setSelectedCameraId(nextCam.id);
    startScanner(nextCam.id);
  };

  useEffect(() => {
    let timer = setTimeout(() => {
      startScanner();
    }, 250);

    return () => {
      clearTimeout(timer);
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col items-center relative overflow-hidden">
      {/* Header Bar */}
      <div className="w-full flex items-center justify-between mb-4 z-10 relative">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm text-slate-800">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          {cameras.length > 1 && (
            <button
              type="button"
              onClick={handleSwitchCamera}
              className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[11px] rounded-xl flex items-center gap-1.5 transition cursor-pointer"
              title="Ganti Lensa Kamera"
            >
              <SwitchCamera className="w-3.5 h-3.5 text-indigo-600" />
              <span>Ganti Kamera</span>
            </button>
          )}

          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
            isScanning
              ? 'text-emerald-600 bg-emerald-50'
              : isStarting
              ? 'text-amber-600 bg-amber-50 animate-pulse'
              : 'text-rose-600 bg-rose-50'
          }`}>
            {isScanning ? 'Aktif' : isStarting ? 'Memuat...' : 'Mati'}
          </span>
        </div>
      </div>

      {/* Camera Viewfinder */}
      <div className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-square flex items-center justify-center shadow-inner">
        <div
          id={containerId}
          className="w-full h-full object-cover [&>video]:object-cover"
          style={{ width: '100%', height: '100%' }}
        />

        {isStarting && !errorMessage && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white z-20">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
            <p className="text-xs font-semibold text-slate-200">Menghubungkan Kamera Utama...</p>
          </div>
        )}

        {errorMessage && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-20 text-white">
            <AlertCircle className="w-10 h-10 text-rose-500 mb-3" />
            <p className="text-xs font-bold text-rose-300 mb-4 leading-relaxed">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => startScanner(selectedCameraId || undefined)}
              className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition cursor-pointer shadow-md"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Hubungkan Ulang</span>
            </button>
          </div>
        )}
      </div>

      {/* Help text */}
      <p className="text-xs text-slate-400 mt-4 text-center">
        {helperText}
      </p>
    </div>
  );
}
