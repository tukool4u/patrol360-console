import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrolAdoption, getPatrol } from '../../api.js';
import styles from './Adoption.module.css';

const FEATURES = ['manager', 'scheduler', 'core', 'certify', 'swap', 'reports', 'notifications'];

const FEATURE_LABELS = {
    manager: 'Manager',
    scheduler: 'Scheduler',
    core: 'Core',
    certify: 'Certify',
    swap: 'Swap',
    reports: 'Reports',
    notifications: 'Notifications',
};

const FEATURE_DESCRIPTIONS = {
    manager: 'Shifts (30 days)',
    scheduler: 'Events (30 days)',
    core: 'Profile completion',
    certify: 'Active certifications',
    swap: 'Swap events (30 days)',
    reports: 'Reports (30 days)',
    notifications: 'Messages (30 days)',
};

const LEVEL_CHIP_COLORS = {
    active: 'success',
    low: 'warning',
    inactive: 'error',
};

const FeatureCard = ({ feature, data }) => {
    const label = FEATURE_LABELS[feature];
    const description = FEATURE_DESCRIPTIONS[feature];
    const count = data?.count ?? 0;
    const level = data?.level ?? 'inactive';
    const displayCount = feature === 'core' ? `${count}%` : count;

    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    {label}
                </Typography>
                <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
                    {displayCount}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                    {description}
                </Typography>
                <Chip
                    label={level}
                    color={LEVEL_CHIP_COLORS[level] ?? 'default'}
                    size="small"
                    sx={{ textTransform: 'capitalize' }}
                />
            </CardContent>
        </Card>
    );
};

export const AdoptionDetail = () => {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [patrol, setPatrol] = useState(null);
    const [adoption, setAdoption] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!token || !id) return;
        setLoading(true);
        setError(null);

        Promise.all([getPatrol(token, id), getPatrolAdoption(token, id)]).then(([patrolData, adoptionData]) => {
            if (patrolData?.error) {
                setError(`Patrol: ${patrolData.error}`);
            } else {
                setPatrol(patrolData.patrol ?? patrolData);
            }
            if (adoptionData?.error) {
                setError((prev) => prev ? `${prev} | Adoption: ${adoptionData.error}` : `Adoption: ${adoptionData.error}`);
            } else {
                setAdoption(adoptionData.adoption ?? adoptionData);
            }
            setLoading(false);
        });
    }, [token, id]);

    return (
        <div className={styles.container}>
            <Box sx={{ mb: 2 }}>
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate('/adoption')}
                    size="small"
                >
                    Back to Overview
                </Button>
            </Box>

            <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
                {patrol?.name ?? 'Feature Adoption'}
            </Typography>

            {patrol && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Status: <strong style={{ textTransform: 'capitalize' }}>{patrol.status}</strong>
                    {patrol.planTier && (
                        <> &nbsp;|&nbsp; Plan: <strong style={{ textTransform: 'capitalize' }}>{patrol.planTier}</strong></>
                    )}
                </Typography>
            )}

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

            {!loading && adoption && (
                <Grid container spacing={2}>
                    {FEATURES.map((feature) => (
                        <Grid key={feature} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                            <FeatureCard feature={feature} data={adoption[feature]} />
                        </Grid>
                    ))}
                </Grid>
            )}
        </div>
    );
};
