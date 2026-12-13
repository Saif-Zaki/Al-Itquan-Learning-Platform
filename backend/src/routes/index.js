import { Router } from 'express';
import academic from './academic.routes.js';
import auth from './auth.routes.js';
import courses from './courses.routes.js';
import lectures from './lectures.routes.js';
import materials from './materials.routes.js';
import notifications from './notifications.routes.js';
import schedules from './schedules.routes.js';
import users from './users.routes.js';

/** Mounted at /api/v1 by app.js */
const router = Router();
router.use('/auth', auth);
router.use('/users', users);
router.use('/courses', courses);
router.use('/schedules', schedules);
router.use('/lectures', lectures);
router.use('/materials', materials);
router.use('/academic', academic);
router.use('/notifications', notifications);

export default router;
