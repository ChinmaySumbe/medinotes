import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Patient, Visit, SummaryResponse } from '../types.ts';
import * as api from '../services/apiService.ts';
// FIX: Removed DocumentCheckIcon as it is not exported from icons.tsx and was unused.
import { MicrophoneIcon, StopIcon, ArrowPathIcon, CheckCircleIcon, PencilSquareIcon, CloudArrowUpIcon } from './icons.tsx';

interface VisitRecorderPageProps {
    patient: Patient;
    visit: Visit;
    onEndVisit: () => void;
}

type RecordingStatus = 'idle' | 'consent' | 'ready' | 'recording' | 'processing' | 'reviewing' | 'saving' | 'complete';
type ProcessingStep = 'uploading' | 'transcribing' | 'summarizing';

const ConsentModal: React.FC<{ onConsent: () => void }> = ({ onConsent }) => {
    const [doctorConsent, setDoctorConsent] = useState(false);
    const [patientConsent, setPatientConsent] = useState(false);
    const canProceed = doctorConsent && patientConsent;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-8 max-w-lg w-full">
                <h2 className="text-2xl font-bold mb-4">Recording Consent</h2>
                <p className="text-slate-600 mb-6">Both the doctor and patient must consent to recording this visit for transcription and summarization.</p>
                <div className="space-y-4">
                    <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={doctorConsent} onChange={() => setDoctorConsent(!doctorConsent)} className="h-6 w-6 text-blue-600 border-slate-300 rounded focus:ring-blue-500" />
                        <span className="ml-4 text-lg">Doctor Consents</span>
                    </label>
                    <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-slate-50">
                        <input type="checkbox" checked={patientConsent} onChange={() => setPatientConsent(!patientConsent)} className="h-6 w-6 text-blue-600 border-slate-300 rounded focus:ring-blue-500" />
                        <span className="ml-4 text-lg">Patient Consents</span>
                    </label>
                </div>
                <div className="mt-8 text-right">
                    <button onClick={onConsent} disabled={!canProceed} className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors">
                        Continue
                    </button>
                </div>
            </div>
        </div>
    );
};

