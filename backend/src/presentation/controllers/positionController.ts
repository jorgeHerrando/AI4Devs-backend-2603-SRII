import { Request, Response } from 'express';
import { getCandidatesForPosition } from '../../application/services/positionService';

export const getCandidatesForPositionHandler = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id) || id <= 0) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const candidates = await getCandidatesForPosition(id);
        if (candidates === null) {
            return res.status(404).json({ error: 'Position not found' });
        }

        res.json(candidates);
    } catch (error) {
        console.error('Error fetching candidates for position:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
