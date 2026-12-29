import { LICENSE_STORE, idbGet, idbSet, isIndexedDBSupported } from './indexedDb';

/**
 * Unique product identifier for EG4 Lite Movil.
 * Keys signed for a different product ID will be rejected even if they use
 * the same Egragi public key.
 */
export const APP_LICENSE_ID = 'eg4-lite-movil';

/**
 * Public ECDSA P-256 verification key (verify-only).
 * The matching private key MUST stay exclusively inside the private
 * offline license generator and must NEVER be placed inside this app.
 */
export const LICENSE_PUBLIC_KEY_JWK: JsonWebKey = {
  key_ops: ['verify'],
  ext: true,
  kty: 'EC',
  x: 'pfTFtqGkPghjumUQKdCMJ44fOq-J7vLIKT86xnLxahw',
  y: 'W9xd6Z2tgrnb0f-QDtczg8Admx9BZhcN3q-1VSn1iGQ',
  crv: 'P-256',
};

const KEY_DEVICE_ID = 'eg4_license_device_id_v1';
const KEY_LICENSE_TOKEN = 'eg4_license_token_v1';
const KEY_LAST_SEEN = 'eg4_license_last_seen_v1';

const LICENSE_PREFIX = 'EGRAGI1';
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CLOCK_ROLLBACK_TOLERANCE_SEC = 86400; // 24 hours tolerance for timezone/DST adjustments

export type LicensePlan = 'perpetual' | 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'custom';

export interface LicensePayload {
  v: number;
  app: string;
  id: string;
  plan: LicensePlan;
  iat: number; // issued-at Unix timestamp (seconds)
  exp: number; // expiration Unix timestamp (seconds), 0 = permanent
}

export type LicenseStatus =
  | 'valid'
  | 'missing'
  | 'invalid_format'
  | 'invalid_signature'
  | 'wrong_app'
  | 'wrong_device'
  | 'expired'
  | 'clock_tampered';

export interface LicenseCheckResult {
  valid: boolean;
  status: LicenseStatus;
  installationId: string;
  message: string;
  payload?: LicensePayload;
  token?: string;
  daysRemaining?: number | null; // null = permanent
}

