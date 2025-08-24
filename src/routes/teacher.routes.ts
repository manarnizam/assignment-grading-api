import { Router } from 'express';
import { authenticateToken, requireTeacher } from '../middleware/auth';
import { 
  getAllSubmissions, 
  getSubmission, 
  createAssignment, 
  getMyAssignments 
} from '../controllers/teacher.controller';

const router = Router();

router.use(authenticateToken, requireTeacher);

/**
 * @swagger
 * /api/teacher/submissions:
 *   get:
 *     summary: Get all submissions (teacher only)
 *     tags: [Teacher]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all submissions
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   assignmentId:
 *                     type: string
 *                   studentId:
 *                     type: string
 *                   text:
 *                     type: string
 *                   filePath:
 *                     type: string
 *                   submittedAt:
 *                     type: string
 *                     format: date-time
 *                   grade:
 *                     type: integer
 *                   feedback:
 *                     type: string
 *                   reviewed:
 *                     type: boolean
 *                   assignment:
 *                     type: object
 *                   student:
 *                     type: object
 *                   gradedBy:
 *                     type: object
 *       401:
 *         description: Unauthorized
 */
router.get('/submissions', getAllSubmissions);

/**
 * @swagger
 * /api/teacher/submissions/{id}:
 *   get:
 *     summary: Get a specific submission by ID (teacher only)
 *     tags: [Teacher]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Submission ID
 *     responses:
 *       200:
 *         description: Submission details
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Submission not found
 */
router.get('/submissions/:id', getSubmission);

/**
 * @swagger
 * /api/teacher/assignments:
 *   post:
 *     summary: Create a new assignment
 *     tags: [Teacher]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Assignment created successfully
 *       401:
 *         description: Unauthorized
 */
router.post('/assignments', createAssignment);

/**
 * @swagger
 * /api/teacher/assignments:
 *   get:
 *     summary: Get all assignments created by the teacher
 *     tags: [Teacher]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of teacher's assignments
 *       401:
 *         description: Unauthorized
 */
router.get('/assignments', getMyAssignments);

export default router; 