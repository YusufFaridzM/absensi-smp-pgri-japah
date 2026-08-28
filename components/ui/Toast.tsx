'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastProps {
  show: boolean;
  type?: 'success' | 'error' | 'info';
  message: string;
  onClose?: () => void;
}

export default function Toast({ show, type = 'success', message, onClose }: ToastProps) {
  if (!show) return null;

  const bgColors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-blue-600 text-white',
  };

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 flex-shrink-0" />,
    error: <AlertCircle className="w-5 h-5 flex-shrink-0" />,
    info: <Info className="w-5 h-5 flex-shrink-0" />,
  };

  return (
    <div className="fixed top-4 left-4 right-4 z-50 max-w-md mx-auto animate-slide-down">
      <div
        className={`flex items-center justify-between px-4 py-3 rounded-2xl shadow-xl ${bgColors[type]}`}
      >
        <div className="flex items-center gap-3">
          {icons[type]}
          <p className="text-sm font-semibold leading-tight">{message}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
