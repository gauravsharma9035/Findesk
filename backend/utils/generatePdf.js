import PDFDocument from 'pdfkit';
import moment from 'moment';

const normalizeCurrency = (currency) => {
  if (!currency) return '';
  return String(currency).replace(/₹/g, 'Rs.').trim();
};

const formatAmount = (val) =>
  Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const withCurrency = (currency, val) => {
  const cur = normalizeCurrency(currency);
  return cur ? `${cur} ${val}` : String(val);
};

const resolveImageBuffer = async (src) => {
  if (!src || typeof src !== 'string') return null;
  const trimmed = src.trim();
  try {
    if (trimmed.startsWith('data:image/')) {
      const base64Part = trimmed.split(',')[1];
      if (!base64Part) return null;
      return Buffer.from(base64Part, 'base64');
    }
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
      const res = await fetch(trimmed);
      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      return Buffer.from(arrayBuf);
    }
  } catch {
    return null;
  }
  return null;
};

export const generateInvoicePdf = async ({
  name,
  address,
  phone,
  email,
  dueDate,
  date,
  id,
  notes,
  subTotal,
  type,
  vat,
  total,
  currency = '',
  items = [],
  status,
  totalAmountReceived,
  balanceDue,
  balanceDueRaw,
  company = {},
  upiQrCode = '',
  upiId = '',
}) => {
  const logoBuffer = await resolveImageBuffer(company?.logo);
  const qrBuffer =
    upiQrCode && Number(balanceDueRaw) > 0
      ? await resolveImageBuffer(upiQrCode)
      : null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const pageWidth = doc.page.width;
    const left = 45;
    const right = pageWidth - 45;
    const contentWidth = right - left;

    const isPaid = Number(balanceDueRaw) <= 0;
    const displayTitle = isPaid ? 'Receipt' : type || 'Invoice';
    const displayStatus = isPaid ? 'Paid' : status || 'Unpaid';
    const companyName = company?.businessName || company?.name || '';

    // Top accent bar
    doc.rect(left, 35, contentWidth * 0.6, 5).fill('#2563EB');
    doc.rect(left + contentWidth * 0.6, 35, contentWidth * 0.4, 5).fill('#10B981');

    let y = 55;

    // Header: Logo (left) and Title/Number (right)
    if (logoBuffer) {
      try {
        doc.image(logoBuffer, left, y, { fit: [130, 50] });
      } catch {
        // Ignore unsupported image formats safely
      }
    }

    doc
      .fillColor('#64748B')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(displayTitle.toUpperCase(), left, y, { width: contentWidth, align: 'right' });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(10)
      .text(`NO: ${id || ''}`, left, y + 26, { width: contentWidth, align: 'right' });

    y += 65;
    doc.moveTo(left, y).lineTo(right, y).strokeColor('#E2E8F0').lineWidth(1).stroke();
    y += 18;

    // Details row: Left (From + Bill To), Right (Status, Date, Due Date, Amount)
    const leftColWidth = contentWidth * 0.55;
    const rightColX = left + contentWidth * 0.6;
    const rightColWidth = contentWidth * 0.4;

    let leftY = y;
    const hasCompanyInfo = Boolean(
      companyName || company?.email || company?.phoneNumber || company?.contactAddress
    );

    if (hasCompanyInfo) {
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('FROM', left, leftY);
      leftY += 12;
      if (companyName) {
        doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11).text(companyName, left, leftY, { width: leftColWidth });
        leftY = doc.y + 2;
      }
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5);
      if (company?.email) {
        doc.text(company.email, left, leftY, { width: leftColWidth });
        leftY = doc.y + 1;
      }
      if (company?.phoneNumber) {
        doc.text(company.phoneNumber, left, leftY, { width: leftColWidth });
        leftY = doc.y + 1;
      }
      if (company?.contactAddress) {
        doc.text(company.contactAddress, left, leftY, { width: leftColWidth });
        leftY = doc.y + 1;
      }
      leftY += 12;
    }

    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('BILL TO', left, leftY);
    leftY += 12;
    if (name) {
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11).text(name, left, leftY, { width: leftColWidth });
      leftY = doc.y + 2;
    }
    doc.fillColor('#475569').font('Helvetica').fontSize(9.5);
    if (email) {
      doc.text(email, left, leftY, { width: leftColWidth });
      leftY = doc.y + 1;
    }
    if (phone) {
      doc.text(phone, left, leftY, { width: leftColWidth });
      leftY = doc.y + 1;
    }
    if (address) {
      doc.text(address, left, leftY, { width: leftColWidth });
      leftY = doc.y + 1;
    }

    let rightY = y;
    const statusPalette =
      displayStatus === 'Paid'
        ? { bg: '#ECFDF5', fg: '#065F46' }
        : displayStatus === 'Partial'
        ? { bg: '#EFF6FF', fg: '#1D4ED8' }
        : { bg: '#FEF2F2', fg: '#B91C1C' };

    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('STATUS', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 13;
    const pillW = 64;
    const pillX = right - pillW;
    doc.roundedRect(pillX, rightY, pillW, 18, 9).fill(statusPalette.bg);
    doc
      .fillColor(statusPalette.fg)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(displayStatus, pillX, rightY + 4, { width: pillW, align: 'center' });
    rightY += 26;

    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('DATE', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 11;
    doc.fillColor('#0F172A').font('Helvetica').fontSize(10).text(date ? moment(date).format('ll') : '', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 18;

    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('DUE DATE', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 11;
    doc.fillColor('#0F172A').font('Helvetica').fontSize(10).text(dueDate ? moment(dueDate).format('ll') : '', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 18;

    doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8).text('AMOUNT', rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 11;
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(13).text(withCurrency(currency, total), rightColX, rightY, { width: rightColWidth, align: 'right' });
    rightY += 20;

    y = Math.max(leftY, rightY) + 18;

    // Items table header
    const colItem = left;
    const colQty = left + 230;
    const colPrice = left + 285;
    const colDisc = left + 365;
    const colAmount = left + 425;
    const amtW = right - colAmount;

    const drawTableHeader = (topY) => {
      doc.rect(left, topY, contentWidth, 24).fill('#F8FAFC');
      doc.moveTo(left, topY + 24).lineTo(right, topY + 24).strokeColor('#E2E8F0').lineWidth(1).stroke();
      doc.fillColor('#334155').font('Helvetica-Bold').fontSize(9);
      doc.text('Item', colItem + 6, topY + 7, { width: 220 });
      doc.text('Qty', colQty, topY + 7, { width: 50, align: 'right' });
      doc.text('Price', colPrice, topY + 7, { width: 75, align: 'right' });
      doc.text('Disc (%)', colDisc, topY + 7, { width: 55, align: 'right' });
      doc.text('Amount', colAmount, topY + 7, { width: amtW - 6, align: 'right' });
      return topY + 24;
    };

    y = drawTableHeader(y);

    for (const item of items) {
      if (y > doc.page.height - 140) {
        doc.addPage();
        y = drawTableHeader(45);
      }
      const qty = Number(item.quantity || 0);
      const price = Number(item.unitPrice || 0);
      const disc = Number(item.discount || 0);
      const lineTotal = qty * price - (qty * price * disc) / 100;

      doc.fillColor('#0F172A').font('Helvetica').fontSize(9.5);
      const itemName = item.itemName || '';
      const nameHeight = doc.heightOfString(itemName, { width: 215 });
      const rowH = Math.max(22, nameHeight + 10);

      doc.text(itemName, colItem + 6, y + 6, { width: 215 });
      doc.text(String(qty), colQty, y + 6, { width: 50, align: 'right' });
      doc.text(formatAmount(price), colPrice, y + 6, { width: 75, align: 'right' });
      doc.text(String(disc), colDisc, y + 6, { width: 55, align: 'right' });
      doc.text(formatAmount(lineTotal), colAmount, y + 6, { width: amtW - 6, align: 'right' });

      y += rowH;
      doc.moveTo(left, y).lineTo(right, y).strokeColor('#F1F5F9').lineWidth(1).stroke();
    }

    y += 18;
    if (y > doc.page.height - 180) {
      doc.addPage();
      y = 45;
    }

    // Summary box (right aligned)
    const sumX = left + contentWidth * 0.52;
    const sumW = contentWidth * 0.48;
    const sumRows = [
      ['Sub Total', withCurrency(currency, subTotal)],
      ['VAT', withCurrency(currency, vat)],
      ['Total', withCurrency(currency, total)],
      ['Paid', withCurrency(currency, totalAmountReceived)],
    ];

    for (const [label, val] of sumRows) {
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5).text(label, sumX + 8, y + 5, { width: sumW * 0.5 });
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9.5).text(val, sumX, y + 5, { width: sumW - 8, align: 'right' });
      y += 22;
      doc.moveTo(sumX, y).lineTo(right, y).strokeColor('#F1F5F9').lineWidth(1).stroke();
    }

    // Balance Due row
    doc.rect(sumX, y, sumW, 26).fill('#EFF6FF');
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5).text('Balance Due', sumX + 8, y + 7, { width: sumW * 0.5 });
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10.5).text(withCurrency(currency, balanceDue), sumX, y + 7, { width: sumW - 8, align: 'right' });
    y += 42;

    // Notes + UPI QR Footer Row
    if (notes || qrBuffer) {
      if (y > doc.page.height - 170) {
        doc.addPage();
        y = 45;
      }
      doc.moveTo(left, y).lineTo(right, y).strokeColor('#E2E8F0').lineWidth(1).stroke();
      y += 14;

      const notesWidth = qrBuffer ? contentWidth - 195 : contentWidth;
      if (notes) {
        doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8.5).text('NOTE / PAYMENT INFO', left, y);
        doc.fillColor('#334155').font('Helvetica').fontSize(9.5).text(notes, left, y + 14, { width: notesWidth });
      }

      if (qrBuffer) {
        const cardW = 175;
        const cardX = right - cardW;
        const cardH = 152;
        doc.roundedRect(cardX, y, cardW, cardH, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text('SCAN TO PAY VIA UPI', cardX, y + 10, { width: cardW, align: 'center' });
        try {
          doc.image(qrBuffer, cardX + (cardW - 90) / 2, y + 24, { width: 90, height: 90 });
        } catch {
          // Ignore invalid QR buffer
        }
        if (upiId) {
          doc
            .fillColor('#475569')
            .font('Helvetica')
            .fontSize(8)
            .text(upiId, cardX + 6, y + 118, { width: cardW - 12, align: 'center' });
        }
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(9)
          .text(`Amount: ${withCurrency(currency || 'INR', balanceDue)}`, cardX + 6, y + 132, {
            width: cardW - 12,
            align: 'center',
          });
      }
    }

    // Document footer
    const footerY = doc.page.height - 40;
    doc
      .fillColor('#94A3B8')
      .font('Helvetica')
      .fontSize(8)
      .text(
        'Thank you for your business! This is a computer-generated document and requires no physical signature.',
        left,
        footerY,
        { width: contentWidth, align: 'center' }
      );

    doc.end();
  });
};

export default generateInvoicePdf;
