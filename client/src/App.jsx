import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import theme from './theme.js';
import { useAuth } from './AuthContext.jsx';
import { ProtectedRoutes } from './ProtectedRoutes.jsx';
import { ActionBar } from './components/Layout/ActionBar.jsx';
import { Footer } from './components/Layout/Footer.jsx';
import { Login } from './components/Login/Login.jsx';
import { Dashboard } from './components/Dashboard/Dashboard.jsx';
import { Patrols } from './components/Patrols/Patrols.jsx';
import { PatrolDetail } from './components/Patrols/PatrolDetail.jsx';
import { PatrolForm } from './components/Patrols/PatrolForm.jsx';
import { AdoptionOverview } from './components/Adoption/AdoptionOverview.jsx';
import { AdoptionDetail } from './components/Adoption/AdoptionDetail.jsx';
import { PatrollerSearch } from './components/Patrollers/PatrollerSearch.jsx';
import { PatrollerDetail } from './components/Patrollers/PatrollerDetail.jsx';
import { Monitoring } from './components/Monitoring/Monitoring.jsx';

const App = () => {
    const { currentUser, signOutUser } = useAuth();

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <BrowserRouter>
                {currentUser && <ActionBar onLogOut={signOutUser} />}
                <Box component="main" sx={{ flexGrow: 1, p: 2 }}>
                    <Routes>
                        <Route path="/" element={<Login />} />
                        <Route element={<ProtectedRoutes />}>
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/patrols" element={<Patrols />} />
                            <Route path="/patrols/new" element={<PatrolForm />} />
                            <Route path="/patrols/edit/:id" element={<PatrolForm />} />
                            <Route path="/patrols/:id" element={<PatrolDetail />} />
                            <Route path="/adoption" element={<AdoptionOverview />} />
                            <Route path="/adoption/:id" element={<AdoptionDetail />} />
                            <Route path="/patrollers" element={<PatrollerSearch />} />
                            <Route path="/patrollers/:uid" element={<PatrollerDetail />} />
                            <Route path="/monitoring" element={<Monitoring />} />
                        </Route>
                        <Route path="*" element={<Login />} />
                    </Routes>
                </Box>
                <Footer />
            </BrowserRouter>
        </ThemeProvider>
    );
};

export default App;
