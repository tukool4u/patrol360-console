import { Router } from 'express';
import { patrollers } from '../controllers/patrollers.js';

const router = Router();

router.get('/search', (req, res) => patrollers.search(req, res));
router.get('/:uid', (req, res) => patrollers.get(req, res));
router.put('/:uid', (req, res) => patrollers.update(req, res));
router.post('/:uid/remove', (req, res) => patrollers.removeFromPatrol(req, res));

export default router;
