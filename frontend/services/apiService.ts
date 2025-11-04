import { Patient, Visit, VisitSummary, SummaryResponse, SOAPNote, Entities } from '../types.ts';

const API_BASE_URL = '/api'; // Using a relative path for the proxy

// Helper function to handle API responses
const handleResponse = async (response: Response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: `API Error: ${response.statusText}` }));
        throw new Error(error.error || `API Error: ${response.statusText}`);
    }
    // Handle cases with no JSON body
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.indexOf("application/json") !== -1) {
        return response.json();
    }
    return;
};

// --- API Functions ---

export const login = async (email: string, password: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
       throw new Error('Login failed');
    }
    // No body needed for successful login, just the 200 OK status
};

export const logout = (): void => {
    // In a real app with token-based auth, you'd call a logout endpoint.
    // For this simple version, we do nothing on the server.
    console.log('User logged out');
};

export const searchPatients = async (query: string): Promise<Patient[]> => {
    const response = await fetch(`${API_BASE_URL}/patients/search?q=${encodeURIComponent(query)}`);
    const patients = await handleResponse(response);
    // The backend sends ISODate strings, which need to be formatted for the input[type=date]
    return patients.map((p: Patient) => ({...p, dob: new Date(p.dob).toISOString().split('T')[0]}));
};

export const createPatient = async (patientData: Omit<Patient, 'id'>): Promise<Patient> => {
    const response = await fetch(`${API_BASE_URL}/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientData),
    });
    const patient = await handleResponse(response);
    return {...patient, dob: new Date(patient.dob).toISOString().split('T')[0]};
};

export const getLastVisit = async (patientId: string): Promise<Visit | null> => {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}/visits/last`);
    return handleResponse(response);
};

export const getVisitHistory = async (patientId: string): Promise<VisitSummary[]> => {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}/history`);
    return handleResponse(response);
};

export const createVisit = async (patientId: string, consent: { doctor: boolean, patient: boolean }): Promise<Visit> => {
    // Consent is handled on the client in this demo, so we don't send it.
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}/visits`, {
        method: 'POST',
    });
    return handleResponse(response);
};

export const uploadAudio = async (visitId: string, audioBlob: Blob): Promise<void> => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'visit_audio.webm');
    
    const response = await fetch(`${API_BASE_URL}/visits/${visitId}/audio`, {
        method: 'POST',
        body: formData,
    });
    await handleResponse(response);
};

export const transcribeVisit = async (visitId: string): Promise<{ transcript: string }> => {
    const response = await fetch(`${API_BASE_URL}/visits/${visitId}/transcribe`, {
        method: 'POST',
    });
    return handleResponse(response);
};

export const summarizeVisit = async (visitId: string): Promise<SummaryResponse> => {
    const response = await fetch(`${API_BASE_URL}/visits/${visitId}/summarize`, {
        method: 'POST',
    });
    return handleResponse(response);
};

export const saveNote = async (visitId: string, noteData: { summary: string; soap: SOAPNote; entities: Entities; }): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/visits/${visitId}/note`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(noteData),
    });
    await handleResponse(response);
};
