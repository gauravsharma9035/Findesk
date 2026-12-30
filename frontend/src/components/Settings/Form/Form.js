 /* eslint-disable */
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux'
import { useSnackbar } from '../../../context/SnackbarContext'
import { useDispatch } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { Avatar, Button, Paper, Grid, Container } from '@mui/material';
import Uploader from './Uploader';
import { getProfilesByUser, updateProfile, createProfile } from '../../../actions/profile';
import Input from './Input';
import ProfileDetail from './Profile';




const Settings = () => {

  const user = JSON.parse(localStorage.getItem('profile'))
  const initialState = { 
  name: '', 
  email: '',
  phoneNumber: '',
  businessName: '',
  contactAddress: '', 
  logo: '',
  paymentDetails: '',
  upiId: ''
};

  const [form, setForm] = useState(initialState);
  const location = useLocation()
  const dispatch = useDispatch();
  const { profiles } = useSelector((state) => state.profiles)
  console.log(profiles)
 const [switchEdit, setSwitchEdit] = useState(0)

  // eslint-disable-next-line 
  const [openSnackbar, closeSnackbar] = useSnackbar()


  useEffect(() => {
    if(switchEdit === 1 && profiles) {
      setForm(profiles)
    }
  },[switchEdit, profiles])

  useEffect(() => {
    dispatch(getProfilesByUser({ search: user?.result?._id || user?.result?.googleId || user?.result?.sub || ''}))
  },[location, switchEdit])


  useEffect(() => {
    if (profiles) {
      localStorage.setItem('profileDetail', JSON.stringify({...profiles}))
    }
  }, [profiles])
  
  const handleSubmit = async(e) => {
    e.preventDefault();
    if (profiles?._id) {
      await dispatch(updateProfile(profiles._id, form, openSnackbar));
    } else {
      await dispatch(createProfile({
        ...form,
        email: form.email || user?.result?.email || '',
        name: form.name || user?.result?.name || '',
        userId: user?.result?._id || user?.result?.sub || user?.result?.googleId,
      }, openSnackbar));
    }
    setSwitchEdit(0);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div>

      {switchEdit === 0 && (
        <Container component="main" maxWidth="sm">
        <Paper sx={{ mt: 0, display: 'flex', flexDirection: 'column', alignItems: 'left', p: 2, bgcolor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)' }} elevation={0} >
        <ProfileDetail  profiles={profiles} />
        <Button variant="outlined" style={{margin: '30px', padding: '15px 30px'}} onClick={() => setSwitchEdit(1)}>Edit Profile</Button>
       </Paper>
       </Container>
      )}

    {switchEdit === 1 && (
      <Container component="main" maxWidth="sm">
      <Paper sx={{ mt: 0, display: 'flex', flexDirection: 'column', alignItems: 'left', p: 2, bgcolor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)' }} elevation={0} >
      <div style={{display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        borderBottom: 'solid 1px #dddddd',
        paddingBottom: '20px'
        }}>
        <Avatar style={{width: '100px', height: '100px'}} src={form?.logo || profiles?.logo} alt="" sx={{ m: 1, backgroundColor: 'white' }} />
      </div>
        <form style={{ width: '100%', marginTop: '24px' }} onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Uploader form={form} setForm={setForm} />
            <Input name="email" label="Email Address" handleChange={handleChange} type="email" half value={form?.email} />
            <Input name="phoneNumber" label="Phone Number" handleChange={handleChange} type="text" half value={form?.phoneNumber}/>
            <Input name="businessName" label="Business Name" handleChange={handleChange} type="text" value={form?.businessName}/>
            <Input name="contactAddress" label="Contact Address" handleChange={handleChange} type="text" value={form?.contactAddress} />
            <Input name="paymentDetails" label="Payment Details/Notes" handleChange={handleChange} type="text" multiline rows="4" value={form?.paymentDetails} />
            <Input name="upiId" label="UPI ID (e.g. name@okaxis)" handleChange={handleChange} type="text" value={form?.upiId || ''} required={false} />
          </Grid>
          <Button type="submit" fullWidth variant="contained" color="primary" sx={{ mt: 3, mb: 2 }}>
           Update Settings
          </Button>
          <Grid container justifyContent="flex-end">
          </Grid>
        </form>
      </Paper>
    </Container>
    )}
    </div>
  );
};

export default Settings;
