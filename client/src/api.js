const API = import.meta.env.VITE_API_ENDPOINT;

const headers = (token) => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
});

const request = async (method, path, token, body = null) => {
    const opts = { method, headers: headers(token) };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${API}${path}`, opts);
    if (res.status === 204) return {};
    if (res.status === 404) return { error: 'not-found', status: 404 };
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { error: data.error || 'request-failed', status: res.status };
    }
    return res.json();
};

// Patrols
export const getPatrols = async (token, filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const qs = params ? `?${params}` : '';
    const data = await request('GET', `/api/v1/patrols${qs}`, token);
    return data?.patrols ?? data;
};
export const getPatrol = async (token, id) => {
    const data = await request('GET', `/api/v1/patrols/${id}`, token);
    return data?.patrol ?? data;
};
export const createPatrol = async (token, body) => {
    const data = await request('POST', '/api/v1/patrols', token, body);
    return data?.patrol ?? data;
};
export const updatePatrol = (token, id, data) => request('PUT', `/api/v1/patrols/${id}`, token, data);
export const suspendPatrol = (token, id) => request('POST', `/api/v1/patrols/${id}/suspend`, token);
export const activatePatrol = (token, id) => request('POST', `/api/v1/patrols/${id}/activate`, token);
export const extendTrial = (token, id, newEndDate) => request('POST', `/api/v1/patrols/${id}/extend`, token, { newEndDate });

// Dashboard
export const getHealth = (token) => request('GET', '/api/v1/dashboard/health', token);
export const getBusiness = (token) => request('GET', '/api/v1/dashboard/business', token);

// Adoption
export const getAdoptionOverview = (token) => request('GET', '/api/v1/adoption/overview', token);
export const getPatrolAdoption = (token, id) => request('GET', `/api/v1/patrols/${id}/adoption`, token);

// Patrollers
export const searchPatrollers = (token, q) => request('GET', `/api/v1/patrollers/search?q=${encodeURIComponent(q)}`, token);
export const getPatroller = (token, uid) => request('GET', `/api/v1/patrollers/${uid}`, token);
export const updatePatroller = (token, uid, data) => request('PUT', `/api/v1/patrollers/${uid}`, token, data);

// Monitoring
export const getSmsMonitoring = (token) => request('GET', '/api/v1/monitoring/sms', token);
export const getVoiceMonitoring = (token) => request('GET', '/api/v1/monitoring/voice', token);
export const getPushMonitoring = (token) => request('GET', '/api/v1/monitoring/push', token);

// HubSpot
export const syncHubspot = (token, patrolId) => request('POST', `/api/v1/hubspot/sync/${patrolId}`, token);
