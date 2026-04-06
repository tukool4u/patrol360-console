import { Navigate, Outlet } from 'react-router-dom';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import { useAuth } from './AuthContext.jsx';

export const ProtectedRoutes = () => {
    const { currentUser, claims, loading } = useAuth();

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!currentUser || !claims?.superAdmin) {
        return <Navigate to="/" />;
    }

    return <Outlet />;
};