async function readMeta<T>(key: string): Promise<T | undefined> {
  if (isIndexedDBSupported()) {
    try {
      const val = await idbGet<T>(key, LICENSE_STORE);
      if (val !== undefined) return val;
    } catch {
      // Fallback to localStorage
    }
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {
    // Ignore storage errors
  }
  return undefined;
}

async function writeMeta<T>(key: string, value: T): Promise<void> {
  if (isIndexedDBSupported()) {
    try {
      await idbSet(key, value, LICENSE_STORE);
    } catch {
      // Continue to localStorage mirror
    }
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export function normalizeInstallationId(id: string): string {
  return id.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function generateInstallationId(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let raw = '';
  for (let i = 0; i < bytes.length; i++) {
    raw += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return `EG4M-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export async function getOrCreateInstallationId(): Promise<string> {
  const existing = await readMeta<string>(KEY_DEVICE_ID);
  if (existing && typeof existing === 'string' && existing.trim().length >= 8) {
    // Ensure mirrored in both stores
    await writeMeta(KEY_DEVICE_ID, existing);
    return existing;
  }
  const created = generateInstallationId();
  await writeMeta(KEY_DEVICE_ID, created);
  return created;
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const normalized = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function utf8FromBytes(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

let cachedPublicKey: CryptoKey | null = null;

async function getVerifyKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey;
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API no está disponible en este navegador.');
  }
  cachedPublicKey = await crypto.subtle.importKey(
    'jwk',
    LICENSE_PUBLIC_KEY_JWK,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
  return cachedPublicKey;
}

function getCurrentUnixSec(): number {
  return Math.floor(Date.now() / 1000);
}

export function formatLicensePlan(plan?: LicensePlan): string {
  switch (plan) {
    case 'perpetual':
      return 'Permanente';
    case 'monthly':
      return 'Mensual';
    case 'quarterly':
      return 'Trimestral';
    case 'semiannual':
      return 'Semestral';
    case 'annual':
      return 'Anual';
    case 'custom':
      return 'Personalizada';
    default:
      return 'Estándar';
  }
}

export function formatLicenseExpiration(exp?: number): string {
  if (!exp || exp === 0) return 'Sin vencimiento';
  return new Date(exp * 1000).toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export async function verifyLicenseToken(
  rawToken: string,
  installationId: string,
  checkClockRollback = true
): Promise<LicenseCheckResult> {
  const token = rawToken.replace(/\s+/g, '').trim();
  if (!token) {
    return {
      valid: false,
      status: 'missing',
      installationId,
      message: 'Introduce un código de licencia para activar la aplicación.',
    };
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== LICENSE_PREFIX) {
    return {
      valid: false,
      status: 'invalid_format',
      installationId,
      message: 'El formato del código de licencia no es válido. Verifica que lo copiaste completo.',
    };
  }

  const [, payloadB64, sigB64] = parts;
  let payloadBytes: Uint8Array;
  let sigBytes: Uint8Array;
  let payload: LicensePayload;

  try {
    payloadBytes = base64UrlToUint8Array(payloadB64);
    sigBytes = base64UrlToUint8Array(sigB64);
    const parsed = JSON.parse(utf8FromBytes(payloadBytes)) as Partial<LicensePayload>;
    if (
      !parsed ||
      typeof parsed.app !== 'string' ||
      typeof parsed.id !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      throw new Error('Campos de licencia incompletos');
    }
    payload = {
      v: parsed.v ?? 1,
      app: parsed.app,
      id: parsed.id,
      plan: (parsed.plan as LicensePlan) || 'custom',
      iat: parsed.iat ?? 0,
      exp: parsed.exp,
    };
  } catch {
    return {
      valid: false,
      status: 'invalid_format',
      installationId,
      message: 'El código de licencia está dañado o incompleto.',
    };
  }

  try {
    const publicKey = await getVerifyKey();
    const signedData = new TextEncoder().encode(`${LICENSE_PREFIX}.${payloadB64}`);
    const isSigValid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      sigBytes.slice().buffer as ArrayBuffer,
      signedData.slice().buffer as ArrayBuffer
    );

    if (!isSigValid) {
      return {
        valid: false,
        status: 'invalid_signature',
        installationId,
        message: 'La firma digital de esta licencia no es válida o fue modificada.',
      };
    }
  } catch {
    return {
      valid: false,
      status: 'invalid_signature',
      installationId,
      message: 'No se pudo verificar la firma digital en este navegador.',
    };
  }

  if (payload.app !== APP_LICENSE_ID) {
    return {
      valid: false,
      status: 'wrong_app',
      installationId,
      message: 'Esta clave de licencia pertenece a otra aplicación.',
    };
  }

  if (normalizeInstallationId(payload.id) !== normalizeInstallationId(installationId)) {
    return {
      valid: false,
      status: 'wrong_device',
      installationId,
      message: 'Esta clave no corresponde al ID de instalación de este dispositivo.',
    };
  }

  const nowSec = getCurrentUnixSec();

  if (payload.exp > 0) {
    if (checkClockRollback) {
      const lastSeen = (await readMeta<number>(KEY_LAST_SEEN)) || 0;
      if (lastSeen > 0 && nowSec + CLOCK_ROLLBACK_TOLERANCE_SEC < lastSeen) {
        return {
          valid: false,
          status: 'clock_tampered',
          installationId,
          payload,
          message:
            'La fecha del dispositivo parece haber sido atrasada. Ajusta la fecha y hora correcta para continuar.',
        };
      }
    }

    if (nowSec > payload.exp) {
      return {
        valid: false,
        status: 'expired',
        installationId,
        payload,
        daysRemaining: 0,
        message: `Tu licencia venció el ${formatLicenseExpiration(payload.exp)}. Envía tu ID para renovarla.`,
      };
    }
  }

  const daysRemaining =
    payload.exp > 0 ? Math.max(0, Math.ceil((payload.exp - nowSec) / 86400)) : null;

  return {
    valid: true,
    status: 'valid',
    installationId,
    payload,
    token,
    daysRemaining,
    message:
      payload.exp === 0
        ? 'Licencia permanente activa.'
        : `Licencia activa hasta el ${formatLicenseExpiration(payload.exp)}.`,
  };
}

export async function checkStoredLicense(): Promise<LicenseCheckResult> {
  const installationId = await getOrCreateInstallationId();
  const storedToken = await readMeta<string>(KEY_LICENSE_TOKEN);

  if (!storedToken) {
    return {
      valid: false,
      status: 'missing',
      installationId,
      message: 'Esta instalación aún no ha sido activada.',
    };
  }

  const result = await verifyLicenseToken(storedToken, installationId, true);

  if (result.valid) {
    const nowSec = getCurrentUnixSec();
    const lastSeen = (await readMeta<number>(KEY_LAST_SEEN)) || 0;
    if (nowSec > lastSeen) {
      await writeMeta(KEY_LAST_SEEN, nowSec);
    }
  }

  return result;
}

export async function activateLicenseKey(rawToken: string): Promise<LicenseCheckResult> {
  const installationId = await getOrCreateInstallationId();
  const result = await verifyLicenseToken(rawToken, installationId, false);

  if (result.valid && result.token) {
    await writeMeta(KEY_LICENSE_TOKEN, result.token);
    const nowSec = getCurrentUnixSec();
    await writeMeta(KEY_LAST_SEEN, nowSec);
  }

  return result;
}
