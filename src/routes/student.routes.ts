import { Router } from 'express';
import { authenticateToken, requireStudent } from '../middleware/auth';
import { getMySubmissions, getMySubmission } from '../controllers/student.controller';

const router = Router();

router.use(authenticateToken, requireStudent);

/**
 * @swagger
 * /api/student/submissions:
 *   get:
 *     summary: Get all submissions for the authenticated student
 *     tags: [Student]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of student's submissions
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
 *                     properties:
 *                       id:
 *                         type: string
 *                       title:
 *                         type: string
 *                       description:
 *                         type: string
 *                       dueDate:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Unauthorized
 */
router.get('/submissions', getMySubmissions);

/**
 * @swagger
 * /api/student/submissions/{id}:
 *   get:
 *     summary: Get a specific submission by ID
 *     tags: [Student]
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 assignmentId:
 *                   type: string
 *                 text:
 *                   type: string
 *                 filePath:
 *                   type: string
 *                 submittedAt:
 *                   type: string
 *                   format: date-time
 *                 grade:
 *                   type: integer
 *                 feedback:
 *                   type: string
 *                 reviewed:
 *                   type: boolean
 *                 assignment:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     title:
 *                       type: string
 *                     description:
 *                       type: string
 *                     dueDate:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Submission not found
 */
router.get('/submissions/:id', getMySubmission);

export default router; 