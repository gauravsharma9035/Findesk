import mongoose from 'mongoose'

const InvoiceSchema = mongoose.Schema({
    dueDate: Date,
    currency: String,
    items: [ { itemName: String, unitPrice: String, quantity: String, discount: String } ],
    rates: String,
    vat: Number,
    total: Number,
    subTotal: Number,
    notes: String,
    status: String,
    invoiceNumber: String,
    type: String,
    creator: [String],
    shareToken: String,
    lastReminderSent: Date,
    reminderCount: { type: Number, default: 0 },
    autoReminders: { type: Boolean, default: true },
    totalAmountReceived: Number,
    client: { name: String, email: String, phone: String, address: String },
    paymentRecords: [ {amountPaid: Number, datePaid: Date, paymentMethod: String, note: String, paidBy: String } ],
}, { timestamps: true })

const InvoiceModel = mongoose.model('InvoiceModel', InvoiceSchema)
export default InvoiceModel