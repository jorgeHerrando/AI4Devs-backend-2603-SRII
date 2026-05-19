import { Router } from 'express';
import { getCandidatesForPositionHandler } from '../presentation/controllers/positionController';

const router = Router();

router.get('/:id/candidates', getCandidatesForPositionHandler);

export default router;
