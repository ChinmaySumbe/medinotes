
import type { Express } from 'express';
import { prisma } from './server';
import multer from 'multer';

const upload = multer({ dest: 'uploads/' }); // Configure storage as needed

export function registerRoutes(app: Express) {

    // --- Auth ---
    app.post('/api/login', (req, res) => {
        const { password } = req.body;
        // WARNING: This is insecure, for demo purposes only. Use a proper auth library in production.
        if (password === 'password') {
            res.status(200).json({ message: 'Login successful' });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    });

    // --- Patients ---
    app.get('/api/patients/search', async (req, res) => {
        const query = (req.query.q as string)?.toLowerCase();
        if (!query) {
            return res.json([]);
        }
        const patients = await prisma.patient.findMany({
            where: {
                OR: [
                    { first_name: { contains: query, mode: 'insensitive' } },
                    { last_name: { contains: query, mode: 'insensitive' } },
                    { patient_id: { contains: query, mode: 'insensitive' } },
                ],
            },
        });
        res.json(patients);
    });

    app.post('/api/patients', async (req, res) => {
        try {
            const { first_name, last_name, dob, patient_id } = req.body;
            const newPatient = await prisma.patient.create({
                data: {
                    first_name,
                    last_name,
                    dob: new Date(dob),
                    patient_id,
                },
            });
            res.status(201).json(newPatient);
        } catch (error) {
            res.status(500).json({ error: 'Failed to create patient' });
        }
    });

    // --- Visits ---
    app.get('/api/patients/:patientId/visits/last', async (req, res) => {
        const { patientId } = req.params;
        const lastVisit = await prisma.visit.findFirst({
            where: { patient_id: patientId },
            orderBy: { started_at: 'desc' },
        });
        res.json(lastVisit);
    });

    app.get('/api/patients/:patientId/history', async (req, res) => {
        const { patientId } = req.params;
        const history = await prisma.visit.findMany({
            where: { patient_id: patientId },
            orderBy: { started_at: 'desc' },
            select: { id: true, started_at: true, doctor_id: true },
        });
        res.json(history);
    });

    app.post('/api/patients/:patientId/visits', async (req, res) => {
        const { patientId } = req.params;
        const newVisit = await prisma.visit.create({
            data: {
                patient_id: patientId,
                doctor_id: 'doc1', // Hardcoded for demo
                started_at: new Date(),
            },
        });
        res.status(201).json(newVisit);
    });
    
    // --- Visit Processing ---
    // FIX: Removed explicit Request and Response types from the handler arguments to allow for correct type inference by Express, which resolves overload conflicts and issues with accessing properties like 'params' and 'status'.
    app.post('/api/visits/:visitId/audio', upload.single('audio'), async (req, res) => {
        const { visitId } = req.params;
        // FIX: Cast `req` to `any` to access the `file` property added by multer, as it's not present on the default Express Request type.
        if (!req.file) {
            return res.status(400).json({ error: 'No audio file uploaded.' });
        }
        await prisma.visit.update({
            where: { id: visitId },
            // FIX: Cast `req` to `any` to access the `file` property.
            data: { audio_path: req.file.path },
        });

        // In a real app, you would now trigger the transcription and summarization jobs.
        // For this demo, we'll just return success.
        res.status(200).json({ message: 'Audio uploaded successfully.' });
    });

    app.post('/api/visits/:visitId/transcribe', async (req, res) => {
        // This is a mock. A real implementation would call a transcription service.
        const transcript = "Patient: Hello doctor. I've been feeling quite tired lately... Doctor: I see...";
        await prisma.visit.update({
            where: { id: req.params.visitId },
            data: { transcript: transcript },
        });
        res.json({ transcript });
    });

    app.post('/api/visits/:visitId/summarize', async (req, res) => {
         // This is a mock. A real implementation would call a summarization service (like Gemini).
        const summaryResponse = {
            summaryText: "S: Patient complains of fatigue...",
            soap: {
                subjective: "Patient complains of persistent fatigue for two weeks.",
                objective: "Vitals stable, physical examination is normal.",
                assessment: "Fatigue.",
                plan: "Order CBC and TSH tests."
            },
            entities: {
                medications: [],
                allergies: [],
                conditions: ['Fatigue']
            }
        };
        res.json(summaryResponse);
    });

    app.put('/api/visits/:visitId/note', async (req, res) => {
        const { visitId } = req.params;
        const { summary, soap, entities } = req.body;
        await prisma.visit.update({
            where: { id: visitId },
            data: {
                summary: summary,
                subjective: soap.subjective,
                objective: soap.objective,
                assessment: soap.assessment,
                plan: soap.plan,
                medications: entities.medications,
                allergies: entities.allergies,
                conditions: entities.conditions,
                ended_at: new Date(),
            },
        });
        res.status(200).json({ message: 'Note saved' });
    });
}
