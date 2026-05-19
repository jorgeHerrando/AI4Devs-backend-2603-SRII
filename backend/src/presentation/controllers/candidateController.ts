import { Request, Response } from 'express';
import { addCandidate, findCandidateById } from '../../application/services/candidateService';
import { updateCandidateInterviewStage } from '../../application/services/applicationService';
import { validateUpdateCandidateStageBody } from '../../application/stageValidator';

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStage = async (req: Request, res: Response) => {
    try {
        const candidateId = parseInt(req.params.id, 10);
        if (isNaN(candidateId) || candidateId <= 0) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        let input;
        try {
            input = validateUpdateCandidateStageBody(req.body);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Invalid request body';
            return res.status(400).json({ error: message });
        }

        const result = await updateCandidateInterviewStage(candidateId, input);

        if (result === 'CANDIDATE_NOT_FOUND') {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        if ('status' in result) {
            return res.status(result.status).json({ error: result.error });
        }

        res.json(result);
    } catch (error) {
        console.error('Error updating candidate stage:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export { addCandidate };