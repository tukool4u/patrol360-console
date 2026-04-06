import { Router } from 'express';
import { adoption } from '../controllers/adoption.js';

const router = Router();

router.get('/overview', (req, res) => adoption.overview(req, res));
router.get('/:id', (req, res) => adoption.patrolAdoption(req, res));

export default router;
