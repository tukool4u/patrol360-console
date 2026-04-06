import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';

const levelColor = (level) => {
    if (level === 'critical') return 'error';
    if (level === 'warning') return 'warning';
    if (level === 'unknown') return 'inherit';
    return 'success';
};

const levelTextColor = (level) => {
    if (level === 'critical') return 'error.main';
    if (level === 'warning') return 'warning.main';
    if (level === 'unknown') return 'text.secondary';
    return 'success.main';
};

const pct = (val) => `${(val * 100).toFixed(1)}%`;

export const HealthPanel = ({ health }) => {
    const { firestore, twilio, push, newrelic } = health;

    const errorRateVal = newrelic?.errorRate?.results?.[0]?.['percentage(count(*), WHERE error IS true)'];
    const errorRateStr = errorRateVal != null ? `${errorRateVal.toFixed(2)}%` : 'N/A';

    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                    System Health
                </Typography>

                {firestore?.level === 'critical' && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        Firestore usage is critical — approaching Spark plan limits.
                    </Alert>
                )}

                {/* Firestore */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    Firestore (today)
                </Typography>
                <Box sx={{ mb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">Reads</Typography>
                        <Typography variant="body2" color={levelTextColor(firestore?.level)}>
                            {firestore ? `${firestore.today.reads.toLocaleString()} / ${firestore.readLimit.toLocaleString()} (${pct(firestore.readPercent)})` : 'N/A'}
                        </Typography>
                    </Box>
                    <LinearProgress
                        variant="determinate"
                        value={Math.min((firestore?.readPercent ?? 0) * 100, 100)}
                        color={levelColor(firestore?.level)}
                        sx={{ height: 8, borderRadius: 4 }}
                    />
                </Box>
                <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">Writes</Typography>
                        <Typography variant="body2" color={levelTextColor(firestore?.level)}>
                            {firestore ? `${firestore.today.writes.toLocaleString()} / ${firestore.writeLimit.toLocaleString()} (${pct(firestore.writePercent)})` : 'N/A'}
                        </Typography>
                    </Box>
                    <LinearProgress
                        variant="determinate"
                        value={Math.min((firestore?.writePercent ?? 0) * 100, 100)}
                        color={levelColor(firestore?.level)}
                        sx={{ height: 8, borderRadius: 4 }}
                    />
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Twilio */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    Twilio Balance
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
                    <Typography
                        variant="h4"
                        fontWeight={700}
                        color={levelTextColor(twilio?.level)}
                    >
                        {twilio?.balance != null
                            ? `$${parseFloat(twilio.balance).toFixed(2)}`
                            : 'N/A'}
                    </Typography>
                    {twilio?.currency && (
                        <Typography variant="body2" color="text.secondary">
                            {twilio.currency}
                        </Typography>
                    )}
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Push notifications */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    Push Notifications (7 days)
                </Typography>
                <Box sx={{ display: 'flex', gap: 3, mb: 2 }}>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Sent</Typography>
                        <Typography variant="h6" fontWeight={700}>{push?.total ?? 0}</Typography>
                    </Box>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Failures</Typography>
                        <Typography variant="h6" fontWeight={700} color={levelTextColor(push?.level)}>
                            {push?.failures ?? 0}
                        </Typography>
                    </Box>
                    <Box>
                        <Typography variant="body2" color="text.secondary">Failure Rate</Typography>
                        <Typography variant="h6" fontWeight={700} color={levelTextColor(push?.level)}>
                            {push ? pct(push.failureRate) : 'N/A'}
                        </Typography>
                    </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* API error rate */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    API Error Rate (24h)
                </Typography>
                <Typography variant="h6" fontWeight={700} color="text.primary">
                    {errorRateStr}
                </Typography>
            </CardContent>
        </Card>
    );
};
