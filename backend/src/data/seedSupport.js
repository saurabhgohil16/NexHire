const HelpCategory = require('../models/HelpCategory');
const HelpArticle = require('../models/HelpArticle');

const HELP_CATEGORIES = [
    { slug: 'getting-started', name: 'Getting Started', description: 'First steps, workspace overview, and daily study workflow.', icon: 'Rocket', order: 1 },
    { slug: 'account-profile', name: 'Account & Profile', description: 'Sign-in, profile settings, themes, and personal API keys.', icon: 'User', order: 2 },
    { slug: 'ai-interview-studio', name: 'AI Interview Studio', description: 'Mock interviews, role setup, voice/speech controls, and feedback.', icon: 'Mic', order: 3 },
    { slug: 'coding-arena', name: 'Coding Arena', description: 'DSA problem library, workspace submissions, and progress tracking.', icon: 'Code2', order: 4 },
    { slug: 'aptitude-preparation', name: 'Aptitude Preparation', description: 'Timed tests, question navigation, review mode, and explanations.', icon: 'Brain', order: 5 },
    { slug: 'knowledge-hub', name: 'Technical Knowledge Hub', description: 'Structured CS guides, bookmarks, quizzes, and Preparation Hub.', icon: 'BookOpen', order: 6 },
    { slug: 'resume-analyzer', name: 'Resume Analyzer', description: 'PDF/DOCX uploads, scoring criteria, and JD matching.', icon: 'FileSearch', order: 7 },
    { slug: 'company-prep', name: 'Company Preparation Hub', description: 'Company directories, role question banks, and roadmaps.', icon: 'Building2', order: 8 },
    { slug: 'placement-tracker', name: 'Placement Tracker', description: 'Applications, Kanban pipeline, interview rounds, and reminders.', icon: 'Briefcase', order: 9 },
    { slug: 'student-analytics', name: 'Student Analytics', description: 'Readiness score, trends, and activity tracking across modules.', icon: 'BarChart2', order: 10 },
    { slug: 'technical-issues', name: 'Technical Issues', description: 'Troubleshooting connectivity, AI provider errors, and uploads.', icon: 'Wrench', order: 11 },
];

