export const formatUSD = (val: number = 0): string => {
  const safe = Number.isFinite(val) ? val : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
};

export const formatBS = (val: number = 0): string => {
  const safe = Number.isFinite(val) ? val : 0;
  return `Bs. ${new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe)}`;
};

export const toBs = (amountUSD: number, rate: number): number => {
  const safeUSD = Number.isFinite(amountUSD) ? amountUSD : 0;
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 1;
  return Number((safeUSD * safeRate).toFixed(2));
};

export const toUSD = (amountBS: number, rate: number): number => {
  const safeBS = Number.isFinite(amountBS) ? amountBS : 0;
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  return Number((safeBS / rate).toFixed(2));
};

export const openExternalUrl = (url: string): void => {
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // Ignore navigation failures
  }
};

export const formatDate = (isoString: string): string => {
  try {
    return new Date(isoString).toLocaleDateString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
};

export const formatDateTime = (isoString: string): string => {
  try {
    return new Date(isoString).toLocaleDateString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoString;
  }
};

export const padNumber = (num: number, digits: number = 6): string => {
  let s = num + '';
  while (s.length < digits) s = '0' + s;
  return s;
};

export const PAYMENT_METHOD_NAMES: Record<string, string> = {
  efectivo_usd: 'Efectivo Divisas ($)',
  efectivo_bs: 'Efectivo Bolívares (Bs)',
  pago_movil: 'Pago Móvil (Bs)',
  punto_venta: 'Punto de Venta / Tarjeta (Bs)',
  zelle: 'Zelle ($)',
  biopago: 'BioPago BDV (Bs)',
  credito: 'Venta a Crédito',
};

// Web Audio API tactile audio feedback for mobile clicks / scanner
let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

export const playScanBeep = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1850, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  } catch {
    // Ignore audio permission errors
  }
};

export const playSuccessChime = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const playNote = (freq: number, start: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };
    playNote(523.25, now, 0.1);
    playNote(659.25, now + 0.07, 0.12);
    playNote(783.99, now + 0.14, 0.22);
  } catch {
    // Ignore audio permission errors
  }
};
