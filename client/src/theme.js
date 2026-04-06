import { createTheme } from '@mui/material/styles';

const theme = createTheme({
    palette: {
        mode: 'dark',
        primary: { main: '#90caf9' },
        secondary: { main: '#f48fb1' },
        warning: { main: '#ffa726' },
        error: { main: '#f44336' },
        success: { main: '#66bb6a' }
    },
    typography: {
        fontFamily: 'Roboto, sans-serif'
    }
});

export default theme;