const HELP_ARTICLES = [
    {
        slug: 'getting-started-with-nexhire',
        categorySlug: 'getting-started',
        articleType: 'guide',
        isPopular: true,
        title: 'Getting started with your NexHire workspace',
        summary: 'A quick walkthrough of every active module available after you sign in.',
        tags: ['onboarding', 'dashboard', 'workspace'],
        content: `## Welcome to NexHire

NexHire brings your placement preparation into one connected workspace.

### Core Modules
- **Dashboard:** Shows your recent activity and shortcuts across active modules.
- **AI Interview Studio (\`/topics\`):** Configure role, interview type, difficulty, and question count for adaptive mock interviews.
- **Coding Arena (\`/coding\`):** Filter DSA problems by topic and difficulty, submit solutions, and review submission history.
- **Aptitude Practice (\`/aptitude\`):** Take timed tests with mark-for-review and instant score breakdowns after submission.
- **Knowledge Hub (\`/learn\`) & Preparation Hub (\`/prep-hub\`):** Study structured CS topics, bookmark resources, and track completion.
- **AI Engineering Bank (\`/ai-engineering\`):** Browse 628 curated questions across 14 AI engineering categories or launch offline flashcard practice sessions.
- **Resume Analyzer (\`/resume\`):** Upload a PDF or DOCX resume for structured scoring and optional job description matching.
- **Company Prep (\`/companies\`) & Placement Tracker (\`/tracker\`):** Track target companies, applications, rounds, and reminders.`,
    },
    {
        slug: 'managing-profile-and-api-keys',
        categorySlug: 'account-profile',
        articleType: 'guide',
        isPopular: true,
        title: 'Managing your profile, theme, and personal AI API keys',
        summary: 'Update your account preferences, toggle light/dark mode, and configure Gemini or OpenAI keys in Settings.',
        tags: ['settings', 'theme', 'api key', 'gemini', 'openai'],
        content: `## Settings Overview

Open **Settings** (\`/settings\`) from the sidebar to customize your account.

### Light & Dark Theme
Use the theme reveal toggle in the top bar or Settings to switch between light and dark mode. Your preference persists across refreshes.

### Personal AI API Keys
If the shared system AI provider is temporarily rate-limited or unavailable, you can save your own **Gemini** or **OpenAI** API key in **Settings**. Keys are stored encrypted on the backend and are never returned in plain text.`,
    },
    {
        slug: 'ai-interview-studio-setup',
        categorySlug: 'ai-interview-studio',
        articleType: 'guide',
        isPopular: true,
        title: 'How to configure and run an AI Mock Interview',
        summary: 'Select your role, format, difficulty, and question count before launching a live session.',
        tags: ['interview', 'mock', 'roles', 'difficulty'],
        content: `## Setting Up Your Interview

1. Navigate to **AI Interview Studio** (\`/topics\`).
2. Choose a target role (Frontend, Backend, Full Stack, Python, Java, Data Analyst, Data Scientist, AI/ML Engineer, or Custom Role).
3. Select the interview format (**Technical**, **HR**, **Behavioral**, or **Mixed**), difficulty (**Beginner**, **Intermediate**, or **Advanced**), and length (**5**, **10**, or **15** questions).
4. Start the session to answer step by step. Each AI question is highlighted in its own strip below any brief feedback.
5. After finishing, open **Interview History** (\`/history\`) or the session feedback view for your score breakdown.`,
    },
    {
        slug: 'ai-provider-unavailable-troubleshooting',
        categorySlug: 'technical-issues',
        articleType: 'troubleshooting',
        isPopular: true,
        title: 'Troubleshooting: "Failed to start interview session" or AI 503/429 errors',
        summary: 'What causes temporary AI provider errors and how to continue practicing immediately.',
        tags: ['503', '429', 'quota', 'gemini', 'openai', 'error'],
        content: `## Why This Happens

When you start a live AI interview or resume analysis, NexHire calls the configured AI provider (**Gemini** or **OpenAI**). If the provider returns:
- **503 Service Unavailable:** The upstream model is temporarily experiencing high demand. Wait a moment and retry.
- **429 Quota / Rate Limit:** The configured API key has reached its rate limit or credit balance.

### What You Can Do
1. Add your own Gemini or OpenAI API key in **Settings** (\`/settings\`).
2. Use NexHire's provider-independent modules while waiting: **Coding Arena**, **Aptitude Practice**, **Knowledge Hub**, **AI Engineering Practice** (\`/ai-engineering/practice\`), and **Placement Tracker**.`,
    },
    {
        slug: 'coding-arena-guide',
        categorySlug: 'coding-arena',
        articleType: 'guide',
        isPopular: false,
        title: 'Navigating the Coding Arena and tracking solved problems',
        summary: 'Filter problems by topic and difficulty, submit solutions, and review submission history.',
        tags: ['coding', 'dsa', 'submissions'],
        content: `## Using Coding Arena

- Visit **Coding Arena** (\`/coding\`) to browse problems organized by DSA topic and difficulty (**Easy**, **Medium**, **Hard**).
- Open any problem to read the prompt, write code, run tests, and save submissions.
- Review past attempts in **Coding Submissions** (\`/coding/submissions\`).`,
    },
    {
        slug: 'aptitude-tests-guide',
        categorySlug: 'aptitude-preparation',
        articleType: 'guide',
        isPopular: false,
        title: 'Taking timed Aptitude tests and reviewing explanations',
        summary: 'How the countdown timer, mark-for-review, and post-submission answer reveal work.',
        tags: ['aptitude', 'timer', 'mcq', 'review'],
        content: `## Aptitude Workflow

1. Open **Aptitude Practice** (\`/aptitude\`) to pick a topic or launch a timed mock test.
2. During the test, use the question palette to jump between questions or mark items for review.
3. Correct answers are never sent to the browser before submission. Once you submit (or the timer expires), you receive your score, accuracy, and explanations for every question.
4. Past attempts are available under **Aptitude History** (\`/aptitude/history\`).`,
    },
    {
        slug: 'knowledge-hub-and-prep-hub',
        categorySlug: 'knowledge-hub',
        articleType: 'guide',
        isPopular: false,
        title: 'Using Knowledge Hub, AI Engineering Bank, and Preparation Hub',
        summary: 'Bookmark topics, track checklist completion, and practice curated interview questions offline.',
        tags: ['knowledge hub', 'prep hub', 'ai engineering', 'bookmarks'],
        content: `## Three Learning Libraries

- **Knowledge Hub (\`/learn\`):** Structured guides with quizzes, bookmarks, and topic completion tracking.
- **AI Engineering Bank (\`/ai-engineering\`):** 628 curated questions across 14 categories (Apache 2.0) with offline flashcard practice at \`/ai-engineering/practice\`.
- **Preparation Hub (\`/prep-hub\`):** Unified hub combining AI & ML role Q&As, the CS Fundamentals roadmap (CC BY-SA 4.0), and deduplicated DSA problem references.`,
    },
    {
        slug: 'resume-analyzer-upload-rules',
        categorySlug: 'resume-analyzer',
        articleType: 'guide',
        isPopular: true,
        title: 'Supported file formats and tips for Resume Analyzer',
        summary: 'Upload PDF or DOCX resumes safely and match them against a target job description.',
        tags: ['resume', 'pdf', 'docx', 'ats'],
        content: `## Uploading Your Resume

- Supported formats: **PDF** and **DOCX**.
- Text-based resumes produce far more accurate extraction than scanned image PDFs.
- Optionally paste a job description to see matching skills, missing skills, and evidence-backed suggestions.
- Review previous reports anytime in **Resume History** (\`/resume/history\`).`,
    },
    {
        slug: 'company-preparation-hub-guide',
        categorySlug: 'company-prep',
        articleType: 'guide',
        isPopular: false,
        title: 'Preparing for target companies in Company Prep Hub',
        summary: 'Search companies, bookmark questions, and track your company preparation roadmap.',
        tags: ['companies', 'roadmap', 'questions'],
        content: `## Company Prep Features

Open **Company Prep** (\`/companies\`) to search placement companies, view interview process overviews, bookmark company-specific questions, and mark roadmap steps complete.`,
    },
    {
        slug: 'placement-tracker-pipeline',
        categorySlug: 'placement-tracker',
        articleType: 'guide',
        isPopular: false,
        title: 'Tracking applications, interview rounds, and reminders',
        summary: 'Manage your application lifecycle with the Kanban board, round notes, and deadline reminders.',
        tags: ['tracker', 'kanban', 'applications', 'reminders'],
        content: `## Placement Tracker

Use **Placement Tracker** (\`/tracker\`) to log job applications, move cards across pipeline stages, attach interview round feedback, and keep track of upcoming deadlines. Active reminders also appear in the top notification bell.`,
    },
    {
        slug: 'student-analytics-readiness',
        categorySlug: 'student-analytics',
        articleType: 'guide',
        isPopular: false,
        title: 'How Performance Analytics calculates your readiness insights',
        summary: 'All dashboard metrics reflect your actual stored activity across NexHire modules.',
        tags: ['analytics', 'progress', 'readiness'],
        content: `## Real Data Only

NexHire Analytics (\`/progress\`) aggregates your actual interview sessions, coding submissions, aptitude attempts, Knowledge Hub completions, resume analyses, and tracked applications. No placeholder or fabricated numbers are displayed.`,
    },
    {
        slug: 'faq-email-notifications',
        categorySlug: 'account-profile',
        articleType: 'faq',
        isPopular: false,
        title: 'FAQ: Do I receive email notifications for support tickets?',
        summary: 'Support notifications are currently delivered in-app only; external email delivery is not configured.',
        tags: ['faq', 'email', 'notifications', 'tickets'],
        content: `## In-App Support Notifications

Currently, NexHire **does not send external email notifications** because no SMTP/email provider is configured. All ticket creation confirmations, admin replies, status updates, and resolution alerts are delivered **in-app** inside **Help & Support → My Tickets** and the support notifications panel.`,
    },
    {
        slug: 'faq-support-ticket-attachments',
        categorySlug: 'technical-issues',
        articleType: 'faq',
        isPopular: false,
        title: 'FAQ: Which file types can I attach to a support ticket?',
        summary: 'Accepted attachment formats, file size limits, and how attachments are protected.',
        tags: ['faq', 'attachments', 'upload', 'security'],
        content: `## Attachment Rules

- Allowed types: **PNG**, **JPEG**, **WebP**, **PDF**, and **TXT**.
- Maximum size: **5 MB per file**, up to **3 files** per ticket or reply.
- Attachments are stored outside the public web root and can only be downloaded by the ticket owner or an authorized administrator.`,
    },
    {
        slug: 'faq-login-account-issues',
        categorySlug: 'account-profile',
        articleType: 'troubleshooting',
        isPopular: false,
        title: 'FAQ: What should I do if I cannot sign in or my account is deactivated?',
        summary: 'Steps to troubleshoot login errors or request account reactivation.',
        tags: ['login', 'auth', 'deactivated', 'password'],
        content: `## Sign-In Troubleshooting

- Double-check that your email and password match your registered account.
- If your session expired, sign in again on \`/login\`.
- If you see a message that your account is deactivated, contact your NexHire administrator to review and reactivate your account status.`,
    },
];

