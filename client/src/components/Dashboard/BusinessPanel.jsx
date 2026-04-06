import { useNavigate } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import AddIcon from '@mui/icons-material/Add';
import ListAltIcon from '@mui/icons-material/ListAlt';
import SearchIcon from '@mui/icons-material/Search';

const daysChipColor = (daysLeft) => {
    if (daysLeft <= 3) return 'error';
    if (daysLeft <= 7) return 'warning';
    return 'default';
};

const pulsingStyle = {
    '@keyframes pulse': {
        '0%': { opacity: 1 },
        '50%': { opacity: 0.5 },
        '100%': { opacity: 1 },
    },
    animation: 'pulse 2s infinite',
};

export const BusinessPanel = ({ business }) => {
    const navigate = useNavigate();
    const { counts, total, expiringTrials, expiredTrials } = business;

    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                    Business Overview
                </Typography>

                {expiredTrials?.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2, ...pulsingStyle }}>
                        {expiredTrials.length} trial{expiredTrials.length > 1 ? 's have' : ' has'} expired and
                        {expiredTrials.length > 1 ? ' need' : ' needs'} attention.
                    </Alert>
                )}

                {/* Status counts */}
                <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" fontWeight={800} color="success.main">
                            {counts?.active ?? 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">Active</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" fontWeight={800} color="warning.main">
                            {counts?.trial ?? 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">Trial</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" fontWeight={800} color="error.main">
                            {counts?.suspended ?? 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">Suspended</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h3" fontWeight={800} color="text.primary">
                            {total ?? 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">Total</Typography>
                    </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Expiring trials */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    Expiring Trials ({expiringTrials?.length ?? 0})
                </Typography>
                {expiringTrials?.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        No trials expiring in the next 14 days.
                    </Typography>
                ) : (
                    <List dense disablePadding sx={{ mb: 2 }}>
                        {expiringTrials.map((patrol) => (
                            <ListItem
                                key={patrol.id}
                                button
                                onClick={() => navigate(`/patrols/${patrol.id}`)}
                                sx={{ px: 0, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                            >
                                <ListItemText
                                    primary={patrol.name}
                                    secondary={patrol.region || '—'}
                                />
                                <ListItemSecondaryAction>
                                    <Chip
                                        label={`${patrol.daysLeft}d left`}
                                        color={daysChipColor(patrol.daysLeft)}
                                        size="small"
                                        variant="outlined"
                                    />
                                </ListItemSecondaryAction>
                            </ListItem>
                        ))}
                    </List>
                )}

                {/* Expired trials */}
                {expiredTrials?.length > 0 && (
                    <>
                        <Typography variant="subtitle2" fontWeight={600} color="error.main" sx={{ mb: 1 }}>
                            Expired Trials ({expiredTrials.length})
                        </Typography>
                        <List dense disablePadding sx={{ mb: 2 }}>
                            {expiredTrials.map((patrol) => (
                                <ListItem
                                    key={patrol.id}
                                    button
                                    onClick={() => navigate(`/patrols/${patrol.id}`)}
                                    sx={{ px: 0, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                                >
                                    <ListItemText
                                        primary={patrol.name}
                                        secondary={patrol.region || '—'}
                                        primaryTypographyProps={{ color: 'error.main' }}
                                    />
                                    <ListItemSecondaryAction>
                                        <Chip
                                            label={`${Math.abs(patrol.daysLeft)}d overdue`}
                                            color="error"
                                            size="small"
                                        />
                                    </ListItemSecondaryAction>
                                </ListItem>
                            ))}
                        </List>
                    </>
                )}

                <Divider sx={{ my: 2 }} />

                {/* Quick actions */}
                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                    Quick Actions
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button
                        variant="contained"
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/patrols/new')}
                    >
                        Create Patrol
                    </Button>
                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<ListAltIcon />}
                        onClick={() => navigate('/patrols')}
                    >
                        View All
                    </Button>
                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<SearchIcon />}
                        onClick={() => navigate('/patrollers')}
                    >
                        Search Patrollers
                    </Button>
                </Box>
            </CardContent>
        </Card>
    );
};
