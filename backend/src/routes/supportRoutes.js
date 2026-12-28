const express = require('express');
const { body, param } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const { supportUpload } = require('../middleware/supportUpload');
const {
    getCategories,
    getArticles,
    getArticleBySlug,
    submitArticleFeedback,
    createTicket,
    getMyTickets,
    getTicketDetail,
    replyToTicket,
    closeMyTicket,
    downloadAttachment,
    getNotifications,
    markNotificationsRead,
} = require('../controllers/supportController');

const router = express.Router();

router.use(protect);

// Knowledge Base
router.get('/categories', getCategories);
router.get('/articles', getArticles);
router.get('/articles/:slug', getArticleBySlug);
router.post(
    '/articles/:id/feedback',
    [
        param('id').isMongoId().withMessage('Invalid article ID'),
        body('helpful').isBoolean().withMessage('helpful must be boolean'),
    ],
    handleValidationErrors,
    submitArticleFeedback
);

// Notifications (in-app)
router.get('/notifications', getNotifications);
router.patch('/notifications/read', markNotificationsRead);

// Support Tickets
router.get('/tickets', getMyTickets);
router.post('/tickets', supportUpload.array('attachments', 3), createTicket);
router.get(
    '/tickets/:id',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    getTicketDetail
);
router.post(
    '/tickets/:id/messages',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    supportUpload.array('attachments', 3),
    replyToTicket
);
router.patch(
    '/tickets/:id/close',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    closeMyTicket
);
router.get(
    '/tickets/:id/attachments/:storedName',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    downloadAttachment
);

module.exports = router;
