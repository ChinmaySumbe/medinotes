
export interface Patient {
    id: string;
    patient_id: string;
    first_name: string;
    last_name: string;
    dob: string;
}

export interface Visit {
    id: string;
    patient_id: string;
    doctor_id: string;
    started_at: string;
    ended_at?: string;
    audio_path?: string;
    transcript?: string;
    summary?: string;
    soap?: SOAPNote;
    entities?: Entities;
}

export interface VisitSummary {
    id: string;
    started_at: string;
    doctor_id: string;
}

export interface SOAPNote {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
}

export interface Entities {
    medications: string[];
    allergies: string[];
    conditions: string[];
}

export interface SummaryResponse {
    summaryText: string;
    soap: SOAPNote;
    entities: Entities;
}
