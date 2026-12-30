/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MuiDialogTitle from '@mui/material/DialogTitle';
import MuiDialogContent from '@mui/material/DialogContent';
import MuiDialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import Typography from '@mui/material/Typography';

import { useDispatch, useSelector } from 'react-redux'
import { createClient, updateClient } from '../../actions/clientActions'
import { useSnackbar } from '../../context/SnackbarContext'

const DialogTitle = (props) => {
  const { children, onClose, ...other } = props;
  return (
    <MuiDialogTitle sx={{ m: 0, p: 2, backgroundColor: '#2563EB', color: 'white' }} {...other}>
      <Typography variant="h6" component="div">{children}</Typography>
      {onClose ? (
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ position: 'absolute', right: 8, top: 8, color: 'white' }}
        >
          <CloseIcon />
        </IconButton>
      ) : null}
    </MuiDialogTitle>
  );
};

const DialogContent = styled(MuiDialogContent)(({ theme }) => ({
  padding: theme.spacing(3),
}));

const DialogActions = styled(MuiDialogActions)(({ theme }) => ({
  margin: 0,
  padding: theme.spacing(1),
}));

const AddClient = ({ setOpen, open, currentId, setCurrentId }) => {
  const location = useLocation()
  const [clientData, setClientData] = useState({ name: '', email: '', phone: '', address: '', userId: '' })
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('profile')))
  const dispatch = useDispatch()
  const client = useSelector((state) => currentId ? state.clients.clients.find((c) => c._id === currentId) : null)
  // eslint-disable-next-line 
  const [openSnackbar, closeSnackbar] = useSnackbar()


  useEffect(() => {
    if (client) {
      setClientData(client)
    }
  }, [client])

  useEffect(() => {
    setUser(JSON.parse(localStorage.getItem('profile')))
    // setClientData({...clientData, userId: user?.result?._id})
  }, [location])


  useEffect(() => {
    const checkId = user?.result?._id || user?.result?.sub || user?.result?.googleId
    if (checkId) {
      setClientData((prev) => ({ ...prev, userId: [checkId] }))
    }
  }, [location])


  const handleSubmitClient = (e) => {
    e.preventDefault()
    if (currentId) {
      dispatch(updateClient(currentId, clientData, openSnackbar))
    } else {
      dispatch(createClient(clientData, openSnackbar))
    }

    clear()
    handleClose()
  }

  const clear = () => {
    setCurrentId(null)
    setClientData({ name: '', email: '', phone: '', address: '', userId: [] })
  }

  const handleClose = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setOpen(false);
  };

  const inputStyle = {
    display: "block",
    padding: "1.4rem 0.75rem",
    width: "100%",
    fontSize: "0.8rem",
    lineHeight: 1.25,
    color: "#55595c",
    backgroundColor: "#fff",
    backgroundImage: "none",
    backgroundClip: "padding-box",
    borderTop: "0",
    borderRight: "0",
    borderBottom: "1px solid #eee",
    borderLeft: "0",
    borderRadius: "3px",
    transition: "all 0.25s cubic-bezier(0.4, 0, 1, 1)"
  }


  return (
    <div>
      <form >
        <Dialog
          disableRestoreFocus
          onClose={(e, reason) => {
            if (reason !== 'backdropClick') {
              handleClose()
            }
          }}
          aria-labelledby="customized-dialog-title"
          open={open} fullWidth
        >
          <DialogTitle id="customized-dialog-title" onClose={handleClose} style={{ paddingLeft: '20px', color: 'white' }}>
            {currentId ? 'Edit Customer' : 'Add new Client'}
          </DialogTitle>
          <DialogContent dividers>


            <div className="customInputs">
              <input
                placeholder="Name"
                style={inputStyle}
                name='name'
                type='text'
                onChange={(e) => setClientData({ ...clientData, name: e.target.value })}
                value={clientData.name}
              />

              <input
                placeholder="Email"
                style={inputStyle}
                name='email'
                type='text'
                onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                value={clientData.email}
              />

              <input
                placeholder="Phone"
                style={inputStyle}
                name='phone'
                type='text'
                onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                value={clientData.phone}
              />

              <input
                placeholder="Address"
                style={inputStyle}
                name='address'
                type='text'
                onChange={(e) => setClientData({ ...clientData, address: e.target.value })}
                value={clientData.address}
              />
            </div>

          </DialogContent>
          <DialogActions>
            <Button onClick={handleSubmitClient} variant="contained" style={{ marginRight: '25px' }} >
              Save Customer
            </Button>
          </DialogActions>
        </Dialog>
      </form>
    </div>
  );
}

export default AddClient