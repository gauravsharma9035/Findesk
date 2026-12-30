import React from 'react';
import Grid from '@mui/material/Grid';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

export default function MaterialUIPickers({ setSelectedDate, selectedDate }) {
  const handleDateChange = (date) => {
    if (date && !Number.isNaN(date.getTime())) {
      setSelectedDate(date.toISOString());
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Grid container justifyContent="space-around" sx={{ width: '97%', pl: '10px', pb: '15px' }}>
        <DatePicker
          label="Date paid"
          format="MM/dd/yyyy"
          value={selectedDate ? new Date(selectedDate) : null}
          onChange={handleDateChange}
          slotProps={{
            textField: {
              fullWidth: true,
              margin: 'normal',
              id: 'date-picker-inline',
            },
          }}
        />
      </Grid>
    </LocalizationProvider>
  );
}
