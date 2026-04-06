import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Tooltip from '@mui/material/Tooltip';
import { useAuth } from '../../AuthContext.jsx';
import { getAdoptionOverview } from '../../api.js';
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

const LEVEL_COLORS = {
    active: '#2e7d32',   // green
    low: '#e65100',      // orange
    inactive: '#c62828', // red
};

const LevelCell = ({ feature, data }) => {
    if (!data) {
        return (
            <TableCell align="center" sx={{ backgroundColor: '#9e9e9e', color: '#fff', fontWeight: 600 }}>
                —
            </TableCell>
        );
    }
    const { count, level } = data;
    const bg = LEVEL_COLORS[level] ?? '#9e9e9e';
    const label = feature === 'core' ? `${count}%` : String(count);

    return (
        <Tooltip title={`${level} (${label})`} arrow>
            <TableCell
                align="center"
                sx={{
                    backgroundColor: bg,
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'default',
                    userSelect: 'none',
                }}
            >
                {label}
            </TableCell>
        </Tooltip>
    );
};

export const AdoptionOverview = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        setError(null);
        getAdoptionOverview(token).then((data) => {
            if (data?.error) {
                setError(data.error);
            } else {
                setRows(data.adoptions || []);
            }
            setLoading(false);
        });
    }, [token]);

    return (
        <div className={styles.container}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
                Feature Adoption
            </Typography>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {!loading && error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    Failed to load adoption data: {error}
                </Alert>
            )}

            {!loading && !error && (
                <TableContainer component={Paper}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Patrol</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                {FEATURES.map((f) => (
                                    <TableCell key={f} align="center"><strong>{FEATURE_LABELS[f]}</strong></TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {rows.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={FEATURES.length + 2} align="center">
                                        <Typography color="text.secondary">No data available.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                rows.map((row) => (
                                    <TableRow
                                        key={row.patrolId}
                                        hover
                                        sx={{ cursor: 'pointer' }}
                                        onClick={() => navigate(`/adoption/${row.patrolId}`)}
                                    >
                                        <TableCell>{row.patrolName}</TableCell>
                                        <TableCell sx={{ textTransform: 'capitalize' }}>{row.status}</TableCell>
                                        {FEATURES.map((f) => (
                                            <LevelCell key={f} feature={f} data={row.adoption?.[f]} />
                                        ))}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </div>
    );
};
