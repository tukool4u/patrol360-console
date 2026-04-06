import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { DateTime } from 'luxon';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import { useAuth } from '../../AuthContext.jsx';
import { getPatrol, updatePatrol, suspendPatrol, activatePatrol, extendTrial, syncHubspot } from '../../api.js';
import { StatusChip } from './StatusChip.jsx';

const DetailRow = ({ label, value }) => (
    <Box sx={{ mb: 1.5 }}>
        <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
        <Typography variant="body1">{value || '—'}</Typography>
    </Box>
);

export const PatrolDetail = () => {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();

    const [patrol, setPatrol] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState(null);
    const [extendOpen, setExtendOpen] = useState(false);
    const [newEndDate, setNewEndDate] = useState('');
    const [editOpen, setEditOpen] = useState(false);
    const [editForm, setEditForm] = useState({ name: '', region: '', division: '', adminEmail: '', planTier: 'starter' });

    useEffect(() => {
        if (!token) return;
        setLoading(true);
        setError(null);
        getPatrol(token, id).then((data) => {
            if (data.error) {
                setError(data.error === 'not-found' ? 'Patrol not found.' : data.error);
            } else {
                setPatrol(data);
            }
            setLoading(false);
        });
    }, [token, id]);

    const openEdit = () => {
        setEditForm({
            name: patrol.name || '',
            region: patrol.region || '',
            division: patrol.division || '',
            adminEmail: patrol.adminEmail || '',
            planTier: patrol.planTier || 'starter',
        });
        setEditOpen(true);
    };

    const handleEditSave = async () => {
        setActionLoading(true);
        setActionError(null);
        const res = await updatePatrol(token, id, editForm);
        if (res?.error) {
            setActionError(res.error);
        } else {
            setPatrol((p) => ({ ...p, ...editForm }));
            setEditOpen(false);
        }
        setActionLoading(false);
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSuspend = async () => {
        setActionLoading(true);
        setActionError(null);
        const res = await suspendPatrol(token, id);
        if (res.error) {
            setActionError(res.error);
        } else {
            setPatrol((p) => ({ ...p, status: 'suspended' }));
        }
        setActionLoading(false);
    };

    const handleActivate = async () => {
        setActionLoading(true);
        setActionError(null);
        const res = await activatePatrol(token, id);
        if (res.error) {
            setActionError(res.error);
        } else {
            setPatrol((p) => ({ ...p, status: 'active' }));
        }
        setActionLoading(false);
    };

    const handleExtend = async () => {
        if (!newEndDate) return;
        setActionLoading(true);
        setActionError(null);
        const res = await extendTrial(token, id, newEndDate);
        if (res.error) {
            setActionError(res.error);
        } else {
            setPatrol((p) => ({ ...p, trialEndDate: newEndDate }));
            setExtendOpen(false);
            setNewEndDate('');
        }
        setActionLoading(false);
    };

    const handleHubspotSync = async () => {
        setActionLoading(true);
        setActionError(null);
        const res = await syncHubspot(token, id);
        if (res.error) {
            setActionError(res.error);
        }
        setActionLoading(false);
    };

    const formatDate = (iso) => {
        if (!iso) return '—';
        return DateTime.fromISO(iso).toLocaleString(DateTime.DATE_MED);
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return (
            <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4 }}>
                <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
                <Button onClick={() => navigate('/patrols')}>Back to Patrols</Button>
            </Box>
        );
    }

    return (
        <Box sx={{ maxWidth: 900, mx: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="h5" fontWeight={700}>{patrol.name}</Typography>
                    <StatusChip status={patrol.status} />
                </Box>
                <Button variant="outlined" onClick={() => navigate('/patrols')}>Back</Button>
            </Box>

            {actionError && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
                    {actionError}
                </Alert>
            )}

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>Details</Typography>
                    <Divider sx={{ mb: 2 }} />
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <DetailRow label="Region" value={patrol.region} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <DetailRow label="Division" value={patrol.division} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <DetailRow label="Plan Tier" value={patrol.planTier} />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                            <DetailRow label="Admin Email" value={patrol.adminEmail} />
                        </Grid>
                        {patrol.status === 'trial' && (
                            <>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <DetailRow label="Trial Start" value={formatDate(patrol.trialStartDate)} />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <DetailRow label="Trial End" value={formatDate(patrol.trialEndDate)} />
                                </Grid>
                            </>
                        )}
                    </Grid>
                </CardContent>
            </Card>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button variant="contained" onClick={openEdit} disabled={actionLoading}>
                    Edit
                </Button>
                <Button variant="outlined" component={Link} to={`/adoption/${id}`} disabled={actionLoading}>
                    Adoption
                </Button>
                <Button variant="outlined" onClick={handleHubspotSync} disabled={actionLoading}>
                    HubSpot Sync
                </Button>
                {patrol.status === 'trial' && (
                    <Button variant="outlined" onClick={() => setExtendOpen(true)} disabled={actionLoading}>
                        Extend Trial
                    </Button>
                )}
                {patrol.status === 'suspended' ? (
                    <Button variant="contained" color="success" onClick={handleActivate} disabled={actionLoading}>
                        Reactivate
                    </Button>
                ) : (
                    <Button variant="contained" color="error" onClick={handleSuspend} disabled={actionLoading || patrol.status === 'suspended'}>
                        Suspend
                    </Button>
                )}
            </Box>

            {/* Edit Dialog */}
            <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Edit Patrol</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
                    <TextField label="Patrol Name" name="name" value={editForm.name} onChange={handleEditChange} required fullWidth />
                    <TextField label="Region" name="region" value={editForm.region} onChange={handleEditChange} fullWidth />
                    <TextField label="Division" name="division" value={editForm.division} onChange={handleEditChange} fullWidth />
                    <TextField label="Admin Email" name="adminEmail" type="email" value={editForm.adminEmail} onChange={handleEditChange} required fullWidth />
                    <FormControl fullWidth>
                        <InputLabel>Plan Tier</InputLabel>
                        <Select name="planTier" value={editForm.planTier} label="Plan Tier" onChange={handleEditChange}>
                            <MenuItem value="starter">Starter</MenuItem>
                            <MenuItem value="full">Full</MenuItem>
                            <MenuItem value="plus">Plus</MenuItem>
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditOpen(false)} disabled={actionLoading}>Cancel</Button>
                    <Button variant="contained" onClick={handleEditSave} disabled={actionLoading || !editForm.name || !editForm.adminEmail}>
                        {actionLoading ? <CircularProgress size={18} /> : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Extend Trial Dialog */}
            <Dialog open={extendOpen} onClose={() => setExtendOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Extend Trial</DialogTitle>
                <DialogContent>
                    <TextField
                        label="New End Date" type="date" fullWidth
                        value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)}
                        InputLabelProps={{ shrink: true }} sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setExtendOpen(false)} disabled={actionLoading}>Cancel</Button>
                    <Button variant="contained" onClick={handleExtend} disabled={actionLoading || !newEndDate}>
                        {actionLoading ? <CircularProgress size={18} /> : 'Extend'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};
