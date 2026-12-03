import { jsPDF } from 'jspdf';
import type { Invoice, InvoiceStatus } from '@/types';
import { formatCurrency, formatDate } from './formatters';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

type RgbTuple = readonly [number, number, number];

const COLORS = {
  brand: [50, 60, 115] as RgbTuple,
  inkPrimary: [17, 24, 39] as RgbTuple,
  inkSecondary: [75, 85, 99] as RgbTuple,
  inkMuted: [139, 145, 158] as RgbTuple,
  surfaceSubtle: [248, 249, 251] as RgbTuple,
  borderDefault: [229, 231, 235] as RgbTuple,
  borderSubtle: [238, 240, 243] as RgbTuple,
  white: [255, 255, 255] as RgbTuple,
};

const STATUS_BADGE_COLORS: Record<
  InvoiceStatus,
  { bg: RgbTuple; text: RgbTuple; label: string }
> = {
  PAID: { bg: [236, 253, 243], text: [21, 128, 61], label: 'PAID' },
  SENT: { bg: [238, 240, 248], text: [50, 60, 115], label: 'SENT' },
  DRAFT: { bg: [241, 245, 249], text: [71, 85, 105], label: 'DRAFT' },
  OVERDUE: { bg: [254, 242, 242], text: [185, 28, 28], label: 'OVERDUE' },
};

async function loadImageAsPng(src: string): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    const timeoutId = window.setTimeout(() => resolve(null), 4000);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const targetWidth = Math.max(img.naturalWidth || 120, 120);
        const targetHeight = Math.max(img.naturalHeight || 120, 120);
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: targetWidth,
          height: targetHeight,
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(null);
    };

    img.src = src;
  });
}

function drawMonogramBadge(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  label: string
) {
  doc.setFillColor(...COLORS.brand);
  doc.roundedRect(x, y, size, size, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.white);
  const initial = (label.trim().charAt(0) || 'P').toUpperCase();
  doc.text(initial, x + size / 2, y + size / 2 + 1.4, { align: 'center' });
}

function sanitizeFilenamePart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

