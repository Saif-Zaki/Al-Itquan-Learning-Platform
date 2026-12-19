import { Router } from 'express';
import { z } from 'zod';
import { COURSE_CATEGORIES } from '../constants/enums.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/courses.controller.js';
import { boolish, idParam, objectId, paging, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

const capacity = z.coerce.number().int().min(1).max(10000);
const groupBody = z.object({ groupName: str(1, 80), maxStudents: capacity });
const courseBody = z.object({
  title: str(2, 150),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(COURSE_CATEGORIES).optional(),
  totalCapacity: capacity,
  semester: str(1, 50),
  branch: objectId.nullable().optional(),
  groups: z.array(groupBody).max(50).optional(),
});

// FR-10: students/sheikhs see their courses, parents pass ?studentId=, admin sees all
router.get(
  '/',
  validate({ query: z.object({ semester: z.string().trim().optional(), category: z.enum(COURSE_CATEGORIES).optional(), branch: objectId.optional(), isActive: boolish.optional(), search: z.string().trim().max(100).optional(), studentId: objectId.optional(), ...paging }) }),
  c.list,
);
router.post('/', authorize('Admin'), validate({ body: courseBody }), c.create);

// enrollment (FR-09)
router.post('/enrollments', authorize('Admin'), validate({ body: z.object({ studentId: objectId, classGroupId: objectId }) }), c.enroll);
router.delete('/enrollments/:enrollmentId', authorize('Admin'), validate({ params: idParam('enrollmentId') }), c.unenroll);
router.patch('/enrollments/:enrollmentId', authorize('Admin'), validate({ params: idParam('enrollmentId'), body: z.object({ classGroupId: objectId }) }), c.moveEnrollment);

// class groups
router.patch(
  '/groups/:groupId',
  authorize('Admin'),
  validate({ params: idParam('groupId'), body: z.object({ groupName: str(1, 80).optional(), maxStudents: capacity.optional(), isActive: z.boolean().optional(), sheikhId: objectId.nullable().optional() }) }),
  c.updateGroup,
);
router.delete('/groups/:groupId', authorize('Admin'), validate({ params: idParam('groupId') }), c.removeGroup);
router.get('/groups/:groupId/students', authorize('Admin', 'Sheikh'), validate({ params: idParam('groupId') }), c.groupStudents); // FR-11

router.get('/:courseId', validate({ params: idParam('courseId') }), c.details);
router.patch(
  '/:courseId',
  authorize('Admin'),
  validate({ params: idParam('courseId'), body: courseBody.omit({ groups: true }).partial().extend({ isActive: z.boolean().optional() }) }),
  c.update,
);
router.delete('/:courseId', authorize('Admin'), validate({ params: idParam('courseId') }), c.remove);
router.get('/:courseId/groups', validate({ params: idParam('courseId') }), c.listGroups);
router.post('/:courseId/groups', authorize('Admin'), validate({ params: idParam('courseId'), body: groupBody }), c.createGroup);

// FR-08: sheikh assignment
router.post(
  '/:courseId/sheikhs',
  authorize('Admin'),
  validate({ params: idParam('courseId'), body: z.object({ sheikhId: objectId, groupIds: z.array(objectId).optional() }) }),
  c.assignSheikh,
);
router.delete('/:courseId/sheikhs/:sheikhId', authorize('Admin'), validate({ params: z.object({ courseId: objectId, sheikhId: objectId }) }), c.unassignSheikh);

export default router;
