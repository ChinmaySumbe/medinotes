import React, { useState, useCallback, useMemo } from 'react';
import { Patient, Visit } from './types.ts';
import LoginPage from './components/LoginPage.tsx';
import PatientHomePage from './components/PatientHomePage.tsx';
import VisitRecorderPage from './components/VisitRecorderPage.tsx';
import { Header } from './components/Header.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';

const AppContent: React.FC = () => {
    const { isLoggedIn } = useAuth();
    const [currentView, setCurrentView] = useState<'patientHome' | 'newVisit'>('patientHome');
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [activeVisit, setActiveVisit] = useState<Visit | null>(null);

    const handlePatientSelect = useCallback((patient: Patient) => {
        setSelectedPatient(patient);
        setCurrentView('patientHome');
    }, []);

    const handleStartNewVisit = useCallback((visit: Visit) => {
        setActiveVisit(visit);
        setCurrentView('newVisit');
    }, []);
    
    const handleEndVisit = useCallback(() => {
        setCurrentView('patientHome');
        setActiveVisit(null);
        // PatientHomePage will re-fetch data, so we don't need to pass it back
    }, []);

    const handleLogout = useCallback(() => {
        setSelectedPatient(null);
        setActiveVisit(null);
        setCurrentView('patientHome');
    }, []);

    const renderContent = () => {
        if (!isLoggedIn) {
            return <LoginPage />;
        }

        switch (currentView) {
            case 'newVisit':
                if (selectedPatient && activeVisit) {
                    return <VisitRecorderPage patient={selectedPatient} visit={activeVisit} onEndVisit={handleEndVisit} />;
                }
                // Fallback to patient home if data is missing
                setCurrentView('patientHome');
                return null;
            case 'patientHome':
            default:
                return <PatientHomePage 
                            selectedPatient={selectedPatient} 
                            onPatientSelect={handlePatientSelect} 
                            onStartNewVisit={handleStartNewVisit}
                        />;
        }
    };
    
    return (
        <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
            <Header showLogout={isLoggedIn} onLogout={handleLogout} />
            <main className="p-4 sm:p-6 md:p-8">
                {renderContent()}
            </main>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;