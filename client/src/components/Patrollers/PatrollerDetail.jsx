import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../AuthContext.jsx';
import { getPatroller, updatePatroller } from '../../api.js';
import styles from './Patrollers.module.css';

const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString();
};

export const PatrollerDetail = () => {
    const { uid } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [patroller, setPatroller] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionResult, setActionResult] = useState(null);

    useEffect(() => {
        if (!token || !uid) return;
        setLoading(true);
        setError(null);
        getPatroller(token, uid).then((data) => {
            if (data?.error) {
                setError(data.error);
            } else {
                setPatroller(data.patroller);
            }
            setLoading(false);
        });
    }, [token, uid]);

    const handleAction = async (action) => {
        setActionLoading(true);
        setActionResult(null);
        const data = await updatePatroller(token, uid, { action });
        if (data?.error) {
            setActionResult({ type: 'error', message: data.error });
        } else if (data?.link) {
            setActionResult({ type: 'success', message: `Password reset link: ${data.link}` });
        } else {
            setActionResult({ type: 'success', message: `Action "${action}" completed successfully.` });
            // Reload patroller data to reflect updated disabled state
            const refreshed = await getPatroller(token, uid);
            if (!refreshed?.error) setPatroller(refreshed.patroller);
        }
        setActionLoading(false);
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <Alert severity="error">Failed to load patroller: {error}</Alert>
            </div>
        );
    }

    if (!patroller) return null;

    const { auth, memberships } = patroller;
    const isDisabled = auth?.disabled;

    return (
        <div className={styles.container}>
            <Button
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate('/patrollers')}
                sx={{ mb: 2 }}
            >
                Back to Search
            </Button>

            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
                Patroller Detail
            </Typography>

            {actionResult && (
                <Alert severity={actionResult.type} sx={{ mb: 2 }} onClose={() => setActionResult(null)}>
                    {actionResult.message}
                </Alert>
            )}

            <Paper sx={{ p: 2, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                    Auth Info
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color="text.secondary">Email:</Typography>
                        <Typography variant="body2">{auth?.email || '—'}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color="text.secondary">Status:</Typography>
                        <Chip
                            label={isDisabled ? 'Disabled' : 'Active'}
                            color={isDisabled ? 'error' : 'success'}
                            size="small"
                        />
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" color="text.secondary">Last Sign-in:</Typography>
                        <Typography variant="body2">{formatDate(auth?.lastSignInTime)}</Typography>
                    </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" sx={{ mb: 1 }}>Actions</Typography>
                <ButtonGroup size="small" disabled={actionLoading}>
                    {isDisabled ? (
                        <Button variant="outlined" color="success" onClick={() => handleAction('enable')}>
                            Enable Account
                        </Button>
                    ) : (
                        <Button variant="outlined" color="error" onClick={() => handleAction('disable')}>
                            Disable Account
                        </Button>
                    )}
                    <Button variant="outlined" onClick={() => handleAction('resetPassword')}>
                        Send Password Reset
                    </Button>
                </ButtonGroup>
            </Paper>

            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                Patrol Memberships ({memberships?.length ?? 0})
            </Typography>

            {memberships && memberships.length > 0 ? (
                <TableContainer component={Paper}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Patrol</strong></TableCell>
                                <TableCell><strong>Role</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {memberships.map((m) => (
                                <TableRow key={m.patrolId}>
                                    <TableCell>{m.patrolName}</TableCell>
                                    <TableCell sx={{ textTransform: 'capitalize' }}>{m.role}</TableCell>
                                    <TableCell sx={{ textTransform: 'capitalize' }}>{m.status}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <Alert severity="info">No patrol memberships found.</Alert>
            )}
        </div>
    );
};
