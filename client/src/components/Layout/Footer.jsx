import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

export const Footer = () => (
    <Box component="footer" sx={{ py: 2, textAlign: 'center', mt: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <Typography variant="caption" color="text.secondary">
            Patrol360 Console v0.1.0 &copy; {new Date().getFullYear()}
        </Typography>
    </Box>
);
