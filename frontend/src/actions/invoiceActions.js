import * as api from '../api/index'

import { ADD_NEW, UPDATE, DELETE, GET_INVOICE, FETCH_INVOICE_BY_USER, START_LOADING, END_LOADING } from './constants'

// export const getInvoices = () => async (dispatch)=> {
//     try {
//         const { data } = await api.fetchInvoices()
//         dispatch({ type: FETCH_ALL, payload: data })
//     } catch (error) {
//         console.log(error)
//     }
// }

export const getInvoicesByUser = (searchQuery = { search: '' }) => async (dispatch) => {
    try {
      dispatch({ type: START_LOADING })
      const safeQuery = { search: searchQuery?.search ?? '' }
      const { data: { data } } = await api.fetchInvoicesByUser(safeQuery)
      dispatch({ type: FETCH_INVOICE_BY_USER, payload: data || [] })
    } catch (error) {
      console.error('Failed to fetch invoices:', error?.response?.data?.message || error.message)
      dispatch({ type: FETCH_INVOICE_BY_USER, payload: [] })
    } finally {
      dispatch({ type: END_LOADING })
    }
  }


export const getInvoice = (id, token = '') => async (dispatch)=> {
    try {
        const { data } = await api.fetchInvoice(id, token)
        dispatch({ type: GET_INVOICE, payload: data })
    } catch (error) {
        console.log(error?.response || error.message)
    }
}

export const createInvoice =(invoice, navigate) => async (dispatch) => {
    try {
        dispatch({ type: START_LOADING })
        const { data } = await api.addInvoice(invoice)
        dispatch({ type: ADD_NEW, payload: data })
        navigate(`/invoice/${data._id}`)
    } catch (error) {
        console.log(error)
    } finally {
        dispatch({ type: END_LOADING })
    }
}

export const updateInvoice =(id, invoice) => async (dispatch) => {

    try {
        const { data } = await api.updateInvoice(id, invoice)
        dispatch({ type: UPDATE, payload: data })
        
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const deleteInvoice =(id, openSnackbar) => async (dispatch) => {
    try {
        await api.deleteInvoice(id)

        dispatch({type: DELETE, payload: id})
        openSnackbar("Invoice deleted successfully")
    } catch (error) {
        console.log(error.response)
    }
}