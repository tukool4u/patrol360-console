import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DateTime } from 'luxon';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Box from '@mui/material/Box';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrols } from '../../api.js';
import { StatusChip } from './StatusChip.jsx';
import styles from './Patrols.module.css';

export const Patrols = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [patrols, setPatrols] = useState([]);
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        setError(null);
        const filters = status ? { status } : {};
        getPatrols(token, filters).then((data) => {
            if (data.error) {
                setError(data.error);
            } else {
                setPatrols(data.patrols || data || []);
            }
            setLoading(false);
        });
    }, [token, status]);

    const formatTrialEnd = (isoDate) => {
        if (!isoDate) return '—';
        return DateTime.fromISO(isoDate).toLocaleString(DateTime.DATE_MED);
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <Typography variant="h5" fontWeight={700}>Patrols</Typography>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <FormControl size="small" sx={{ minWidth: 140 }}>
                        <InputLabel>Status</InputLabel>
                        <Select
                            value={status}
                            label="Status"
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <MenuItem value="">All</MenuItem>
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="trial">Trial</MenuItem>
                            <MenuItem value="suspended">Suspended</MenuItem>
                        </Select>
                    </FormControl>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/patrols/new')}
                    >
                        New Patrol
                    </Button>
                </Box>
            </div>

            {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                    <CircularProgress />
                </Box>
            )}

            {!loading && error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    Failed to load patrols: {error}
                </Alert>
            )}

            {!loading && !error && (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Name</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                <TableCell><strong>Plan</strong></TableCell>
                                <TableCell><strong>Region</strong></TableCell>
                                <TableCell><strong>Trial End</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {patrols.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center">
                                        <Typography color="text.secondary">No patrols found.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                patrols.map((patrol) => (
                                    <TableRow
                                        key={patrol.id}
                                        hover
                                        sx={{ cursor: 'pointer' }}
                                        onClick={() => navigate(`/patrols/${patrol.id}`)}
                                    >
                                        <TableCell>{patrol.name}</TableCell>
                                        <TableCell><StatusChip status={patrol.status} /></TableCell>
                                        <TableCell sx={{ textTransform: 'capitalize' }}>{patrol.planTier || '—'}</TableCell>
                                        <TableCell>{patrol.region || '—'}</TableCell>
                                        <TableCell>
                                            {patrol.status === 'trial' ? formatTrialEnd(patrol.trialEndDate) : '—'}
                                        </TableCell>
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