export async function generateInvoicePdf(invoice: Invoice): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 16;

  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  // 1. Header: Title, Invoice Number, Status pill, and Logo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...COLORS.inkPrimary);
  doc.text('Invoice', margin, y);

  const badge = STATUS_BADGE_COLORS[invoice.status];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  const badgeTextWidth = doc.getTextWidth(badge.label);
  const badgeWidth = badgeTextWidth + 7;
  const badgeX = margin + 28;
  doc.setFillColor(...badge.bg);
  doc.roundedRect(badgeX, y - 5.2, badgeWidth, 6, 3, 3, 'F');
  doc.setTextColor(...badge.text);
  doc.text(badge.label, badgeX + badgeWidth / 2, y - 1.1, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.inkMuted);
  doc.text(`Invoice Number ${invoice.invoiceNumber}`, margin, y + 6.5);

  const logoSize = 14;
  const logoX = pageWidth - margin - logoSize;
  const logoY = y - 6;
  const business = invoice.businessProfile ?? null;

  if (business?.logo) {
    const loadedLogo = await loadImageAsPng(business.logo);
    if (loadedLogo) {
      const aspect = loadedLogo.width / loadedLogo.height;
      const drawW = aspect >= 1 ? logoSize : logoSize * aspect;
      const drawH = aspect >= 1 ? logoSize / aspect : logoSize;
      doc.addImage(
        loadedLogo.dataUrl,
        'PNG',
        logoX + (logoSize - drawW) / 2,
        logoY + (logoSize - drawH) / 2,
        drawW,
        drawH
      );
    } else {
      drawMonogramBadge(
        doc,
        logoX,
        logoY,
        logoSize,
        business.companyName || 'PromptToInvoice'
      );
    }
  } else {
    drawMonogramBadge(
      doc,
      logoX,
      logoY,
      logoSize,
      business?.companyName || 'PromptToInvoice'
    );
  }

  y += 13;
  doc.setDrawColor(...COLORS.borderSubtle);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  // 2. Billing Parties: Billed by & Billed to
  const colGap = 10;
  const colWidth = (contentWidth - colGap) / 2;
  const leftX = margin;
  const rightX = margin + colWidth + colGap;

  const drawPartyBlock = (
    x: number,
    startY: number,
    heading: string,
    name: string,
    lines: string[]
  ): number => {
    let cursorY = startY;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.inkMuted);
    doc.text(heading, x, cursorY);
    cursorY += 4.8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.inkPrimary);
    const wrappedName = doc.splitTextToSize(name, colWidth) as string[];
    doc.text(wrappedName, x, cursorY);
    cursorY += wrappedName.length * 4.6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...COLORS.inkSecondary);
    for (const line of lines) {
      const wrapped = doc.splitTextToSize(line, colWidth) as string[];
      doc.text(wrapped, x, cursorY);
      cursorY += wrapped.length * 4.1;
    }

    return cursorY;
  };

  const billedByLines: string[] = [];
  if (business?.address) billedByLines.push(business.address);
  if (business?.email) billedByLines.push(business.email);
  if (business?.phone) billedByLines.push(business.phone);
  if (business?.website) billedByLines.push(business.website);
  if (business?.taxId) billedByLines.push(`Tax ID: ${business.taxId}`);

  const client = invoice.client;
  const billedToLines: string[] = [];
  if (client?.address) billedToLines.push(client.address);
  if (client?.country) billedToLines.push(client.country);
  if (client?.email) billedToLines.push(client.email);
  if (client?.phone) billedToLines.push(client.phone);

  const leftEndY = drawPartyBlock(
    leftX,
    y,
    'Billed by',
    business?.companyName || 'Your Business',
    billedByLines
  );
  const rightEndY = drawPartyBlock(
    rightX,
    y,
    'Billed to',
    client?.name || 'Client',
    billedToLines
  );

  y = Math.max(leftEndY, rightEndY) + 5;

  // 3. Dates & Payment Terms row
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.inkMuted);
  doc.text('Issued Date', leftX, y);
  doc.text('Due Date', leftX + 55, y);
  if (invoice.paymentTerms) {
    doc.text('Payment Terms', leftX + 110, y);
  }

  y += 4.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.inkPrimary);
  doc.text(formatDate(invoice.issueDate), leftX, y);
  doc.text(formatDate(invoice.dueDate), leftX + 55, y);
  if (invoice.paymentTerms) {
    const wrappedTerms = doc.splitTextToSize(
      invoice.paymentTerms,
      contentWidth - 110
    ) as string[];
    doc.text(wrappedTerms, leftX + 110, y);
    y += Math.max(wrappedTerms.length - 1, 0) * 4.2;
  }

  y += 6;
  doc.setDrawColor(...COLORS.borderSubtle);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  // 4. Title & Description
  if (invoice.title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.inkPrimary);
    const wrappedTitle = doc.splitTextToSize(invoice.title, contentWidth) as string[];
    ensureSpace(wrappedTitle.length * 4.8 + 4);
    doc.text(wrappedTitle, margin, y);
    y += wrappedTitle.length * 4.8 + 1;
  }

  if (invoice.description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.inkSecondary);
    const wrappedDesc = doc.splitTextToSize(
      invoice.description,
      contentWidth
    ) as string[];
    ensureSpace(wrappedDesc.length * 4.2 + 4);
    doc.text(wrappedDesc, margin, y);
    y += wrappedDesc.length * 4.2 + 3;
  } else {
    y += 2;
  }

  // 5. Line Items Table
  const descColW = contentWidth - 78;
  const qtyX = margin + descColW + 18;
  const unitPriceX = margin + descColW + 48;
  const amountX = pageWidth - margin - 3;

  const drawTableHeader = () => {
    doc.setFillColor(...COLORS.surfaceSubtle);
    doc.setDrawColor(...COLORS.borderDefault);
    doc.rect(margin, y, contentWidth, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.inkMuted);
    doc.text('Items', margin + 3, y + 5.4);
    doc.text('Quantity', qtyX, y + 5.4, { align: 'right' });
    doc.text('Unit Price', unitPriceX, y + 5.4, { align: 'right' });
    doc.text('Amount', amountX, y + 5.4, { align: 'right' });
    y += 8;
  };

  ensureSpace(18);
  drawTableHeader();

  const items = invoice.items ?? [];
  for (const item of items) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    const wrappedItemDesc = doc.splitTextToSize(
      item.description,
      descColW - 4
    ) as string[];
    const rowHeight = Math.max(wrappedItemDesc.length * 4.4 + 4.5, 9);

    if (y + rowHeight > bottomLimit) {
      doc.addPage();
      y = 18;
      drawTableHeader();
    }

    doc.setDrawColor(...COLORS.borderSubtle);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.inkPrimary);
    doc.text(wrappedItemDesc, margin + 3, y + 5.5);

    doc.setTextColor(...COLORS.inkSecondary);
    doc.text(String(Number(item.quantity)), qtyX, y + 5.5, { align: 'right' });
    doc.text(
      formatCurrency(item.unitPrice, invoice.currency),
      unitPriceX,
      y + 5.5,
      { align: 'right' }
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.inkPrimary);
    doc.text(formatCurrency(item.amount, invoice.currency), amountX, y + 5.5, {
      align: 'right',
    });

    y += rowHeight;
  }

  y += 7;

  // 6. Totals Section
  ensureSpace(26);
  const summaryLabelX = pageWidth - margin - 62;
  const summaryValueX = pageWidth - margin - 3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...COLORS.inkSecondary);
  doc.text('Subtotal', summaryLabelX, y);
  doc.text(
    formatCurrency(invoice.subtotal, invoice.currency),
    summaryValueX,
    y,
    { align: 'right' }
  );

  y += 5.5;
  const taxLabel =
    invoice.taxRate !== null
      ? `Tax (${Number(invoice.taxRate)}%)`
      : 'Tax';
  doc.text(taxLabel, summaryLabelX, y);
  doc.text(formatCurrency(invoice.tax, invoice.currency), summaryValueX, y, {
    align: 'right',
  });

  y += 4;
  doc.setDrawColor(...COLORS.borderDefault);
  doc.line(summaryLabelX, y, summaryValueX, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.inkPrimary);
  doc.text('Grand Total', summaryLabelX, y);
  doc.text(formatCurrency(invoice.total, invoice.currency), summaryValueX, y, {
    align: 'right',
  });

  y += 10;

  // 7. Payment Details & Notes Boxes
  const drawCalloutBox = (heading: string, body: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const wrapped = doc.splitTextToSize(body, contentWidth - 8) as string[];
    const boxHeight = 9 + wrapped.length * 4.2 + 3;

    ensureSpace(boxHeight + 4);

    doc.setFillColor(...COLORS.surfaceSubtle);
    doc.setDrawColor(...COLORS.borderSubtle);
    doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.inkPrimary);
    doc.text(heading, margin + 4, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(...COLORS.inkSecondary);
    doc.text(wrapped, margin + 4, y + 10.5);

    y += boxHeight + 4;
  };

  if (business?.paymentDetails) {
    drawCalloutBox('Payment Details', business.paymentDetails);
  }

  if (invoice.notes) {
    drawCalloutBox('Notes', invoice.notes);
  }

  const filename = `invoice-${sanitizeFilenamePart(invoice.invoiceNumber)}.pdf`;
  doc.save(filename);
}
