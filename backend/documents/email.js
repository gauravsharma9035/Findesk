import moment from 'moment';
import { escapeHtml, sanitizeUrl } from '../utils/escapeHtml.js';

export default function ({ dueDate, type, balanceDue, balanceDueRaw, company = {}, link, id }) {
  const safeLogo = sanitizeUrl(company?.logo, '', false);
  const safeLink = sanitizeUrl(link, '#', false);
  const companyName = escapeHtml(company?.businessName || company?.name || 'FinDesk');

  const frontendBase = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
  const isPublicHttps = frontendBase.startsWith('https://');
  const footerLogoUrl = isPublicHttps ? sanitizeUrl(`${frontendBase}/logo.png`, '', false) : '';

  const isPaid = Number(balanceDueRaw) <= 0;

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
        <p style="font-size: 18px">${
          isPaid ? 'Thank you for your business' : escapeHtml(type || 'Invoice')
        } ${Number(balanceDueRaw) !== 0 ? 'for' : ''} <span style="font-weight: 700">${
          isPaid ? '' : escapeHtml(balanceDue)
        }</span> ${isPaid ? '' : 'due by'} <span style="font-weight: 700">${
          isPaid ? '' : escapeHtml(moment(dueDate).format('MMM Do YYYY'))
        }</span></p>
      </div>

      <div class="link-container">
        <a href="${escapeHtml(safeLink)}" class="invoice-link" style="color: #ffffff">
          ${isPaid ? 'View Receipt' : `View ${escapeHtml(type || 'Invoice')}`}
        </a>
      </div>

      <p style="font-size: 14px; padding: 10px 20px">#${escapeHtml(id)}</p>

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
