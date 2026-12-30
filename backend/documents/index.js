import moment from 'moment';
import { escapeHtml, sanitizeUrl } from '../utils/escapeHtml.js';

export default function ({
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
}) {
  const safeLogo = sanitizeUrl(company?.logo);
  const companyName = escapeHtml(company?.businessName || company?.name || '');
  const hasCompanyInfo = Boolean(
    company?.businessName || company?.name || company?.email || company?.phoneNumber || company?.contactAddress
  );
  const isPaid = Number(balanceDueRaw) <= 0;
  const displayTitle = isPaid ? 'Receipt' : escapeHtml(type || 'Invoice');
  const displayStatus = isPaid ? 'Paid' : escapeHtml(status || 'Unpaid');

  const statusColors =
    displayStatus === 'Paid'
      ? { bg: '#e8f5e9', fg: '#1b5e20' }
      : displayStatus === 'Partial'
      ? { bg: '#e3f2fd', fg: '#1565c0' }
      : { bg: '#ffebee', fg: '#c62828' };

  const formatAmount = (val) =>
    Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

  const withCurrency = (val) =>
    currency ? `${escapeHtml(currency)} ${escapeHtml(val)}` : escapeHtml(val);

  return `
<!DOCTYPE html>
<html>
<head>
<style>
@page {
  size: A4;
  margin: 16mm;
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  padding: 0;
  font-family: Arial, Helvetica, sans-serif;
  color: #222222;
}
.invoice-container {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  font-family: Arial, Helvetica, sans-serif;
  color: #222222;
}
.accent-bar {
  height: 6px;
  width: 100%;
  background: linear-gradient(90deg, #1976d2 0%, #00a86b 100%);
  border-radius: 3px;
  margin-bottom: 18px;
}
.top-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e0e0e0;
}
.logo {
  max-height: 60px;
  max-width: 160px;
  object-fit: contain;
  display: block;
}
.header-right {
  text-align: right;
}
.doc-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: #666666;
}
.doc-no {
  margin: 6px 0 0 0;
  font-size: 12px;
  color: #666666;
  letter-spacing: 0.5px;
}
.details-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-top: 20px;
}
.details-left {
  width: 55%;
}
.details-right {
  width: 40%;
  text-align: right;
}
.section-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #888888;
  margin: 0 0 4px 0;
}
.party-name {
  font-size: 13px;
  font-weight: 700;
  margin: 0 0 3px 0;
}
.party-line {
  font-size: 12px;
  color: #444444;
  margin: 0 0 2px 0;
  line-height: 1.4;
}
.bill-to {
  margin-top: 16px;
}
.meta-block {
  margin-bottom: 10px;
}
.meta-value {
  font-size: 13px;
  font-weight: 600;
  margin: 0;
}
.status-pill {
  display: inline-block;
  padding: 4px 14px;
  border-radius: 999px;
  font-weight: 600;
  font-size: 12px;
}
.amount-value {
  font-size: 16px;
  font-weight: 700;
  margin: 0;
  font-variant-numeric: tabular-nums;
}
table.items-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 24px;
  font-size: 12px;
}
table.items-table th {
  background-color: #f5f5f5;
  color: #444444;
  font-weight: 700;
  padding: 10px 8px;
  border-bottom: 1px solid #dddddd;
  text-align: right;
}
table.items-table th:first-child {
  text-align: left;
}
table.items-table td {
  padding: 9px 8px;
  border-bottom: 1px solid #eeeeee;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
table.items-table td:first-child {
  text-align: left;
}
.summary-wrapper {
  position: relative;
  margin-top: 20px;
}
.paid-stamp {
  position: absolute;
  top: 14px;
  left: 40px;
  transform: rotate(-12deg);
  border: 3px solid rgba(27, 94, 32, 0.25);
  color: rgba(27, 94, 32, 0.25);
  font-weight: 800;
  font-size: 24px;
  letter-spacing: 4px;
  padding: 4px 16px;
  border-radius: 6px;
}
.summary-box {
  width: 48%;
  margin-left: auto;
}
table.summary-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
table.summary-table td {
  padding: 7px 8px;
  border-bottom: 1px solid #eeeeee;
}
table.summary-table td:last-child {
  text-align: right;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
table.summary-table tr.balance-row td {
  background-color: #f0f7ff;
  font-weight: 700;
  font-size: 13px;
  color: #111827;
  border-top: 1px solid #cce0ff;
  border-bottom: 1px solid #cce0ff;
}
.notes-section {
  width: 100%;
  margin-top: 28px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
}
.notes-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #666666;
  margin: 0 0 6px 0;
}
.notes-body {
  font-size: 12px;
  color: #333333;
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.5;
}
.footer-grid {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-top: 28px;
  padding-top: 14px;
  border-top: 1px solid #e0e0e0;
}
.footer-notes {
  flex: 1;
}
.upi-card {
  width: 210px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 12px;
  text-align: center;
  background-color: #F8FAFC;
}
.upi-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: #0F172A;
  margin: 0 0 8px 0;
}
.upi-id {
  font-size: 11px;
  color: #475569;
  margin: 6px 0 2px 0;
  word-break: break-all;
}
.upi-amount {
  font-size: 12px;
  font-weight: 700;
  color: #0F172A;
  margin: 0;
}
.doc-footer {
  margin-top: 28px;
  padding-top: 12px;
  border-top: 1px solid #eeeeee;
  text-align: center;
  font-size: 11px;
  color: #888888;
}
</style>
</head>
<body>
<div class="invoice-container">
  <div class="accent-bar"></div>
  <div class="top-header">
    <div>
      ${safeLogo ? `<img src="${escapeHtml(safeLogo)}" class="logo" alt="${companyName || 'Logo'}" />` : ''}
    </div>
    <div class="header-right">
      <h1 class="doc-title">${displayTitle}</h1>
      <p class="doc-no">NO: ${escapeHtml(id)}</p>
    </div>
  </div>

  <div class="details-row">
    <div class="details-left">
      ${
        hasCompanyInfo
          ? `<div>
              <p class="section-label">From</p>
              ${companyName ? `<p class="party-name">${companyName}</p>` : ''}
              ${company?.email ? `<p class="party-line">${escapeHtml(company.email)}</p>` : ''}
              ${company?.phoneNumber ? `<p class="party-line">${escapeHtml(company.phoneNumber)}</p>` : ''}
              ${company?.contactAddress ? `<p class="party-line">${escapeHtml(company.contactAddress)}</p>` : ''}
            </div>`
          : ''
      }

      <div class="${hasCompanyInfo ? 'bill-to' : ''}">
        <p class="section-label">Bill To</p>
        ${name ? `<p class="party-name">${escapeHtml(name)}</p>` : ''}
        ${email ? `<p class="party-line">${escapeHtml(email)}</p>` : ''}
        ${phone ? `<p class="party-line">${escapeHtml(phone)}</p>` : ''}
        ${address ? `<p class="party-line">${escapeHtml(address)}</p>` : ''}
      </div>
    </div>

    <div class="details-right">
      <div class="meta-block">
        <p class="section-label">Status</p>
        <span class="status-pill" style="background-color: ${statusColors.bg}; color: ${statusColors.fg};">${displayStatus}</span>
      </div>
      <div class="meta-block">
        <p class="section-label">Date</p>
        <p class="meta-value">${date ? escapeHtml(moment(date).format('ll')) : ''}</p>
      </div>
      <div class="meta-block">
        <p class="section-label">Due Date</p>
        <p class="meta-value">${dueDate ? escapeHtml(moment(dueDate).format('ll')) : ''}</p>
      </div>
      <div class="meta-block">
        <p class="section-label">Amount</p>
        <p class="amount-value">${withCurrency(total)}</p>
      </div>
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th>Item</th>
        <th>Qty</th>
        <th>Price</th>
        <th>Discount (%)</th>
        <th>Amount</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map((item) => {
          const qty = Number(item.quantity || 0);
          const price = Number(item.unitPrice || 0);
          const disc = Number(item.discount || 0);
          const lineTotal = qty * price - (qty * price * disc) / 100;
          return `<tr>
            <td>${escapeHtml(item.itemName)}</td>
            <td>${escapeHtml(item.quantity)}</td>
            <td>${escapeHtml(formatAmount(price))}</td>
            <td>${escapeHtml(disc)}</td>
            <td>${escapeHtml(formatAmount(lineTotal))}</td>
          </tr>`;
        })
        .join('')}
    </tbody>
  </table>

  <div class="summary-wrapper">
    ${isPaid ? `<div class="paid-stamp">PAID</div>` : ''}
    <div class="summary-box">
      <table class="summary-table">
        <tr>
          <td>Sub Total</td>
          <td>${withCurrency(subTotal)}</td>
        </tr>
        <tr>
          <td>VAT</td>
          <td>${withCurrency(vat)}</td>
        </tr>
        <tr>
          <td>Total</td>
          <td>${withCurrency(total)}</td>
        </tr>
        <tr>
          <td>Paid</td>
          <td>${withCurrency(totalAmountReceived)}</td>
        </tr>
        <tr class="balance-row">
          <td>Balance Due</td>
          <td>${withCurrency(balanceDue)}</td>
        </tr>
      </table>
    </div>
  </div>

  ${
    upiQrCode && Number(balanceDueRaw) > 0
      ? `<div class="footer-grid">
          <div class="footer-notes">
            ${
              notes
                ? `<p class="notes-title">Note / Payment Info</p>
                   <p class="notes-body">${escapeHtml(notes)}</p>`
                : ''
            }
          </div>
          <div class="upi-card">
            <p class="upi-title">Scan to Pay via UPI</p>
            <img src="${upiQrCode}" style="width: 110px; height: 110px; display: block; margin: 0 auto;" alt="UPI QR Code" />
            ${upiId ? `<p class="upi-id">${escapeHtml(upiId)}</p>` : ''}
            <p class="upi-amount">Amount: ${escapeHtml(currency || 'INR')} ${escapeHtml(balanceDue)}</p>
          </div>
        </div>`
      : notes
      ? `<div class="notes-section">
          <p class="notes-title">Note / Payment Info</p>
          <p class="notes-body">${escapeHtml(notes)}</p>
        </div>`
      : ''
  }

  <div class="doc-footer">
    Thank you for your business! This is a computer-generated document and requires no physical signature.
  </div>
</div>
</body>
</html>`;
}
