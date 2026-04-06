import { useState, useEffect } from 'react';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import { useAuth } from '../../AuthContext.jsx';
import { getSmsMonitoring, getVoiceMonitoring, getPushMonitoring } from '../../api.js';
import styles from './Monitoring.module.css';

const HIGH_FAILURE_THRESHOLD = 0.05;
const MAX_ROWS = 20;

const formatPercent = (rate) => `${(rate * 100).toFixed(1)}%`;

const StatusChip = ({ status }) => {
    const successStatuses = ['delivered', 'completed', 'sent'];
    const failureStatuses = ['failed', 'undelivered', 'busy', 'no-answer'];
    let color = 'default';
    if (successStatuses.includes(status)) color = 'success';
    else if (failureStatuses.includes(status)) color = 'error';
    return <Chip label={status} color={color} size="small" />;
};

const SmsTable = ({ items }) => (
    <TableContainer component={Paper} variant="outlined">
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell><strong>To</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {items.slice(0, MAX_ROWS).map((m, i) => (
                    <TableRow key={i}>
                        <TableCell>{m.to || '—'}</TableCell>
                        <TableCell><StatusChip status={m.status} /></TableCell>
                        <TableCell>{m.dateSent ? new Date(m.dateSent).toLocaleDateString() : '—'}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </TableContainer>
);

const VoiceTable = ({ items }) => (
    <TableContainer component={Paper} variant="outlined">
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell><strong>To</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Duration</strong></TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {items.slice(0, MAX_ROWS).map((c, i) => (
                    <TableRow key={i}>
                        <TableCell>{c.to || '—'}</TableCell>
                        <TableCell><StatusChip status={c.status} /></TableCell>
                        <TableCell>{c.duration != null ? `${c.duration}s` : '—'}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </TableContainer>
);

const PushTable = ({ items }) => (
    <TableContainer component={Paper} variant="outlined">
        <Table size="small">
            <TableHead>
                <TableRow>
                    <TableCell><strong>Recipient</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Sent</strong></TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {items.slice(0, MAX_ROWS).map((l) => (
                    <TableRow key={l.id || l.sentAt}>
                        <TableCell>{l.recipient || l.uid || '—'}</TableCell>
                        <TableCell><StatusChip status={l.status} /></TableCell>
                        <TableCell>{l.sentAt ? new Date(l.sentAt).toLocaleDateString() : '—'}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </TableContainer>
);

const ChannelPanel = ({ title, data, error, loading, TableComponent }) => {
    if (loading) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h6" fontWeight={600}>{title}</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                        <CircularProgress size={24} />
                    </Box>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        return (
            <Card>
                <CardContent>
                    <Typography variant="h6" fontWeight={600}>{title}</Typography>
                    <Alert severity="error" sx={{ mt: 1 }}>Failed to load: {error}</Alert>
                </CardContent>
            </Card>
        );
    }

    const { total = 0, failures = 0, failureRate = 0, items = [], logs = [] } = data || {};
    const allItems = items.length > 0 ? items : logs;
    const isHighFailure = failureRate > HIGH_FAILURE_THRESHOLD;

    return (
        <Card>
            <CardContent>
                <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>{title}</Typography>
                <Box sx={{ display: 'flex', gap: 3, mb: 1 }}>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Total</Typography>
                        <Typography variant="h5" fontWeight={700}>{total}</Typography>
                    </Box>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Failure Rate</Typography>
                        <Typography
                            variant="h5"
                            fontWeight={700}
                            color={isHighFailure ? 'error' : 'text.primary'}
                        >
                            {formatPercent(failureRate)}
                        </Typography>
                    </Box>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Failures</Typography>
                        <Typography variant="h5" fontWeight={700}>{failures}</Typography>
                    </Box>
                </Box>

                {isHighFailure && (
                    <Alert severity="warning" sx={{ mb: 1 }}>
                        High failure rate detected ({formatPercent(failureRate)})
                    </Alert>
                )}

                {allItems.length > 0 ? (
                    <TableComponent items={allItems} />
                ) : (
                    <Typography variant="body2" color="text.secondary">No recent activity.</Typography>
                )}
            </CardContent>
        </Card>
    );
};

export const Monitoring = () => {
    const { token } = useAuth();
    const [sms, setSms] = useState(null);
    const [voice, setVoice] = useState(null);
    const [push, setPush] = useState(null);
    const [smsError, setSmsError] = useState(null);
    const [voiceError, setVoiceError] = useState(null);
    const [pushError, setPushError] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) return;
        setLoading(true);

        Promise.all([
            getSmsMonitoring(token),
            getVoiceMonitoring(token),
            getPushMonitoring(token),
        ]).then(([smsData, voiceData, pushData]) => {
            if (smsData?.error) setSmsError(smsData.error);
            else setSms(smsData);

            if (voiceData?.error) setVoiceError(voiceData.error);
            else setVoice(voiceData);

            if (pushData?.error) setPushError(pushData.error);
            else setPush(pushData);

            setLoading(false);
        });
    }, [token]);

    return (
        <div className={styles.container}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
                Notification Monitoring
            </Typography>

            <div className={styles.panels}>
                <ChannelPanel
                    title="SMS"
                    data={sms}
                    error={smsError}
                    loading={loading}
                    TableComponent={SmsTable}
                />
                <ChannelPanel
                    title="Voice"
                    data={voice}
                    error={voiceError}
                    loading={loading}
                    TableComponent={VoiceTable}
                />
                <ChannelPanel
                    title="Push"
                    data={push}
                    error={pushError}
                    loading={loading}
                    TableComponent={PushTable}
                />
            </div>
        </div>
    );
};
