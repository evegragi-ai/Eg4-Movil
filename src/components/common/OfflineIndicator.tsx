import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-16 left-3 z-40 flex items-center gap-2 rounded-xl bg-amber-600/95 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg border border-amber-400/50 backdrop-blur-xs"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Modo sin conexión — Datos locales activos</span>
    </div>
  );
};
