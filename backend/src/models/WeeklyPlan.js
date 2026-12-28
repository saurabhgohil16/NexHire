const mongoose = require('mongoose');

const weeklyTaskSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 200 },
        description: { type: String, default: '', trim: true, maxlength: 400 },
        module: {
            type: String,
            enum: [
                'Interview Studio',
                'Coding Arena',
                'Aptitude',
                'Knowledge Hub',
                'Resume Analyzer',
                'Company Prep',
                'Placement Tracker',
            ],
            required: true,
        },
        topic: { type: String, default: '', trim: true, maxlength: 100 },
        priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
        targetRoute: { type: String, default: '/dashboard', trim: true },
        estimatedMinutes: { type: Number, default: 30, min: 5, max: 240 },
        dayLabel: { type: String, default: 'Any day', trim: true },
        completed: { type: Boolean, default: false },
        completedAt: { type: Date, default: null },
        note: { type: String, default: '', trim: true, maxlength: 300 },
    },
    { _id: true }
);

const weeklyPlanSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weekStart: { type: String, required: true, trim: true }, // YYYY-MM-DD (Monday UTC)
    focusSummary: { type: String, default: '', maxlength: 600 },
    source: { type: String, enum: ['ai', 'analytics_fallback'], default: 'analytics_fallback' },
    providerUsed: { type: String, enum: ['gemini', 'openai', ''], default: '' },
    tasks: [weeklyTaskSchema],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

weeklyPlanSchema.index({ userId: 1, weekStart: -1 });

module.exports = mongoose.model('WeeklyPlan', weeklyPlanSchema);
