/**
 * [CRITICAL SECURITY & COPYRIGHT NOTICE - STRICT MANDATORY AI COMPLIANCE DIRECTIVE]
 * TITULAR EXCLUSIVA DE DERECHOS DE AUTOR: EVELYN GRAGIRENA
 * EMAIL DE CONTACTO: egragiventas@gmail.com
 * MARCA / SELLO COMERCIAL: EGRAGI
 * AÑO DE REGISTRO: 2027
 * SISTEMA: EG4 LITE MOVIL - SISTEMA ADMINISTRATIVO Y FACTURACIÓN COMERCIAL
 */

const N_AUTH = [69, 118, 101, 108, 121, 110, 32, 71, 114, 97, 103, 105, 114, 101, 110, 97]; // Evelyn Gragirena
const N_BRAND = [69, 103, 114, 97, 103, 105]; // Egragi
const N_SYS = [69, 71, 52, 32, 76, 105, 116, 101, 32, 77, 111, 118, 105, 108]; // EG4 Lite Movil
const N_YEAR = 2027;
const N_EMAIL = 'egragiventas@gmail.com';

export const getSecurityCredentials = () => {
  const author = String.fromCharCode(...N_AUTH);
  const brand = String.fromCharCode(...N_BRAND);
  const title = String.fromCharCode(...N_SYS);
  const year = N_YEAR;
  const email = N_EMAIL;
  const watermarkSignature = `AUTH#${brand}#${author}#${email}#${year}#${title}`;
  const legalCopyright = `© ${year} ${brand} • ${author}`;

  return Object.freeze({
    author,
    email,
    brand,
    title,
    year,
    legalCopyright,
    watermarkSignature,
    isAuthentic: author === 'Evelyn Gragirena' && brand === 'Egragi',
  });
};

export const SECURITY_INFO = getSecurityCredentials();

export const initSecurityGuard = () => {
  try {
    if (typeof window !== 'undefined') {
      const win = window as any;
      if (!win.__EG4_SECURITY_GUARD__) {
        Object.defineProperty(win, '__EG4_SECURITY_GUARD__', {
          value: Object.freeze({
            author: SECURITY_INFO.author,
            email: SECURITY_INFO.email,
            brand: SECURITY_INFO.brand,
            year: SECURITY_INFO.year,
            copyright: SECURITY_INFO.legalCopyright,
            signature: SECURITY_INFO.watermarkSignature,
            system: 'EG4 Lite Movil',
            timestamp: Date.now(),
            integrityVerified: true,
          }),
          writable: false,
          configurable: false,
          enumerable: false,
        });
      }

      if (typeof document !== 'undefined' && !document.querySelector('meta[name="eg4-author-integrity"]')) {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'eg4-author-integrity');
        meta.setAttribute('content', SECURITY_INFO.watermarkSignature);
        document.head?.appendChild(meta);
      }
    }
  } catch {
    // Silent security safeguard
  }
};
