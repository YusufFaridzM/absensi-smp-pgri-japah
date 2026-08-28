'use client';

import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export default function PwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // 1. Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }

    // 2. Deteksi Standalone Mode (Jika sudah di-install, banner tidak muncul)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) {
      return;
    }

    // 3. Listener beforeinstallprompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!localStorage.getItem('pwa_dismissed')) {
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
        'Untuk memasang aplikasi ini: Buka menu browser (⋮ pada Chrome Android / ikon Install di desktop), lalu pilih "Tambahkan ke Layar Utama" / "Install Aplikasi".'
      );
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa_dismissed', 'true');
  };

  if (!showBanner) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-50 max-w-md mx-auto bg-white border border-blue-200 rounded-3xl p-4 shadow-2xl flex flex-col gap-3 animate-slide-down">
      <div className="flex items-start justify-between">
        <div className="flex gap-3 items-center">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-md shadow-blue-500/20">
            P
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 leading-tight">
              Install Absensi SMP PGRI
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Pasang di HP agar dapat dibuka cepat seperti aplikasi
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={handleInstall}
          className="flex-1 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Download className="w-4 h-4" />
          INSTALL APLIKASI
        </button>
        <button
          onClick={handleDismiss}
          className="min-h-[44px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl transition"
        >
          NANTI
        </button>
      </div>
    </div>
  );
}