let seedPromise = null;

async function ensureSeedSupport() {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
        const catCount = await HelpCategory.countDocuments();
        if (catCount === 0) {
            await HelpCategory.bulkWrite(
                HELP_CATEGORIES.map((c) => ({
                    updateOne: {
                        filter: { slug: c.slug },
                        update: { $set: { ...c, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
                        upsert: true,
                    },
                })),
                { ordered: false }
            );
        }

        const artCount = await HelpArticle.countDocuments();
        if (artCount === 0) {
            await HelpArticle.bulkWrite(
                HELP_ARTICLES.map((a) => ({
                    updateOne: {
                        filter: { slug: a.slug },
                        update: {
                            $set: {
                                title: a.title,
                                summary: a.summary,
                                content: a.content,
                                categorySlug: a.categorySlug,
                                tags: a.tags || [],
                                articleType: a.articleType || 'guide',
                                isPublished: true,
                                isPopular: Boolean(a.isPopular),
                                updatedAt: new Date(),
                            },
                            $setOnInsert: {
                                views: 0,
                                helpfulCount: 0,
                                notHelpfulCount: 0,
                                createdAt: new Date(),
                            },
                        },
                        upsert: true,
                    },
                })),
                { ordered: false }
            );
        }
    })();
    try {
        await seedPromise;
    } finally {
        seedPromise = null;
    }
}

module.exports = { ensureSeedSupport, HELP_CATEGORIES, HELP_ARTICLES };
