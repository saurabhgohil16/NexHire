const express = require('express');
const { param } = require('express-validator');
const { protect, requireAdmin } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validate');
const {
    getAdminSupportOverview,
    listAdminTickets,
    updateAdminTicket,
    replyAdminTicket,
    listAdminArticles,
    createAdminArticle,
    updateAdminArticle,
    deleteAdminArticle,
} = require('../controllers/adminSupportController');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/overview', getAdminSupportOverview);
router.get('/tickets', listAdminTickets);
router.patch(
    '/tickets/:id',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    updateAdminTicket
);
router.post(
    '/tickets/:id/messages',
    [param('id').isMongoId().withMessage('Invalid ticket ID')],
    handleValidationErrors,
    replyAdminTicket
);

router.get('/articles', listAdminArticles);
router.post('/articles', createAdminArticle);
router.patch(
    '/articles/:id',
    [param('id').isMongoId().withMessage('Invalid article ID')],
    handleValidationErrors,
    updateAdminArticle
);
router.delete(
    '/articles/:id',
    [param('id').isMongoId().withMessage('Invalid article ID')],
    handleValidationErrors,
    deleteAdminArticle
);

module.exports = router;
