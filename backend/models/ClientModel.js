import express from 'express'
import mongoose from 'mongoose'

const ClientSchema = mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    address: String,
    userId: [String],
}, { timestamps: true })

const ClientModel = mongoose.model('ClientModel', ClientSchema)
export default ClientModel