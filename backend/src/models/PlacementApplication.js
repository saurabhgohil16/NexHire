const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
    'Interested',
    'Preparing',
    'Applied',
    'Online Assessment',
    'Technical Interview',
    'HR Interview',
    'Offer Received',
    'Selected',
    'Rejected',
    'Withdrawn',
];

const placementApplicationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyName: { type: String, required: true, trim: true },
    companySlug: { type: String, default: '', lowercase: true, trim: true },
    role: { type: String, required: true, trim: true },
    jobType: {
        type: String,
        enum: ['Full-time', 'Internship', 'Contract', 'Trainee'],
        default: 'Full-time',
    },
    status: {
        type: String,
        enum: APPLICATION_STATUSES,
        default: 'Interested',
        index: true,
    },
    location: { type: String, default: '', trim: true },
    appliedDate: { type: Date, default: null },
    deadline: { type: Date, default: null },
    jobDescription: { type: String, default: '' },
    applicationLink: { type: String, default: '', trim: true },
    source: { type: String, default: '', trim: true },
    notes: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

placementApplicationSchema.index({ userId: 1, updatedAt: -1 });
placementApplicationSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('PlacementApplication', placementApplicationSchema);
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
