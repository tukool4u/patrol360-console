import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import { useAuth } from '../../AuthContext.jsx';
import { createPatrol, getPatrol, updatePatrol } from '../../api.js';

export const PatrolForm = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = !!id;

    const [form, setForm] = useState({
        name: '',
        region: '',
        division: '',
        adminEmail: '',
        planTier: 'starter',
    });
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!isEdit || !token || loaded) return;
        setFetching(true);
        let cancelled = false;
        const fetchPatrol = async () => {
            const data = await getPatrol(token, id);
            if (cancelled) return;
            if (data?.error) {
                setError(data.error);
            } else {
                setForm({
                    name: data.name || '',
                    region: data.region || '',
                    division: data.division || '',
                    adminEmail: data.adminEmail || '',
                    planTier: data.planTier || 'starter',
                });
                setLoaded(true);
            }
            setFetching(false);
        };
        fetchPatrol();
        return () => { cancelled = true; };
    }, [token, id, isEdit]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const res = isEdit
            ? await updatePatrol(token, id, form)
            : await createPatrol(token, form);

        if (res?.error) {
            setError(res.error);
            setLoading(false);
        } else {
            const targetId = isEdit ? id : res.id;
            navigate(targetId ? `/patrols/${targetId}` : '/patrols');
        }
    };

    if (fetching) return <CircularProgress />;

    return (
        <Box sx={{ maxWidth: 700, mx: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" fontWeight={700}>{isEdit ? 'Edit Patrol' : 'New Patrol'}</Typography>
                <Button variant="outlined" onClick={() => navigate(isEdit ? `/patrols/${id}` : '/patrols')} disabled={loading}>
                    Cancel
                </Button>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Card>
                <CardContent>
                    <Box component="form" onSubmit={handleSubmit}>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12 }}>
                                <TextField
                                    label="Patrol Name"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    fullWidth
                                    required
                                    disabled={loading}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label="Region"
                                    name="region"
                                    value={form.region}
                                    onChange={handleChange}
                                    fullWidth
                                    disabled={loading}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label="Division"
                                    name="division"
                                    value={form.division}
                                    onChange={handleChange}
                                    fullWidth
                                    disabled={loading}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label="Admin Email"
                                    name="adminEmail"
                                    type="email"
                                    value={form.adminEmail}
                                    onChange={handleChange}
                                    fullWidth
                                    required
                                    disabled={loading}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <FormControl fullWidth disabled={loading}>
                                    <InputLabel>Plan Tier</InputLabel>
                                    <Select
                                        name="planTier"
                                        value={form.planTier}
                                        label="Plan Tier"
                                        onChange={handleChange}
                                    >
                                        <MenuItem value="starter">Starter</MenuItem>
                                        <MenuItem value="full">Full</MenuItem>
                                        <MenuItem value="plus">Plus</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                                    <Button
                                        type="submit"
                                        variant="contained"
                                        disabled={loading}
                                        startIcon={loading ? <CircularProgress size={18} /> : null}
                                    >
                                        {loading ? (isEdit ? 'Saving...' : 'Creating...') : (isEdit ? 'Save' : 'Create Patrol')}
                                    </Button>
                                </Box>
                            </Grid>
                        </Grid>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
};
