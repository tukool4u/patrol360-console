import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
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
import SearchIcon from '@mui/icons-material/Search';
import { useAuth } from '../../AuthContext.jsx';
import { searchPatrollers } from '../../api.js';
import styles from './Patrollers.module.css';

export const PatrollerSearch = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (query.trim().length < 2) return;
        setLoading(true);
        setError(null);
        const data = await searchPatrollers(token, query.trim());
        if (data?.error) {
            setError(data.error);
        } else {
            setResults(data.patrollers || []);
        }
        setLoading(false);
    };

    return (
        <div className={styles.container}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
                Patroller Lookup
            </Typography>

            <form onSubmit={handleSearch}>
                <div className={styles.searchBar}>
                    <TextField
                        size="small"
                        label="Search by name or email"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        sx={{ flexGrow: 1 }}
                        inputProps={{ minLength: 2 }}
                    />
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={loading || query.trim().length < 2}
                        startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
                    >
                        Search
                    </Button>
                </div>
            </form>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    Search failed: {error}
                </Alert>
            )}

            {results !== null && !loading && (
                <>
                    {results.length === 0 ? (
                        <Alert severity="info">No patrollers found matching &ldquo;{query}&rdquo;.</Alert>
                    ) : (
                        <TableContainer component={Paper}>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell><strong>Name</strong></TableCell>
                                        <TableCell><strong>Email</strong></TableCell>
                                        <TableCell><strong>Patrol</strong></TableCell>
                                        <TableCell><strong>Role</strong></TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {results.map((p) => (
                                        <TableRow
                                            key={`${p.uid}-${p.patrolId}`}
                                            hover
                                            sx={{ cursor: 'pointer' }}
                                            onClick={() => navigate(`/patrollers/${p.uid}`)}
                                        >
                                            <TableCell>{p.firstName} {p.lastName}</TableCell>
                                            <TableCell>{p.email}</TableCell>
                                            <TableCell>{p.patrolName}</TableCell>
                                            <TableCell sx={{ textTransform: 'capitalize' }}>{p.role}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </>
            )}

            {results === null && !loading && !error && (
                <Box sx={{ color: 'text.secondary', mt: 2 }}>
                    Enter at least 2 characters to search.
                </Box>
            )}
        </div>
    );
};
