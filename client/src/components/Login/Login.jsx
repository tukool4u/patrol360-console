import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    signInWithEmailAndPassword,
    getMultiFactorResolver,
    TotpMultiFactorGenerator
} from 'firebase/auth';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import { useAuth } from '../../AuthContext.jsx';
import { auth } from '../../firebase.js';
import styles from './Login.module.css';

export const Login = () => {
    const { currentUser, claims, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [mfaResolver, setMfaResolver] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Already authenticated — redirect
    if (!authLoading && currentUser && claims?.superAdmin) {
        navigate('/dashboard', { replace: true });
        return null;
    }

    const handleSignIn = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );
            navigate('/dashboard', { replace: true });
        } catch (err) {
            if (err.code === 'auth/multi-factor-auth-required') {
                const resolver = getMultiFactorResolver(
                    auth,
                    err
                );
                setMfaResolver(resolver);
            } else {
                setError('Authentication failed.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleMfa = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const totpHint = mfaResolver.hints.find(
                (hint) => hint.factorId === TotpMultiFactorGenerator.FACTOR_ID
            );

            if (!totpHint) {
                setError('No TOTP factor enrolled.');
                setLoading(false);
                return;
            }

            const assertion = TotpMultiFactorGenerator.assertionForSignIn(
                totpHint.uid,
                totpCode
            );

            await mfaResolver.resolveSignIn(assertion);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setError('Invalid verification code.');
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return (
            <Box className={styles.container}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box className={styles.container}>
            <Card sx={{ maxWidth: 400, width: '100%' }}>
                <CardContent>
                    <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>
                        P360 Console
                    </Typography>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    {!mfaResolver ? (
                        <form onSubmit={handleSignIn}>
                            <TextField
                                fullWidth label="Email" type="email"
                                value={email} onChange={(e) => setEmail(e.target.value)}
                                required sx={{ mb: 2 }}
                            />
                            <TextField
                                fullWidth label="Password" type="password"
                                value={password} onChange={(e) => setPassword(e.target.value)}
                                required sx={{ mb: 3 }}
                            />
                            <Button fullWidth variant="contained" type="submit" disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Sign In'}
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={handleMfa}>
                            <Typography variant="body2" sx={{ mb: 2, textAlign: 'center' }}>
                                Enter your authenticator code
                            </Typography>
                            <TextField
                                fullWidth label="TOTP Code" type="text"
                                value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
                                required autoFocus inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                                sx={{ mb: 3 }}
                            />
                            <Button fullWidth variant="contained" type="submit" disabled={loading}>
                                {loading ? <CircularProgress size={24} /> : 'Verify'}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
        </Box>
    );
};
