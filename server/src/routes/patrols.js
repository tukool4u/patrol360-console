import { Router } from 'express';
import { patrolController } from '../controllers/patrols.js';
import { adoption } from '../controllers/adoption.js';

const router = Router();

router.get('/', (req, res) => patrolController.list(req, res));
router.post('/', (req, res) => patrolController.create(req, res));
router.get('/:id', (req, res) => patrolController.get(req, res));
router.put('/:id', (req, res) => patrolController.update(req, res));
router.post('/:id/suspend', (req, res) => patrolController.suspend(req, res));
router.post('/:id/activate', (req, res) => patrolController.activate(req, res));
router.post('/:id/extend', (req, res) => patrolController.extendTrial(req, res));
router.get('/:id/adoption', (req, res) => adoption.patrolAdoption(req, res));

export default router;
