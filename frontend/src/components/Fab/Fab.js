import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SpeedDial from '@mui/material/SpeedDial';
import SpeedDialIcon from '@mui/material/SpeedDialIcon';
import SpeedDialAction from '@mui/material/SpeedDialAction';
import CreateIcon from '@mui/icons-material/Create';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AddClient from '../Invoice/AddClient';

const FabButton = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dialOpen, setDialOpen] = useState(false);

  return (
    <div>
      <AddClient setOpen={setOpen} open={open} />
      <SpeedDial
        ariaLabel="Quick actions"
        sx={{ position: 'fixed', bottom: { xs: 80, md: 24 }, right: 24 }}
        icon={<SpeedDialIcon />}
        onOpen={() => setDialOpen(true)}
        onClose={() => setDialOpen(false)}
        open={dialOpen}
        FabProps={{
          sx: {
            bgcolor: '#2563EB',
            '&:hover': { bgcolor: '#1D4ED8' },
          },
        }}
      >
        {location.pathname !== '/invoice' && (
          <SpeedDialAction
            icon={<CreateIcon />}
            tooltipTitle="New Invoice"
            tooltipOpen
            onClick={() => {
              setDialOpen(false);
              navigate('/invoice');
            }}
          />
        )}
        <SpeedDialAction
          icon={<PersonAddIcon />}
          tooltipTitle="New Customer"
          tooltipOpen
          onClick={() => {
            setDialOpen(false);
            setOpen((prev) => !prev);
          }}
        />
      </SpeedDial>
    </div>
  );
};

export default FabButton;
