import jsPDF from 'jspdf';

export interface DocumentPdfData {
  title: string;
  docNumber: string;
  docDate: string;
  format: 'ticket' | 'carta';
  ticketWidthMm?: number; // 80 or 58
  business: {
    name: string;
    legalName?: string;
    rif: string;
    address?: string;
    phone?: string;
    footerMessage?: string;
  };
  customer: {
    name: string;
    doc: string;
    phone?: string;
    address?: string;
    condition?: string;
  };
  rate: number;
  items: Array<{
    code?: string;
    name: string;
    quantity: number;
    unit?: string;
    priceUSD: number;
    subtotalUSD: number;
  }>;
  subtotalUSD: number;
  taxUSD?: number;
  discountUSD?: number;
  totalUSD: number;
  totalBS: number;
  payments?: Array<{
    method: string;
    amountUSD: number;
    amountBS: number;
  }>;
  cashierName?: string;
  validUntil?: string;
}

/**
 * Generates a clean, crisp, professional vector PDF using jsPDF.
 * Zero reliance on html2canvas or DOM snapshots, guaranteeing 100% reliability
 * across all mobile browsers and Tailwind CSS versions.
 */
export function buildDocumentPdf(data: DocumentPdfData): { pdf: jsPDF; blob: Blob; filename: string } {
  const isTicket = data.format === 'ticket';
  const widthMm = isTicket ? (data.ticketWidthMm || 80) : 215.9; // 8.5 in = 215.9 mm (Carta)
  
  // Safe filename
  const cleanTitle = data.title.replace(/[^a-zA-Z0-9]/g, '_');
  const cleanNum = (data.docNumber || 'DOC').replace(/[^a-zA-Z0-9-_]/g, '-');
  const filename = `${cleanTitle}_${cleanNum}.pdf`;

  if (isTicket) {
    return buildTicketPdf(data, widthMm, filename);
  } else {
    return buildCartaPdf(data, filename);
  }
}

/**
 * Builds continuous thermal receipt PDF (80mm or 58mm)
 */
