import moment from 'moment';
import { escapeHtml, sanitizeUrl } from '../utils/escapeHtml.js';

export default function ({
  dueDate,
  balanceDue,
  company = {},
  link,
  id,
  daysOverdue,
}) {
  const safeLogo = sanitizeUrl(company?.logo, '', false);
  const safeLink = sanitizeUrl(link, '#', false);
  const companyName = escapeHtml(company?.businessName || company?.name || 'FinDesk');

  const frontendBase = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
  const isPublicHttps = frontendBase.startsWith('https://');
  const footerLogoUrl = isPublicHttps ? sanitizeUrl(`${frontendBase}/logo.png`, '', false) : '';

  const overdueDays = Math.max(0, Number(daysOverdue || 0));

  return `
<!DOCTYPE html>
<html>
<head>
<style>
html, body { margin: 0 auto; padding: 0; }
.layout {
    background-color: #EEEEEE;
    font-family: "Roboto", Arial, sans-serif;
    width: 100%;
    color: #484b5b;
    padding: 20px 0;
}
.content {
    text-align: center;
    background-color: #ffffff;
    width: 75%;
    max-width: 600px;
    margin: 0 auto;
    padding: 25px;
}
.name { line-height: 28px; font-size: 24px; margin: 10px 0; }
.logo { width: 150px; margin: 0 auto; display: block; }
hr {
  border: 0;
  clear: both;
  display: block;
  width: 96%;
  background-color: #d1d1d1;
  height: 1px;
  margin: 20px auto;
}
.badge {
    display: inline-block;
    padding: 6px 14px;
    background-color: #fff3e0;
    color: #e65100;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 12px;
}
.link-container { padding: 25px; margin: 0 auto; text-align: center; }
.invoice-link {
    display: inline-block;
    padding: 16px 32px;
    background-color: #1a64db;
    border-radius: 50px;
    color: #ffffff;
    font-size: 18px;
    text-decoration: none;
}
.address { text-align: center; }
.address p { line-height: 18px; font-size: 15px; margin: 4px 0; }
.address h2 { font-size: 17px; margin: 8px 0; }
.footer {
    text-align: center;
    padding: 20px 0 8px 0;
}
.footer-logo { width: 50px; margin: 0 auto; display: block; }
@media only screen and (max-width: 600px) {
  .content { width: 92%; padding: 18px; }
  .invoice-link { width: auto; }
}
</style>
</head>
<body>
  <div class="layout">
    <div class="content">
      ${safeLogo ? `<img src="${escapeHtml(safeLogo)}" class="logo" alt="${companyName}" />` : ''}
      <h1 class="name">${companyName}</h1>
      <hr>
      <div>
        <span class="badge">Payment Reminder${overdueDays > 0 ? ` &bull; ${overdueDays} day${overdueDays === 1 ? '' : 's'} overdue` : ''}</span>
        <p style="font-size: 18px; margin: 10px 0;">
          Invoice <strong>#${escapeHtml(id)}</strong> has a balance due of <strong>${escapeHtml(balanceDue)}</strong>
        </p>
        <p style="font-size: 15px; color: #666666; margin: 6px 0;">
          Original due date: <strong>${escapeHtml(moment(dueDate).format('MMM Do YYYY'))}</strong>
        </p>
      </div>

      <div class="link-container">
        <a href="${escapeHtml(safeLink)}" class="invoice-link" style="color: #ffffff">
          View Invoice
        </a>
      </div>

      <div class="address">
        <h2>${escapeHtml(company?.businessName || company?.name || '')}</h2>
        ${company?.phoneNumber ? `<p>${escapeHtml(company.phoneNumber)}</p>` : ''}
        ${company?.website ? `<p>${escapeHtml(company.website)}</p>` : ''}
      </div>
    </div>

    <div class="footer">
      ${footerLogoUrl ? `<a href="${escapeHtml(frontendBase)}"><img class="footer-logo" src="${escapeHtml(footerLogoUrl)}" alt="FinDesk" /></a>` : ''}
      <p style="text-align: center; font-size: 13px; color: #666666; margin: 12px 0 0 0;">Make beautiful invoices for free with FinDesk</p>
    </div>
  </div>
</body>
</html>`;
}
