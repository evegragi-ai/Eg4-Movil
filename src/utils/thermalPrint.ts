/**
 * Isolated hidden-iframe thermal printing engine calibrated for 58mm and 80mm rolls.
 * Keeps printable widths exact (58mm -> 48mm, 80mm -> 72mm) with safe physical margins.
 */

export interface ThermalPrintOptions {
  paperWidth: '58mm' | '80mm' | 'carta';
  title?: string;
}

export function printHtmlInIsolatedIframe(elementOrHtml: HTMLElement | string, options: ThermalPrintOptions): void {
  const { paperWidth, title = 'EG4 Lite Movil - Comprobante' } = options;

  const isLetter = paperWidth === 'carta';
  const pageWidth = isLetter ? '210mm' : paperWidth;
  const contentWidth = isLetter ? '190mm' : paperWidth === '58mm' ? '48mm' : '72mm';
  const marginLeft = isLetter ? '10mm' : paperWidth === '58mm' ? '4mm' : '4mm';
  const marginTop = isLetter ? '10mm' : '5mm';
  const marginBottom = isLetter ? '10mm' : '10mm';

  const bodyHtml = typeof elementOrHtml === 'string' ? elementOrHtml : elementOrHtml.outerHTML;

  // Collect style tags from current document so Tailwind classes render faithfully in the isolated iframe
  const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((node) => node.outerHTML)
    .join('\n');

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    window.print();
    return;
  }

  const safeTitle = title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
  ${headStyles}
  <style>
    @page {
      size: ${isLetter ? 'letter portrait' : `${pageWidth} auto`};
      margin: 0;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #000000 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      font-family: ${isLetter ? 'Inter, system-ui, sans-serif' : '"Courier New", Courier, monospace'};
    }
    .thermal-sheet {
      width: ${contentWidth};
      max-width: ${contentWidth};
      margin-top: ${marginTop};
      margin-left: ${marginLeft};
      margin-right: ${isLetter ? '10mm' : '4mm'};
      margin-bottom: ${marginBottom};
      box-sizing: border-box;
      overflow: hidden;
    }
    .thermal-sheet img {
      max-width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
  <div class="thermal-sheet">${bodyHtml}</div>
</body>
</html>`);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      try {
        iframe.remove();
      } catch {
        // Ignore cleanup errors
      }
    }, 800);
  };

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    } finally {
      cleanup();
    }
  }, 250);
}
