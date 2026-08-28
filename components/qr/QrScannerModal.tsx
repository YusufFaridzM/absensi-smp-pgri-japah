'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import jsQR from 'jsqr';
import { Camera, AlertCircle, RefreshCw, SwitchCamera } from 'lucide-react';

interface QrScannerModalProps {
  onScanSuccess: (decodedText: string) => void;
  title?: string;
  helperText?: string;
  continuous?: boolean;
}

// Suara Beep Sukses Presensi (Web Audio API)
function playSuccessBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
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
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Simpan callback di ref agar re-render parent TIDAK pernah merestart/mematikan kamera
  const onScanSuccessRef = useRef(onScanSuccess);
  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  const lastScannedTextRef = useRef<string>('');
  const lastScanTimeRef = useRef<number>(0);
  const hasScannedRef = useRef<boolean>(false);

  // Hentikan Stream Kamera secara bersih
  const stopCamera = useCallback(() => {
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  }, []);

  // Filter kamera utama 1x belakang
  const pickBestMainCamera = (devices: MediaDeviceInfo[]): MediaDeviceInfo | null => {
    if (!devices || devices.length === 0) return null;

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

    // Hindari ultrawide, 0.5x, macro
    const mainCamera = backCameras.find((d) => {
      const label = (d.label || '').toLowerCase();
      return (
        !label.includes('wide') &&
        !label.includes('ultra') &&
        !label.includes('macro') &&
        !label.includes('0.5') &&
        !label.includes('depth')
      );
    });

    return mainCamera || backCameras[0] || devices[0];
  };

  // Mulai Kamera Asli Browser (Native MediaStream)
  const startCamera = useCallback(
    async (targetDeviceId?: string) => {
      setIsStarting(true);
      setErrorMessage(null);
      hasScannedRef.current = false;
      stopCamera();

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Browser Anda tidak mendukung akses kamera.');
        }

        // Ambil daftar kamera jika belum
        let availableDevices = cameras;
        try {
          const all = await navigator.mediaDevices.enumerateDevices();
          const videoDevs = all.filter((d) => d.kind === 'videoinput');
          if (videoDevs.length > 0) {
            availableDevices = videoDevs;
            setCameras(videoDevs);
          }
        } catch {
          // ignore
        }

        let chosenId = targetDeviceId || selectedCameraId;
        if (!chosenId && availableDevices.length > 0) {
          const best = pickBestMainCamera(availableDevices);
          if (best) {
            chosenId = best.deviceId;
            setSelectedCameraId(best.deviceId);
          }
        }

        // Constraints prioritas kamera utama 1x
        const constraints: MediaStreamConstraints = {
          audio: false,
          video: chosenId
            ? { deviceId: { exact: chosenId } }
            : {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsScanning(true);
        setIsStarting(false);

        // Canvas untuk pemrosesan frame jsQR
        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        // Loop pemindaian frame (60fps ultra-smooth)
        const scanLoop = () => {
          if (
            videoRef.current &&
            videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
            ctx
          ) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });

            if (code && code.data && code.data.trim()) {
              const decodedText = code.data.trim();
              const now = Date.now();

              if (continuous) {
                // Mode Continuous: Cooldown 2 detik untuk QR yang sama
                if (
                  decodedText !== lastScannedTextRef.current ||
                  now - lastScanTimeRef.current > 2000
                ) {
                  lastScannedTextRef.current = decodedText;
                  lastScanTimeRef.current = now;
                  playSuccessBeep();
                  onScanSuccessRef.current(decodedText);
                }
              } else {
                // Mode Single: Hentikan dan kirim
                if (!hasScannedRef.current) {
                  hasScannedRef.current = true;
                  playSuccessBeep();
                  stopCamera();
                  onScanSuccessRef.current(decodedText);
                  return;
                }
              }
            }
          }

          animFrameIdRef.current = requestAnimationFrame(scanLoop);
        };

        animFrameIdRef.current = requestAnimationFrame(scanLoop);
      } catch (err: any) {
        setIsStarting(false);
        setIsScanning(false);

        let msg = 'Kamera tidak dapat diakses.';
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          msg = 'Izin kamera ditolak. Harap izinkan akses kamera pada browser Anda.';
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          msg = 'Kamera tidak ditemukan pada perangkat Anda.';
        } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
          msg = 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi lain lalu coba lagi.';
        }
        setErrorMessage(msg);
      }
    },
    [cameras, selectedCameraId, continuous, stopCamera]
  );

  // Ganti Lensa Kamera
  const handleSwitchCamera = () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex((c) => c.deviceId === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCam = cameras[nextIndex];
    setSelectedCameraId(nextCam.deviceId);
    startCamera(nextCam.deviceId);
  };

  // Inisialisasi awal
  useEffect(() => {
    startCamera();

    // Auto-resume jika tab aktif kembali
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !streamRef.current) {
        startCamera();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopCamera();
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

          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
              isScanning
                ? 'text-emerald-600 bg-emerald-50'
                : isStarting
                ? 'text-amber-600 bg-amber-50 animate-pulse'
                : 'text-rose-600 bg-rose-50'
            }`}
          >
            {isScanning ? 'Aktif' : isStarting ? 'Menghubungkan...' : 'Mati'}
          </span>
        </div>
      </div>

      {/* Camera Viewfinder (Native HTML5 Video) */}
      <div className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-square flex items-center justify-center shadow-inner">
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          className="w-full h-full object-cover"
        />

        {/* Laser / Scanner Reticle Overlay */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[72%] h-[72%] border-2 border-indigo-500/80 rounded-2xl relative shadow-lg">
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-indigo-400 rounded-tl-lg" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-indigo-400 rounded-tr-lg" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-indigo-400 rounded-bl-lg" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-indigo-400 rounded-br-lg" />
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute top-1/2 -translate-y-1/2 animate-pulse" />
            </div>
          </div>
        )}

        {isStarting && !errorMessage && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white z-20">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
            <p className="text-xs font-semibold text-slate-200">
              Menghubungkan Kamera Utama...
            </p>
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
              onClick={() => startCamera(selectedCameraId || undefined)}
              className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition cursor-pointer shadow-md"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Nyalakan Ulang Kamera</span>
            </button>
          </div>
        )}
      </div>

      {/* Help text */}
      <p className="text-xs text-slate-400 mt-4 text-center">{helperText}</p>
    </div>
  );
}
