import React, { useState, useEffect } from 'react'
import { useSnackbar } from '../../context/SnackbarContext'
import { useLocation, useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { initialState } from '../../initialState'
import { getInvoice } from '../../actions/invoiceActions'
import { toCommas } from '../../utils/utils'
import styles from './InvoiceDetails.module.css'
import { format } from 'date-fns'
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import InputBase from '@mui/material/InputBase';
import { Container, Grid, CircularProgress } from '@mui/material';
import Divider from '@mui/material/Divider';
import BorderColorIcon from '@mui/icons-material/BorderColor';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import QRCode from 'qrcode';
import Spinner from '../Spinner/Spinner'

import { createPdf, sendPdfEmail, sendOverdueReminder } from '../../api/index';
import { saveAs } from 'file-saver';
import Modal from '../Payments/Modal'
import PaymentHistory from './PaymentHistory'

const InvoiceDetails = () => {

    const location = useLocation()
    const [invoiceData, setInvoiceData] = useState(initialState)
    const [ rates, setRates] = useState(0)
    const [vat, setVat] = useState(0)
    const [currency, setCurrency] = useState('')
    const [subTotal, setSubTotal] = useState(0)
    const [total, setTotal] = useState(0)
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [ client, setClient] = useState([])
    const [type, setType] = React.useState('')
    const [status, setStatus ] = useState('')
    const [company, setCompany] = useState({})
    const { id } = useParams()
    const { invoice } = useSelector((state) => state.invoices)
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [sendStatus, setSendStatus] = useState(null)
    const [downloadStatus, setDownloadStatus] = useState(null)
    // eslint-disable-next-line
    const [openSnackbar, closeSnackbar] = useSnackbar()
    const user = JSON.parse(localStorage.getItem('profile'))

    useEffect(() => {
        const shareToken = new URLSearchParams(location.search).get('token') || '';
        dispatch(getInvoice(id, shareToken));
      },[id, dispatch, location]);

      useEffect(() => {
        if(invoice) {
            //Automatically set the default invoice values as the ones in the invoice to be updated
            setInvoiceData(invoice)
            setRates(invoice.rates)
            setClient(invoice.client)
            setType(invoice.type)
            setStatus(invoice.status)
            setSelectedDate(invoice.dueDate)
            setVat(invoice.vat)
            setCurrency(invoice.currency)
            setSubTotal(invoice.subTotal)
            setTotal(invoice.total)
            setCompany(invoice?.businessDetails?.data?.data)
           
        }
    }, [invoice])

    //Get the total amount paid
    let totalAmountReceived = 0
    for(var i = 0; i < invoice?.paymentRecords?.length; i++) {
        totalAmountReceived += Number(invoice?.paymentRecords[i]?.amountPaid)
    }


  const editInvoice = (id) => {
    navigate(`/edit/invoice/${id}`)
  }

  const createAndDownloadPdf = () => {
    setDownloadStatus('loading')
    createPdf(invoice._id)
      .then((res) => {
        const pdfBlob = new Blob([res.data], { type: 'application/pdf' });
        saveAs(pdfBlob, 'invoice.pdf')
        setDownloadStatus('success')
      })
      .catch((error) => {
        console.error(error)
        setDownloadStatus('error')
      })
  }


  //SEND PDF INVOICE VIA EMAIL
  const sendPdf = (e) => {
    e.preventDefault()
    setSendStatus('loading')
    sendPdfEmail(invoice._id)
      .then(() => {
        setSendStatus('success')
        openSnackbar("Invoice sent successfully")
      })
      .catch((error) => {
        console.log(error)
        setSendStatus('error')
      })
  }


const iconSize = {height: '18px', width: '18px', marginRight: '10px', color: '#64748B'}
const [open, setOpen ] = useState(false)
const [reminderLoading, setReminderLoading] = useState(false)
const [upiQrDataUrl, setUpiQrDataUrl] = useState('')

const balanceDue = Math.max(0, Number(total || 0) - Number(totalAmountReceived || 0));
const hasUpi = Boolean(company?.upiId && company.upiId.trim() && balanceDue > 0);
const upiLink = hasUpi
  ? `upi://pay?pa=${encodeURIComponent(company.upiId.trim())}&pn=${encodeURIComponent(company.businessName || company.name || 'FinDesk')}&am=${balanceDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Invoice ' + (invoiceData?.invoiceNumber || ''))}`
  : '';

useEffect(() => {
  let active = true;
  if (!upiLink) {
    setUpiQrDataUrl('');
    return undefined;
  }
  QRCode.toDataURL(upiLink, { width: 160, margin: 1 })
    .then((url) => {
      if (active) setUpiQrDataUrl(url);
    })
    .catch(() => {
      if (active) setUpiQrDataUrl('');
    });
  return () => {
    active = false;
  };
}, [upiLink]);

  const handleWhatsAppShare = () => {
    const shareUrl = `${import.meta.env.VITE_URL || window.location.origin}/invoice/${invoice._id}${invoice.shareToken ? `?token=${invoice.shareToken}` : ''}`;
    const balanceDue = Math.max(0, Number(total || 0) - Number(totalAmountReceived || 0));
    const businessName = company?.businessName || company?.name || 'FinDesk';
    const dueText = selectedDate ? format(new Date(selectedDate), 'MMM do yyyy') : '';
    const message = [
      `Hello ${client?.name || 'there'},`,
      `Here is your invoice #${invoiceData?.invoiceNumber || ''} from ${businessName}.`,
      `Balance Due: ${currency} ${toCommas(balanceDue)}${dueText ? ` | Due Date: ${dueText}` : ''}`,
      `View Invoice: ${shareUrl}`,
    ].join('\n');

    const cleanPhone = (client?.phone || '').replace(/\D/g, '');
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSendReminder = async () => {
    setReminderLoading(true);
    try {
      await sendOverdueReminder(invoice._id);
      openSnackbar('Payment reminder sent to client');
    } catch (error) {
      openSnackbar(error?.response?.data?.message || 'Failed to send payment reminder');
    } finally {
      setReminderLoading(false);
    }
  };


  function checkStatus() {
    return totalAmountReceived >= total ? "#10B981"
         : status === "Partial" ? "#2563EB"
         : status === "Paid" ? "#10B981"
         : status === "Unpaid" ? "#B91C1C"
         : "#B91C1C";
}


if(!invoice) {
  return (
    <Spinner />
  )
}


    return (
        <div className={styles.PageLayout}>
           {invoice?.creator?.includes(user?.result?._id || user?.result?.sub || user?.result?.googleId) && (
            <div className={styles.buttons}>
                <button
                  className={styles.btnPrimary}
                  onClick={sendPdf}
                  disabled={sendStatus === 'loading'}
                >
                  {sendStatus === 'loading' && (
                    <CircularProgress size={18} sx={{ mr: 1, color: '#FFFFFF' }} />
                  )}
                  Send to Customer
                </button>

                <button
                  className={styles.btn}
                  onClick={createAndDownloadPdf}
                  disabled={downloadStatus === 'loading'}
                >
                  {downloadStatus === 'loading' && (
                    <CircularProgress size={18} sx={{ mr: 1 }} />
                  )}
                  Download PDF
                </button>

                <button 
                className={styles.btn}  
                onClick={() => editInvoice(invoiceData._id)}
                > 
                <BorderColorIcon style={iconSize} 
                />
                Edit Invoice
                </button>

                <button 
                  // disabled={status === 'Paid' ? true : false}
                  className={styles.btn} 
                  onClick={() => setOpen((prev) => !prev)}> 
                  <MonetizationOnIcon style={iconSize} 
                /> 
                Record Payment
                </button>

                <button
                  className={styles.btn}
                  onClick={handleWhatsAppShare}
                >
                  <WhatsAppIcon style={{ ...iconSize, color: '#25D366' }} />
                  Share on WhatsApp
                </button>

                {totalAmountReceived < total && status !== 'Paid' && (
                  <button
                    className={styles.btn}
                    onClick={handleSendReminder}
                    disabled={reminderLoading}
                  >
                    <NotificationsActiveIcon style={{ ...iconSize, color: '#ed6c02' }} />
                    {reminderLoading ? 'Sending...' : 'Send Reminder'}
                  </button>
                )}
            </div>
             )}

             {invoice?.paymentRecords?.length !== 0 && (
                <PaymentHistory paymentRecords={invoiceData?.paymentRecords} />
             )}
        
            <Modal open={open} setOpen={setOpen} invoice={invoice}/>
            <div className={styles.invoiceLayout}>
            <div className={styles.accentBar} />
        <Container sx={{ pt: 1, pl: { xs: 2, sm: 5 }, pr: { xs: 2, sm: 5 } }}>
        
            <Grid container justifyContent="space-between" alignItems="flex-start" style={{padding: '30px 0px' }}>
            <Grid item sx={{ display: 'flex', alignItems: 'center' }}>
              {invoice?.creator?.includes(user?.result?._id || user?.result?.googleId || user?.result?.sub) ? (
                <img
                  src={company?.logo || '/logo.png'}
                  alt="FinDesk"
                  className={styles.logo}
                  onClick={() => navigate('/settings')}
                  style={{ cursor: 'pointer' }}
                />
              ) : (
                company?.logo ? <img src={company.logo} alt="Logo" className={styles.logo} /> : null
              )}
            </Grid>
                <Grid item style={{textAlign: 'right', position: 'relative'}}>
                    <Typography style={{fontSize: 45, fontWeight: 700, color: '#64748B'}} >{Number(total - totalAmountReceived) <= 0 ? 'Receipt' : type}</Typography>
                    <Typography variant="overline" style={{color: '#64748B'}} >No: </Typography>
                    <Typography variant="body2" style={{color: '#0F172A'}}>{invoiceData?.invoiceNumber}</Typography>
                </Grid>
            </Grid >
        </Container>
        <Divider />
        <Container sx={{ pl: { xs: 2, sm: 5 }, pr: { xs: 2, sm: 5 } }}>
            <Grid container justifyContent="space-between" style={{marginTop: '32px'}} >
                <Grid item>
                    {(() => {
                      const biz = invoice?.businessDetails?.data?.data;
                      const hasBiz = Boolean(biz?.businessName || biz?.email || biz?.phoneNumber || biz?.contactAddress);
                      const isOwner = invoice?.creator?.includes(user?.result?._id || user?.result?.googleId || user?.result?.sub);
                      if (hasBiz) {
                        return (
                          <div style={{marginBottom: '20px'}}>
                            <Typography variant="overline" style={{color: '#64748B', display: 'block'}} gutterBottom>From</Typography>
                            {biz?.businessName && <Typography variant="subtitle2">{biz.businessName}</Typography>}
                            {biz?.email && <Typography variant="body2">{biz.email}</Typography>}
                            {biz?.phoneNumber && <Typography variant="body2">{biz.phoneNumber}</Typography>}
                            {biz?.contactAddress && <Typography variant="body2" gutterBottom>{biz.contactAddress}</Typography>}
                          </div>
                        );
                      }
                      if (isOwner) {
                        return (
                          <div style={{marginBottom: '20px'}}>
                            <Typography
                              variant="body2"
                              onClick={() => navigate('/settings')}
                              sx={{ color: '#2563EB', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                            >
                              + Add business details in Settings
                            </Typography>
                          </div>
                        );
                      }
                      return null;
                    })()}
                    <div>
                        <Typography variant="overline" style={{color: '#64748B', paddingRight: '3px', display: 'block'}} gutterBottom>Bill to</Typography>
                        <Typography variant="subtitle2" style={{color: '#0F172A'}} gutterBottom>{client?.name}</Typography>
                        <Typography variant="body2" style={{color: '#0F172A'}}>{client?.email}</Typography>
                        <Typography variant="body2" style={{color: '#0F172A'}}>{client?.phone}</Typography>
                        <Typography variant="body2" style={{color: '#0F172A'}}>{client?.address}</Typography>
                    </div>
                </Grid>

                <Grid item style={{textAlign: 'right'}}>
                    <Typography variant="overline" style={{color: '#64748B', display: 'block'}} gutterBottom>Status</Typography>
                    {(() => {
                      const effectiveStatus = total > 0 && totalAmountReceived >= total ? 'Paid' : (status || 'Unpaid');
                      const badgeStyle =
                        effectiveStatus === 'Paid'
                          ? { backgroundColor: '#ECFDF5', color: '#065F46' }
                          : effectiveStatus === 'Partial'
                          ? { backgroundColor: '#EFF6FF', color: '#1D4ED8' }
                          : { backgroundColor: '#FEF2F2', color: '#B91C1C' };
                      return (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 14px',
                            borderRadius: '999px',
                            fontWeight: 600,
                            fontSize: '13px',
                            marginBottom: '8px',
                            ...badgeStyle,
                          }}
                        >
                          {effectiveStatus}
                        </span>
                      );
                    })()}
                    <Typography variant="overline" style={{color: '#64748B', display: 'block'}} gutterBottom>Date</Typography>
                    <Typography variant="body2" style={{color: '#0F172A'}} gutterBottom>{invoiceData?.createdAt ? format(new Date(invoiceData.createdAt), 'MMM do yyyy') : format(new Date(), 'MMM do yyyy')}</Typography>
                    <Typography variant="overline" style={{color: '#64748B', display: 'block'}} gutterBottom>Due Date</Typography>
                    <Typography variant="body2" style={{color: '#0F172A'}} gutterBottom>{selectedDate? format(new Date(selectedDate), 'MMM do yyyy') : '27th Sep 2021'}</Typography>
                    <Typography variant="overline" style={{color: '#64748B', display: 'block'}} gutterBottom>Amount</Typography>
                    <Typography variant="h6" gutterBottom sx={{ color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>{currency} {toCommas(total)}</Typography>
                </Grid>
            </Grid>
        </Container>

        <form>
            <div>

    <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
      <Table sx={{ minWidth: 650 }} aria-label="simple table">
        <TableHead>
          <TableRow>
            <TableCell>Item</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell align="right">Price</TableCell>
            <TableCell align="right">Disc(%)</TableCell>
            <TableCell align="right">Amount</TableCell>
           
          </TableRow>
        </TableHead>
        <TableBody>
          {invoiceData?.items?.map((itemField, index) => {
            const qty = Number(itemField?.quantity || 0);
            const price = Number(itemField?.unitPrice || 0);
            const disc = Number(itemField?.discount || 0);
            const lineAmount = qty * price - (qty * price * disc) / 100;
            return (
            <TableRow key={index}>
              <TableCell scope="row" style={{width: '40%' }}> <InputBase style={{width: '100%'}} outline="none" sx={{ ml: 1, flex: 1 }} type="text" name="itemName" value={itemField.itemName} placeholder="Item name or description" readOnly /> </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{qty}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{toCommas(price)}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{disc}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{toCommas(lineAmount)}</TableCell>
            </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
                <div className={styles.addButton}>
                </div>
            </div>
                
                <div className={styles.invoiceSummary} style={{ position: 'relative' }}>
                    {total > 0 && totalAmountReceived >= total && (
                      <div className={styles.paidStamp}>PAID</div>
                    )}
                    <div className={styles.summary}>Invoice Summary</div>
                    <div className={styles.summaryItem}>
                        <p>Subtotal:</p>
                        <h4 style={{ fontVariantNumeric: 'tabular-nums' }}>{currency} {toCommas(subTotal)}</h4>
                    </div>
                    <div className={styles.summaryItem}>
                        <p>{`VAT(${rates}%):`}</p>
                        <h4 style={{ fontVariantNumeric: 'tabular-nums' }}>{currency} {toCommas(vat)}</h4>
                    </div>
                    <div className={styles.summaryItem}>
                        <p>Total</p>
                        <h4 style={{ fontVariantNumeric: 'tabular-nums' }}>{currency} {toCommas(total)}</h4>
                    </div>
                    <div className={styles.summaryItem}>
                        <p>Paid</p>
                        <h4 style={{ fontVariantNumeric: 'tabular-nums' }}>{currency} {toCommas(totalAmountReceived)}</h4>
                    </div>

                    <div className={styles.summaryItem} style={{ backgroundColor: '#EFF6FF', borderRadius: '6px' }}>
                        <p style={{ fontWeight: 700, color: '#0F172A' }}>Balance</p>
                        <h4 style={{color: '#0F172A', fontSize: '18px', fontWeight: 700, lineHeight: '8px', fontVariantNumeric: 'tabular-nums'}}>{currency} {toCommas(Math.max(0, total - totalAmountReceived))}</h4>
                    </div>
                    
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '24px', marginTop: '24px' }}>
                  <div className={styles.note} style={{ flex: '1 1 280px', marginTop: 0 }}>
                      <h4 style={{marginLeft: '-10px'}}>Note/Payment Info</h4>
                      <p style={{fontSize: '14px'}}>{invoiceData.notes}</p>
                  </div>

                  {hasUpi && upiQrDataUrl && (
                    <div
                      style={{
                        border: '1px solid #E2E8F0',
                        borderRadius: '10px',
                        padding: '16px 20px',
                        backgroundColor: '#F8FAFC',
                        textAlign: 'center',
                        minWidth: '220px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '10px', color: '#0F172A', fontWeight: 700, fontSize: '14px' }}>
                        <QrCode2Icon sx={{ fontSize: 18, color: '#2563EB' }} />
                        <span>Scan to Pay via UPI</span>
                      </div>
                      <img
                        src={upiQrDataUrl}
                        alt="UPI QR Code"
                        style={{ width: '140px', height: '140px', margin: '0 auto 10px', display: 'block', borderRadius: '6px', backgroundColor: '#FFFFFF', padding: '4px', border: '1px solid #E2E8F0' }}
                      />
                      <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '4px', wordBreak: 'break-all' }}>
                        {company.upiId}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', marginBottom: '12px', fontVariantNumeric: 'tabular-nums' }}>
                        {currency || 'INR'} {toCommas(balanceDue)}
                      </div>
                      <a
                        href={upiLink}
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#2563EB',
                          color: '#FFFFFF',
                          textDecoration: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        Pay via UPI App
                      </a>
                    </div>
                  )}
                </div>

                <div className={styles.docFooter}>
                  Thank you for your business! This is a computer-generated document and requires no physical signature.
                </div>
        </form>
    </div>
        </div>
        
    )
}

export default InvoiceDetails
