'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Download, X, Smartphone, Sparkles } from 'lucide-react';

export default function PwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('PWA Service Worker registered:', reg.scope);
        })
        .catch((err) => {
          console.warn('PWA SW registration fallback:', err);
        });
    }

    // 2. Deteksi Standalone Mode (Jika sudah di-install, banner tidak muncul)
    if (typeof window !== 'undefined') {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://');

      if (isStandalone) {
        return;
      }
    }

    // 3. Listener beforeinstallprompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!sessionStorage.getItem('pwa_prompt_dismissed')) {
        setShowBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    } else {
      alert(
        'Untuk memasang di HP / Laptop:\n1. Di Chrome Android: Tekan titik tiga (⋮) lalu pilih "Tambahkan ke Layar Utama" atau "Install Aplikasi".\n2. Di iPhone (Safari): Tekan tombol Bagikan (Share kotak panah ke atas) lalu pilih "Tambah ke Layar Utama".'
      );
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    sessionStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  if (!showBanner) return null;

  return (
    <div className="fixed top-3 left-3 right-3 z-50 max-w-md mx-auto no-print animate-slide-down">
      <div className="bg-[#0f172a] text-white border border-slate-700/80 rounded-3xl p-4 shadow-2xl shadow-slate-900/40 flex flex-col gap-3 relative overflow-hidden">
        {/* Subtle glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex gap-3 items-center">
            <div className="w-12 h-12 rounded-2xl bg-white p-1 border border-white/20 flex items-center justify-center shadow-md flex-shrink-0">
              <img
                src="/icons/icon-192x192.png"
                alt="Logo SMP PGRI 1 Japah"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="font-extrabold text-xs text-white leading-tight">
                  SMP PGRI 1 JAPAH
                </h4>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-blue-500/30 text-blue-300">
                  PWA
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Pasang di HP Anda untuk akses instan layar penuh
              </p>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 flex gap-2 pt-1">
          <button
            onClick={handleInstall}
            className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>PASANG APLIKASI SEKARANG</span>
          </button>
          <button
            onClick={handleDismiss}
            className="py-2.5 px-3.5 bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white text-xs font-bold rounded-2xl transition cursor-pointer"
          >
            Nanti
          </button>
        </div>
      </div>
    </div>
  );
}