const VisitRecorderPage: React.FC<VisitRecorderPageProps> = ({ patient, visit, onEndVisit }) => {
    const [status, setStatus] = useState<RecordingStatus>('consent');
    const [processingStep, setProcessingStep] = useState<ProcessingStep | null>(null);
    const [error, setError] = useState<string | null>(null);
    
    const [transcript, setTranscript] = useState<string>('');
    const [summary, setSummary] = useState<SummaryResponse | null>(null);
    const [editedSummary, setEditedSummary] = useState<string>('');

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    
    const [timer, setTimer] = useState(0);
    const timerIntervalRef = useRef<number | null>(null);

    const startTimer = () => {
        setTimer(0);
        timerIntervalRef.current = window.setInterval(() => {
            setTimer(prev => prev + 1);
        }, 1000);
    };

    const stopTimer = () => {
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    const handleStartRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            audioChunksRef.current = [];
            
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = handleRecordingStop;

            mediaRecorderRef.current.start();
            setStatus('recording');
            startTimer();
        } catch (err) {
            console.error("Error starting recording:", err);
            setError("Could not start recording. Please ensure microphone permissions are granted.");
            setStatus('ready');
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
             // onstop will trigger the next steps
        }
        stopTimer();
    };

    const handleRecordingStop = useCallback(async () => {
        setStatus('processing');
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

        try {
            setError(null);
            setProcessingStep('uploading');
            await api.uploadAudio(visit.id, audioBlob);
            
            setProcessingStep('transcribing');
            const transcriptionResult = await api.transcribeVisit(visit.id);
            setTranscript(transcriptionResult.transcript);

            setProcessingStep('summarizing');
            const summaryResult = await api.summarizeVisit(visit.id);
            setSummary(summaryResult);
            setEditedSummary(summaryResult.summaryText);
            
            setStatus('reviewing');
        } catch (err) {
            console.error("Processing failed:", err);
            setError("An error occurred while processing the audio. Please try again.");
            setStatus('ready');
        } finally {
            setProcessingStep(null);
        }
    }, [visit.id]);

    const handleSaveNote = async () => {
        if (!summary) return;
        setStatus('saving');
        try {
            await api.saveNote(visit.id, {
                summary: editedSummary,
                soap: summary.soap,
                entities: summary.entities,
            });
            setStatus('complete');
        } catch (err) {
            console.error("Failed to save note:", err);
            setError("Could not save the note. Please try again.");
            setStatus('reviewing');
        }
    };
    
    useEffect(() => {
        return () => { // Cleanup timer on unmount
            stopTimer();
        };
    }, []);

    const renderContent = () => {
        switch (status) {
            case 'consent':
                return <ConsentModal onConsent={() => setStatus('ready')} />;
            case 'ready':
            case 'recording':
                return (
                    <div className="text-center">
                        <h3 className="text-xl font-semibold mb-2">Recording for {patient.first_name} {patient.last_name}</h3>
                        <div className="my-8 p-10 bg-slate-200 rounded-full inline-block">
                             <div className="w-24 h-24 bg-red-500 rounded-full flex items-center justify-center text-white text-3xl font-mono shadow-lg">
                                {formatTime(timer)}
                            </div>
                        </div>
                        {status === 'ready' ? (
                            <button onClick={handleStartRecording} className="bg-red-600 text-white font-bold py-4 px-8 rounded-full hover:bg-red-700 flex items-center gap-3 mx-auto text-xl shadow-lg transition-transform hover:scale-105">
                                <MicrophoneIcon className="h-7 w-7" /> Record
                            </button>
                        ) : (
                            <button onClick={handleStopRecording} className="bg-slate-700 text-white font-bold py-4 px-8 rounded-full hover:bg-slate-800 flex items-center gap-3 mx-auto text-xl shadow-lg transition-transform hover:scale-105">
                                <StopIcon className="h-7 w-7" /> Stop
                            </button>
                        )}
                    </div>
                );
            case 'processing':
                return (
                    <div className="text-center">
                        <ArrowPathIcon className="animate-spin h-12 w-12 mx-auto text-blue-600" />
                        <h3 className="text-xl font-semibold mt-4">Processing Visit...</h3>
                        <p className="text-slate-500 capitalize">{processingStep}</p>
                    </div>
                );
            case 'reviewing':
            case 'saving':
                return (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">Visit Summary & Note</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white p-4 rounded-lg shadow-sm">
                                <h3 className="font-semibold mb-2 text-slate-700">Transcript</h3>
                                <div className="max-h-96 overflow-y-auto bg-slate-50 p-3 rounded-md text-sm text-slate-600">
                                    {transcript}
                                </div>
                            </div>
                            <div className="bg-white p-4 rounded-lg shadow-sm space-y-4">
                                <div>
                                    <h3 className="font-semibold mb-2 flex items-center text-slate-700"><PencilSquareIcon className="h-5 w-5 mr-2" /> Editable SOAP Note</h3>
                                    <textarea
                                        value={editedSummary}
                                        onChange={(e) => setEditedSummary(e.target.value)}
                                        rows={12}
                                        className="w-full p-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <button onClick={handleSaveNote} disabled={status === 'saving'} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center disabled:bg-green-300 transition-colors">
                                        {status === 'saving' && <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />}
                                        <CloudArrowUpIcon className="h-5 w-5 mr-2"/>
                                        Save Note
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'complete':
                return (
                    <div className="text-center max-w-lg mx-auto bg-white p-8 rounded-xl shadow-lg">
                        <CheckCircleIcon className="h-16 w-16 mx-auto text-green-500" />
                        <h2 className="text-2xl font-bold mt-4">Note Saved Successfully</h2>
                        <p className="text-slate-600 mt-2">The visit has been recorded and the note saved to the patient's record.</p>
                        <button onClick={onEndVisit} className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg">
                            Back to Patient Page
                        </button>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <div className="max-w-7xl mx-auto">
            {error && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4" role="alert">
                    <p className="font-bold">Error</p>
                    <p>{error}</p>
                </div>
            )}
            <div className="bg-slate-50 p-6 rounded-lg shadow-md min-h-[400px] flex items-center justify-center">
                {renderContent()}
            </div>
        </div>
    );
};

export default VisitRecorderPage;