function buildTicketPdf(data: DocumentPdfData, widthMm: number, filename: string): { pdf: jsPDF; blob: Blob; filename: string } {
  // Estimate height dynamically based on items & payments to avoid huge empty page
  const headerHeight = 35;
  const metaHeight = 25;
  const itemsHeight = Math.max(data.items.length * 9, 10);
  const totalsHeight = 30;
  const paymentsHeight = (data.payments?.length || 0) * 6 + 8;
  const footerHeight = data.business.footerMessage ? 15 : 8;
  const totalHeightMm = Math.max(headerHeight + metaHeight + itemsHeight + totalsHeight + paymentsHeight + footerHeight, 60);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, totalHeightMm],
  });

  const margin = 4;
  const printableWidth = widthMm - margin * 2;
  const centerX = widthMm / 2;
  let y = 6;

  // Header
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(data.business.name.toUpperCase(), centerX, y, { align: 'center', maxWidth: printableWidth });
  y += 4.5;

  if (data.business.legalName) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(data.business.legalName, centerX, y, { align: 'center', maxWidth: printableWidth });
    y += 3.5;
  }

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(`RIF: ${data.business.rif}`, centerX, y, { align: 'center' });
  y += 3.5;

  if (data.business.address || data.business.phone) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const contactLine = [data.business.address, data.business.phone ? `Tel: ${data.business.phone}` : ''].filter(Boolean).join(' • ');
    doc.text(contactLine, centerX, y, { align: 'center', maxWidth: printableWidth });
    y += 4;
  }

  // Separator
  drawDashedLine(doc, margin, y, widthMm - margin, y);
  y += 3.5;

  // Metadata
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.title.toUpperCase(), margin, y);
  doc.text(data.docNumber, widthMm - margin, y, { align: 'right' });
  y += 3.5;

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Fecha: ${data.docDate}`, margin, y);
  y += 3;

  doc.setFont('Helvetica', 'bold');
  doc.text(`Cliente: ${data.customer.name}`, margin, y, { maxWidth: printableWidth });
  y += 3;
  doc.setFont('Helvetica', 'normal');
  doc.text(`Doc / RIF: ${data.customer.doc}`, margin, y);
  y += 3.5;

  // Exchange rate badge
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y - 2.5, printableWidth, 4.5, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(30, 41, 59);
  doc.text(`TASA OFICIAL: Bs. ${data.rate.toFixed(2)} / $`, centerX, y + 0.8, { align: 'center' });
  y += 4.5;

  // Separator
  drawDashedLine(doc, margin, y, widthMm - margin, y);
  y += 3.5;

  // Items Header
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('CANT', margin, y);
  doc.text('DESCRIPCIÓN', margin + 9, y);
  doc.text('P.U.($)', widthMm - margin - 15, y, { align: 'right' });
  doc.text('TOTAL($)', widthMm - margin, y, { align: 'right' });
  y += 2.5;
  drawDashedLine(doc, margin, y, widthMm - margin, y);
  y += 3;

  // Items List
  data.items.forEach((item) => {
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${item.quantity}x`, margin, y);

    const itemName = item.name.length > 25 ? `${item.name.slice(0, 24)}...` : item.name;
    doc.text(itemName, margin + 9, y);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`$${item.priceUSD.toFixed(2)}`, widthMm - margin - 15, y, { align: 'right' });

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`$${item.subtotalUSD.toFixed(2)}`, widthMm - margin, y, { align: 'right' });
    y += 3;

    // Bolívares subtitle
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(146, 64, 14); // amber-800
    const bsSubtotal = (item.subtotalUSD * data.rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    doc.text(`(Bs. ${bsSubtotal})`, widthMm - margin, y, { align: 'right' });
    y += 3.5;
  });

  // Totals separator
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.line(margin, y, widthMm - margin, y);
  y += 3.5;

  // Subtotal / Discounts
  if (data.subtotalUSD > 0 && data.subtotalUSD !== data.totalUSD) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Subtotal:', margin, y);
    doc.text(`$${data.subtotalUSD.toFixed(2)}`, widthMm - margin, y, { align: 'right' });
    y += 3;
  }

  if (data.discountUSD && data.discountUSD > 0) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(4, 120, 87);
    doc.text('Descuento:', margin, y);
    doc.text(`-$${data.discountUSD.toFixed(2)}`, widthMm - margin, y, { align: 'right' });
    y += 3;
  }

  if (data.taxUSD && data.taxUSD > 0) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Impuesto (IVA):', margin, y);
    doc.text(`+$${data.taxUSD.toFixed(2)}`, widthMm - margin, y, { align: 'right' });
    y += 3;
  }

  // TOTAL USD
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL USD:', margin, y);
  doc.text(`$${data.totalUSD.toFixed(2)}`, widthMm - margin, y, { align: 'right' });
  y += 4;

  // TOTAL BOLÍVARES
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14); // amber-800
  const totalBsStr = `Bs. ${data.totalBS.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  doc.text('TOTAL BS:', margin, y);
  doc.text(totalBsStr, widthMm - margin, y, { align: 'right' });
  y += 4;

  // Payments breakdown if any
  if (data.payments && data.payments.length > 0) {
    drawDashedLine(doc, margin, y, widthMm - margin, y);
    y += 3;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text('FORMAS DE PAGO:', margin, y);
    y += 2.5;

    data.payments.forEach((p) => {
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`${p.method}:`, margin + 2, y);
      doc.text(`$${p.amountUSD.toFixed(2)} (Bs. ${p.amountBS.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`, widthMm - margin, y, { align: 'right' });
      y += 2.5;
    });
    y += 1;
  }

  // Footer message
  if (data.business.footerMessage) {
    drawDashedLine(doc, margin, y, widthMm - margin, y);
    y += 3.5;
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(data.business.footerMessage, centerX, y, { align: 'center', maxWidth: printableWidth });
  }

  const blob = doc.output('blob');
  return { pdf: doc, blob, filename };
}

/**
 * Builds standard Letter (Carta) formal commercial invoice PDF
 */
function buildCartaPdf(data: DocumentPdfData, filename: string): { pdf: jsPDF; blob: Blob; filename: string } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter', // 215.9 x 279.4 mm
  });

  const pageWidth = 215.9;
  const pageHeight = 279.4;
  const margin = 14;
  const printableWidth = pageWidth - margin * 2; // 187.9 mm
  let y = 14;

  // Header Left: Business identity
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 90, 160); // brand blue #1e5aa0
  doc.text(data.business.name.toUpperCase(), margin, y + 4);

  if (data.business.legalName) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(data.business.legalName, margin, y + 9);
  }

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`RIF: ${data.business.rif}`, margin, y + 14);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const addrText = [data.business.address, data.business.phone ? `Tel: ${data.business.phone}` : ''].filter(Boolean).join(' • ');
  doc.text(addrText, margin, y + 19, { maxWidth: 110 });

  // Header Right: Document Box
  const boxWidth = 65;
  const boxHeight = 24;
  const boxX = pageWidth - margin - boxWidth;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(boxX, y, boxWidth, boxHeight, 2.5, 2.5, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 90, 160);
  doc.text(data.title.toUpperCase(), boxX + boxWidth / 2, y + 5, { align: 'center' });

  doc.setFont('Courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(data.docNumber, boxX + boxWidth / 2, y + 11, { align: 'center' });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Fecha: ${data.docDate}`, boxX + boxWidth / 2, y + 16, { align: 'center' });

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(180, 83, 9); // amber-700
  doc.text(`Tasa: Bs. ${data.rate.toFixed(2)} / $`, boxX + boxWidth / 2, y + 20.5, { align: 'center' });

  y += 28;

  // Customer Information Box
  const custBoxHeight = 19;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, printableWidth, custBoxHeight, 2, 2, 'FD');

  // Customer Left column
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('DATOS DEL CLIENTE / RECEPTOR:', margin + 3, y + 4.5);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.customer.name, margin + 3, y + 9.5);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const custDetails = [
    `Doc / RIF: ${data.customer.doc}`,
    data.customer.phone ? `Tel: ${data.customer.phone}` : '',
    data.customer.address ? `Dir: ${data.customer.address}` : '',
  ].filter(Boolean).join(' • ');
  doc.text(custDetails, margin + 3, y + 14.5, { maxWidth: 125 });

  // Customer Right column (Condition)
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('CONDICIÓN COMERCIAL:', pageWidth - margin - 40, y + 4.5);

  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(pageWidth - margin - 40, y + 7.5, 37, 7, 1.5, 1.5, 'FD');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 90, 160);
  doc.text(data.customer.condition || 'Contado', pageWidth - margin - 21.5, y + 12, { align: 'center' });

  y += custBoxHeight + 5;

  // Items Table Header
  const colWidths = {
    code: 24,
    name: 82.9,
    qty: 21,
    price: 27,
    total: 33,
  };
  const tableX = margin;

  doc.setFillColor(30, 90, 160); // brand header blue
  doc.rect(tableX, y, printableWidth, 7.5, 'F');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('CÓDIGO', tableX + 3, y + 5);
  doc.text('DESCRIPCIÓN', tableX + colWidths.code + 3, y + 5);
  doc.text('CANT.', tableX + colWidths.code + colWidths.name + colWidths.qty / 2, y + 5, { align: 'center' });
  doc.text('P.U. ($)', tableX + colWidths.code + colWidths.name + colWidths.qty + colWidths.price - 3, y + 5, { align: 'right' });
  doc.text('TOTAL ($)', tableX + printableWidth - 3, y + 5, { align: 'right' });

  y += 7.5;

  // Table Body Rows
  data.items.forEach((item, index) => {
    // Check if new page is needed
    if (y > pageHeight - 55) {
      doc.addPage('letter', 'portrait');
      y = 15;
    }

    const isEven = index % 2 === 0;
    if (isEven) {
      doc.setFillColor(250, 250, 250);
      doc.rect(tableX, y, printableWidth, 7, 'F');
    }

    doc.setDrawColor(241, 245, 249);
    doc.line(tableX, y + 7, tableX + printableWidth, y + 7);

    // Code
    doc.setFont('Courier', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(item.code || '-', tableX + 3, y + 4.8);

    // Name
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const safeItemName = item.name.length > 45 ? `${item.name.slice(0, 44)}...` : item.name;
    doc.text(safeItemName, tableX + colWidths.code + 3, y + 4.8);

    // Qty
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${item.quantity} ${item.unit || ''}`.trim(), tableX + colWidths.code + colWidths.name + colWidths.qty / 2, y + 4.8, { align: 'center' });

    // Unit Price
    doc.text(`$${item.priceUSD.toFixed(2)}`, tableX + colWidths.code + colWidths.name + colWidths.qty + colWidths.price - 3, y + 4.8, { align: 'right' });

    // Subtotal
    doc.setFont('Helvetica', 'bold');
    doc.text(`$${item.subtotalUSD.toFixed(2)}`, tableX + printableWidth - 3, y + 4.8, { align: 'right' });

    y += 7;
  });

  y += 4;

  // Bottom Summary Section
  const summaryBoxWidth = 75;
  const summaryBoxX = pageWidth - margin - summaryBoxWidth;
  const summaryY = y;

  // Payments / Notes on left
  if (data.payments && data.payments.length > 0) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, summaryY, printableWidth - summaryBoxWidth - 8, 26, 2, 2, 'FD');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('DETALLE DE PAGO / CANCELACIÓN:', margin + 3, summaryY + 5);

    let py = summaryY + 9;
    data.payments.forEach((p) => {
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`• ${p.method}:`, margin + 4, py);
      doc.setFont('Helvetica', 'bold');
      doc.text(`$${p.amountUSD.toFixed(2)} (Bs. ${p.amountBS.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`, margin + 35, py);
      py += 4.5;
    });
  }

  // Right Totals Box
  const totalsBoxHeight = 32;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(summaryBoxX, summaryY, summaryBoxWidth, totalsBoxHeight, 2, 2, 'FD');

  let ty = summaryY + 5;
  if (data.subtotalUSD > 0 && data.subtotalUSD !== data.totalUSD) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Subtotal:', summaryBoxX + 4, ty);
    doc.text(`$${data.subtotalUSD.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 4, ty, { align: 'right' });
    ty += 4.5;
  }

  if (data.discountUSD && data.discountUSD > 0) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(4, 120, 87);
    doc.text('Descuento:', summaryBoxX + 4, ty);
    doc.text(`-$${data.discountUSD.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 4, ty, { align: 'right' });
    ty += 4.5;
  }

  if (data.taxUSD && data.taxUSD > 0) {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Impuesto (IVA):', summaryBoxX + 4, ty);
    doc.text(`+$${data.taxUSD.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 4, ty, { align: 'right' });
    ty += 4.5;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(summaryBoxX + 3, ty, summaryBoxX + summaryBoxWidth - 3, ty);
  ty += 4.5;

  // TOTAL USD
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL USD:', summaryBoxX + 4, ty);
  doc.setTextColor(4, 120, 87); // emerald-700
  doc.text(`$${data.totalUSD.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 4, ty, { align: 'right' });
  ty += 5.5;

  // TOTAL BOLÍVARES
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9); // amber-700
  doc.text('TOTAL BS:', summaryBoxX + 4, ty);
  const totalBsFormatted = `Bs. ${data.totalBS.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  doc.text(totalBsFormatted, summaryBoxX + summaryBoxWidth - 4, ty, { align: 'right' });

  y = summaryY + totalsBoxHeight + 10;

  // Signatures row
  const sigWidth = 55;
  const sigY = Math.min(y + 12, pageHeight - 25);

  doc.setDrawColor(148, 163, 184);
  doc.line(margin + 15, sigY, margin + 15 + sigWidth, sigY);
  doc.line(pageWidth - margin - 15 - sigWidth, sigY, pageWidth - margin - 15, sigY);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text('EMITIDO CONFORME', margin + 15 + sigWidth / 2, sigY + 4, { align: 'center' });
  doc.text('RECIBIDO CONFORME', pageWidth - margin - 15 - sigWidth / 2, sigY + 4, { align: 'center' });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(data.business.name, margin + 15 + sigWidth / 2, sigY + 8, { align: 'center' });
  doc.text(data.customer.name, pageWidth - margin - 15 - sigWidth / 2, sigY + 8, { align: 'center' });

  // Footer message
  if (data.business.footerMessage) {
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(data.business.footerMessage, pageWidth / 2, pageHeight - 10, { align: 'center' });
  }

  const blob = doc.output('blob');
  return { pdf: doc, blob, filename };
}

function drawDashedLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number) {
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(x1, y1, x2, y2);
  doc.setLineDashPattern([], 0); // reset
}

/**
 * Downloads a PDF Blob directly to device storage.
 */
export function downloadPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Shares a PDF file using the Web Share API (native WhatsApp, Gmail, Drive file attachment),
 * or automatically falls back to downloading the file.
 */
export async function sharePdfFile(
  blob: Blob,
  filename: string,
  title: string,
  fallbackText?: string
): Promise<{ shared: boolean; method: 'native' | 'download' }> {
  try {
    const file = new File([blob], filename, { type: 'application/pdf' });

    if (
      typeof navigator !== 'undefined' &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title,
        text: fallbackText || `Comprobante digital: ${filename}`,
      });
      return { shared: true, method: 'native' };
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { shared: false, method: 'native' };
    }
  }

  // Fallback: download directly to device
  downloadPdfBlob(blob, filename);
  return { shared: true, method: 'download' };
}
