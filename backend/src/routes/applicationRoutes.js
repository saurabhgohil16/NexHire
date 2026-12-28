const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
    getDashboard,
    getApplications,
    createApplication,
    getApplicationById,
    updateApplication,
    deleteApplication,
    addRound,
    updateRound,
    deleteRound,
    getReminders,
    createReminder,
    toggleReminder,
    deleteReminder,
    getCalendarEvents,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { APPLICATION_STATUSES } = require('../models/PlacementApplication');

router.get('/dashboard', protect, getDashboard);
router.get('/reminders/all', protect, getReminders);
router.post(
    '/reminders',
    protect,
    [
        body('title').trim().notEmpty().withMessage('Reminder title is required'),
        body('dueAt').isISO8601().withMessage('Valid due date is required'),
    ],
    handleValidationErrors,
    createReminder
);
router.patch('/reminders/:reminderId/toggle', protect, toggleReminder);
router.delete('/reminders/:reminderId', protect, deleteReminder);
router.get('/calendar/events', protect, getCalendarEvents);

router.get('/', protect, getApplications);
router.post(
    '/',
    protect,
    [
        body('companyName').trim().notEmpty().withMessage('Company name is required'),
        body('role').trim().notEmpty().withMessage('Role is required'),
        body('status').optional().isIn(APPLICATION_STATUSES).withMessage('Invalid status'),
    ],
    handleValidationErrors,
    createApplication
);

router.get('/:id', protect, getApplicationById);
router.put('/:id', protect, updateApplication);
router.delete('/:id', protect, deleteApplication);

router.post('/:id/rounds', protect, addRound);
router.put('/:id/rounds/:roundId', protect, updateRound);
router.delete('/:id/rounds/:roundId', protect, deleteRound);

module.exports = router;
