import { useState, useEffect } from 'react';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { useAuth } from '../../AuthContext.jsx';
import { getHealth, getBusiness } from '../../api.js';
import { HealthPanel } from './HealthPanel.jsx';
import { BusinessPanel } from './BusinessPanel.jsx';
import styles from './Dashboard.module.css';

export const Dashboard = () => {
    const { token } = useAuth();
    const [health, setHealth] = useState(null);
    const [business, setBusiness] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        setError(null);

        Promise.all([getHealth(token), getBusiness(token)]).then(([healthData, businessData]) => {
            if (healthData?.error) {
                setError(`Health: ${healthData.error}`);
            } else {
                setHealth(healthData);
            }
            if (businessData?.error) {
                setError((prev) => prev ? `${prev} | Business: ${businessData.error}` : `Business: ${businessData.error}`);
            } else {
                setBusiness(businessData);
            }
            setLoading(false);
        });
    }, [token]);

    return (
        <div className={styles.container}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
                Dashboard
            </Typography>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {!loading && error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            {!loading && (health || business) && (
                <div className={styles.panels}>
                    {health && <HealthPanel health={health} />}
                    {business && <BusinessPanel business={business} />}
                </div>
            )}
        </div>
    );
};
