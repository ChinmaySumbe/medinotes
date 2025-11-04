import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Patient, Visit, VisitSummary } from '../types.ts';
import * as api from '../services/apiService.ts';
import { UserPlusIcon, MagnifyingGlassIcon, ArrowPathIcon, PlusIcon, UserCircleIcon, CalendarDaysIcon, DocumentTextIcon } from './icons.tsx';

interface PatientHomePageProps {
    selectedPatient: Patient | null;
    onPatientSelect: (patient: Patient) => void;
    onStartNewVisit: (visit: Visit) => void;
}

// Debounce hook
const useDebounce = <T,>(value: T, delay: number): T => {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
};

const PatientSearch: React.FC<{ onSelect: (patient: Patient) => void, onCreatingNew: () => void }> = ({ onSelect, onCreatingNew }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Patient[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const debouncedQuery = useDebounce(query, 300);

    useEffect(() => {
        if (debouncedQuery) {
            setIsLoading(true);
            api.searchPatients(debouncedQuery)
                .then(setResults)
                .finally(() => setIsLoading(false));
        } else {
            setResults([]);
        }
    }, [debouncedQuery]);

    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4 text-slate-700">Find or Create Patient</h2>
            <div className="flex gap-4">
                <div className="relative flex-grow">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name or patient ID..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full p-2 pl-10 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                    {isLoading && <ArrowPathIcon className="animate-spin h-5 w-5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />}
                </div>
                <button onClick={onCreatingNew} className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center gap-2 transition-colors">
                    <UserPlusIcon className="h-5 w-5" /> New Patient
                </button>
            </div>
            {results.length > 0 && (
                <ul className="mt-4 border-t border-slate-200">
                    {results.map(p => (
                        <li key={p.id} onClick={() => onSelect(p)} className="p-3 hover:bg-slate-100 cursor-pointer border-b border-slate-200">
                            {p.first_name} {p.last_name} ({p.patient_id})
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

const NewPatientForm: React.FC<{ onPatientCreated: (patient: Patient) => void, onCancel: () => void }> = ({ onPatientCreated, onCancel }) => {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [dob, setDob] = useState('');
    const [patientId, setPatientId] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            const newPatient = await api.createPatient({ first_name: firstName, last_name: lastName, dob, patient_id: patientId });
            onPatientCreated(newPatient);
        } catch (err) {
            setError('Failed to create patient.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md space-y-4">
             <h2 className="text-xl font-semibold text-slate-700">Create New Patient</h2>
            <div>
                <label className="block text-sm font-medium text-slate-600">First Name</label>
                <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md" />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-600">Last Name</label>
                <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md" />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-600">Date of Birth</label>
                <input type="date" value={dob} onChange={e => setDob(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md" />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-600">Patient ID</label>
                <input type="text" value={patientId} onChange={e => setPatientId(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md" />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-4">
                <button type="submit" disabled={isLoading} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-300 flex items-center justify-center">
                    {isLoading && <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />} Create
                </button>
                <button type="button" onClick={onCancel} className="bg-slate-200 text-slate-700 px-4 py-2 rounded-md hover:bg-slate-300">Cancel</button>
            </div>
        </form>
    );
};

const PatientDetail: React.FC<{ patient: Patient, onStartNewVisit: (visit: Visit) => void }> = ({ patient, onStartNewVisit }) => {
    const [lastVisit, setLastVisit] = useState<Visit | null>(null);
    const [visitHistory, setVisitHistory] = useState<VisitSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [lastVisitData, historyData] = await Promise.all([
                    api.getLastVisit(patient.id),
                    api.getVisitHistory(patient.id)
                ]);
                setLastVisit(lastVisitData);
                setVisitHistory(historyData);
            } catch (error) {
                console.error("Failed to fetch patient data", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [patient.id]);

    const handleStartVisit = async () => {
        const newVisit = await api.createVisit(patient.id, { doctor: false, patient: false }); // Consent handled in recorder
        onStartNewVisit(newVisit);
    };

    const patientAge = useMemo(() => {
        if (!patient.dob) return '';
        const birthDate = new Date(patient.dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    }, [patient.dob]);

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-blue-700">{patient.first_name} {patient.last_name}</h2>
                        <p className="text-slate-500">ID: {patient.patient_id} &middot; DOB: {patient.dob} ({patientAge} years)</p>
                    </div>
                    <button onClick={handleStartVisit} className="bg-blue-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-blue-700 flex items-center gap-2 transition-transform hover:scale-105 shadow-lg">
                        <PlusIcon className="h-6 w-6" /> Start New Visit
                    </button>
                </div>
            </div>

            {isLoading && <div className="text-center p-10"><ArrowPathIcon className="animate-spin h-8 w-8 text-slate-500 inline-block" /></div>}

            {!isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 bg-white p-6 rounded-lg shadow-md">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700"><DocumentTextIcon className="h-6 w-6" />Most Recent Summary</h3>
                        {lastVisit && lastVisit.summary ? (
                            <div className="prose prose-slate max-w-none">
                                <p className="text-sm text-slate-500 mb-2">Visit on: {new Date(lastVisit.started_at).toLocaleDateString()}</p>
                                <pre className="bg-slate-50 p-4 rounded-md whitespace-pre-wrap font-sans">{lastVisit.summary}</pre>
                            </div>
                        ) : (
                            <p className="text-slate-500">No previous summary available.</p>
                        )}
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700"><CalendarDaysIcon className="h-6 w-6" />Visit History</h3>
                        {visitHistory.length > 0 ? (
                            <ul className="space-y-3">
                                {visitHistory.map(v => (
                                    <li key={v.id} className="p-3 bg-slate-50 rounded-md text-sm">
                                        <p className="font-semibold">{new Date(v.started_at).toLocaleString()}</p>
                                        <p className="text-slate-600">Doctor ID: {v.doctor_id}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                             <p className="text-slate-500">No past visits recorded.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const PatientHomePage: React.FC<PatientHomePageProps> = ({ selectedPatient, onPatientSelect, onStartNewVisit }) => {
    const [isCreating, setIsCreating] = useState(false);

    const handlePatientCreated = (patient: Patient) => {
        onPatientSelect(patient);
        setIsCreating(false);
    };

    if (selectedPatient) {
        return (
            <div>
                <button onClick={() => onPatientSelect(null)} className="mb-4 text-blue-600 hover:underline">&larr; Back to Patient Search</button>
                <PatientDetail patient={selectedPatient} onStartNewVisit={onStartNewVisit} />
            </div>
        );
    }

    if (isCreating) {
        return <NewPatientForm onPatientCreated={handlePatientCreated} onCancel={() => setIsCreating(false)} />;
    }

    return <PatientSearch onSelect={onPatientSelect} onCreatingNew={() => setIsCreating(true)} />;
};

export default PatientHomePage;