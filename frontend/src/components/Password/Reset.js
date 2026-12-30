import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Button, Paper, Typography, Container, Grid } from '@mui/material';
import Field from '../Login/Field';
import { useParams, useNavigate } from 'react-router-dom'

import { reset } from '../../actions/auth';

const Reset = () => {
  const [form, setForm] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate()
  const { token } = useParams()
  const user = JSON.parse(localStorage.getItem('profile'))

  const handleSubmit = (e) => {
    e.preventDefault()
      dispatch(reset({ password: form, token: token}, navigate))
  }

  const handleChange = (e) => setForm(e.target.value);
  const [showPassword, setShowPassword] = useState(false);
  const handleShowPassword = () => setShowPassword(!showPassword);

  
  useEffect(() => {
    if(user) navigate('/dashboard')
  }, [user, navigate])

  return (
    <div style={{paddingTop: '100px', paddingBottom: '100px'}}>
        <Container component="main" maxWidth="xs">
            <Paper sx={{ mt: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', p: 4, bgcolor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)' }} elevation={0}>
                <Typography variant="h6" gutter="5">Please enter your new password</Typography>
           
                <form style={{ width: '100%', marginTop: '24px' }} noValidate autoComplete="off" onSubmit={handleSubmit}>
                <Grid container spacing={2}>
                <Field name="password" label="Password" handleChange={handleChange} type={showPassword ? 'text' : 'password'} handleShowPassword={handleShowPassword} />
                    <Button type="submit" fullWidth variant="contained" color="primary" sx={{ mt: 2, mb: 2 }}>
            Submit
          </Button>
          </Grid>
                </form>
            </Paper>
        </Container>
    </div>
   
  );
}

export default Reset
