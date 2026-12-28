/**
 * Builds a complete, personalized resume improvement prompt strictly from
 * actual ResumeAnalysis data returned by the NexHire backend.
 *
 * Pure & deterministic: makes zero AI calls and never fabricates missing fields.
 */

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

const cleanList = (arr) =>
  Array.isArray(arr)
    ? arr.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
    : [];

const formatBulletList = (items) => items.map((item) => `- ${item}`).join('\n');

const SCORE_ENTRIES = [
  { key: 'overall', label: 'Overall Quality Score' },
  { key: 'atsCompatibility', label: 'ATS Compatibility Score' },
  { key: 'skillsRelevance', label: 'Skills Relevance Score' },
  { key: 'projectPresentation', label: 'Project Presentation Score' },
  { key: 'experienceAchievements', label: 'Experience & Achievements Score' },
  { key: 'contentClarity', label: 'Content Clarity Score' },
];

export function buildResumeImprovementPrompt(analysis) {
  if (!analysis || typeof analysis !== 'object') {
    return {
      prompt: '',
      wordCount: 0,
      charCount: 0,
      lineCount: 0,
      hasExtractedText: false,
    };
  }

  const targetRole = cleanText(analysis.targetRole) || 'Software Engineer';
  const jobDescription = cleanText(analysis.jobDescription);
  const extractedText = cleanText(analysis.extractedText);
  const fileName = cleanText(analysis.fileName);
  const fileType = cleanText(analysis.fileType);

  const scores = analysis.scores && typeof analysis.scores === 'object' ? analysis.scores : {};
  const explanations =
    analysis.scoreExplanations && typeof analysis.scoreExplanations === 'object'
      ? analysis.scoreExplanations
      : {};

  const sections = Array.isArray(analysis.sections) ? analysis.sections : [];
  const strongSections = sections.filter((s) => s?.status === 'strong' && cleanText(s?.name));
  const weakSections = sections.filter(
    (s) => s?.status === 'needs_improvement' && cleanText(s?.name)
  );
  const missingSections = sections.filter((s) => s?.status === 'missing' && cleanText(s?.name));

  const matchingSkills = cleanList(analysis.matchingSkills);
  const missingSkills = cleanList(analysis.missingSkills);
  const relevantHighlights = cleanList(analysis.relevantHighlights);
  const strongerActionVerbs = cleanList(analysis.strongerActionVerbs);
  const vagueStatements = cleanList(analysis.vagueStatements);
  const suggestions = cleanList(analysis.suggestions);
  const improvedSummary = cleanText(analysis.improvedSummary);

  const bulletImprovements = Array.isArray(analysis.bulletImprovements)
    ? analysis.bulletImprovements.filter(
        (b) => b && (cleanText(b.original) || cleanText(b.improved))
      )
    : [];

  const checklist = Array.isArray(analysis.checklist)
    ? analysis.checklist.filter((c) => c && cleanText(c.label))
    : [];

  const parts = [];

  parts.push(
    [
      'You are a senior technical recruiter, career coach, and ATS resume specialist.',
      `Your task is to improve my existing resume for the target role of **${targetRole}** using the real analysis feedback provided below.`,
      'Treat my existing resume and the analysis strictly as factual source data. Do NOT invent any qualifications, experience, metrics, or skills.',
    ].join('\n')
  );

  // ---------------------------------------------------------------------------
  // A. Candidate's Current Resume
  // ---------------------------------------------------------------------------
  const currentResumeLines = ['## A. Candidate\'s Current Resume'];
  if (fileName || fileType) {
    const meta = [
      fileName ? `Source file: ${fileName}` : '',
      fileType ? `Format: ${fileType.toUpperCase()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');
    currentResumeLines.push(meta);
  }

  if (extractedText) {
    currentResumeLines.push('');
    currentResumeLines.push('```text');
    currentResumeLines.push(extractedText);
    currentResumeLines.push('```');
  } else {
    currentResumeLines.push(
      '',
      'Original extracted resume text is not available in this report record. Ask me to paste my current resume before generating the final rewrite.'
    );
  }
  parts.push(currentResumeLines.join('\n'));

  // ---------------------------------------------------------------------------
  // B. Target Job Role
  // ---------------------------------------------------------------------------
  const roleLines = ['## B. Target Job Role', `Target Role: ${targetRole}`];
  if (jobDescription) {
    roleLines.push('', 'Target Job Description:', '```text', jobDescription, '```');
  }
  parts.push(roleLines.join('\n'));

  // ---------------------------------------------------------------------------
  // C. Resume Analysis
  // ---------------------------------------------------------------------------
  const analysisLines = ['## C. Resume Analysis'];

  const scoreLines = SCORE_ENTRIES.filter(({ key }) => typeof scores[key] === 'number').map(
    ({ key, label }) => {
      const explanation = cleanText(explanations[key]);
      return explanation
        ? `- ${label}: ${scores[key]}/100 — ${explanation}`
        : `- ${label}: ${scores[key]}/100`;
    }
  );
  if (scoreLines.length > 0) {
    analysisLines.push('', '### Scores', ...scoreLines);
  }

  const strengthItems = [];
  if (matchingSkills.length > 0) {
    strengthItems.push(`Matching skills found: ${matchingSkills.join(', ')}`);
  }
  strongSections.forEach((s) => {
    const fb = cleanText(s.feedback);
    strengthItems.push(fb ? `${s.name}: ${fb}` : s.name);
  });
  relevantHighlights.forEach((h) => strengthItems.push(h));
  if (strengthItems.length > 0) {
    analysisLines.push('', '### Resume Strengths', formatBulletList(strengthItems));
  }

  if (weakSections.length > 0) {
    const weakLines = weakSections.map((s) => {
      const fb = cleanText(s.feedback);
      return fb ? `${s.name}: ${fb}` : s.name;
    });
    analysisLines.push('', '### Weaknesses & Sections Needing Improvement', formatBulletList(weakLines));
  }

  if (missingSections.length > 0) {
    const missingSecLines = missingSections.map((s) => {
      const fb = cleanText(s.feedback);
      return fb ? `${s.name}: ${fb}` : s.name;
    });
    analysisLines.push('', '### Missing Sections', formatBulletList(missingSecLines));
  }

  if (missingSkills.length > 0) {
    analysisLines.push(
      '',
      `### Missing / Recommended Skills for ${targetRole}`,
      formatBulletList(missingSkills)
    );
  }

  if (vagueStatements.length > 0) {
    analysisLines.push('', '### Vague or Generic Statements Found', formatBulletList(vagueStatements));
  }

  if (bulletImprovements.length > 0) {
    const bulletLines = bulletImprovements.map((b, idx) => {
      const lines = [`${idx + 1}. Original: "${cleanText(b.original) || 'N/A'}"`];
      if (cleanText(b.improved)) lines.push(`   Suggested direction: "${cleanText(b.improved)}"`);
      if (cleanText(b.reason)) lines.push(`   Why: ${cleanText(b.reason)}`);
      return lines.join('\n');
    });
    analysisLines.push('', '### Weak Bullet Points & Improvement Guidance', bulletLines.join('\n'));
  }

  if (strongerActionVerbs.length > 0) {
    analysisLines.push(
      '',
      `### Recommended Stronger Action Verbs`,
      strongerActionVerbs.join(', ')
    );
  }

  if (improvedSummary) {
    analysisLines.push(
      '',
      '### Analyzer-Suggested Summary Draft (Review & Refine)',
      improvedSummary
    );
  }

  if (suggestions.length > 0) {
    analysisLines.push('', '### Specific Analyzer Recommendations', formatBulletList(suggestions));
  }

  parts.push(analysisLines.join('\n'));

  // ---------------------------------------------------------------------------
  // D. Required Improvements
  // ---------------------------------------------------------------------------
  const required = [];

  if (improvedSummary) {
    required.push(
      'Refine the professional summary using the analyzer draft as a starting point, tailoring it tightly to the target role while keeping every claim strictly truthful.'
    );
  } else if (missingSections.some((s) => /summary/i.test(s.name)) || weakSections.some((s) => /summary/i.test(s.name))) {
    required.push(
      'Write or strengthen the Professional Summary (2–3 concise lines) grounded strictly in my existing skills, projects, and education.'
    );
  }

  if (bulletImprovements.length > 0) {
    required.push(
      'Rewrite the identified weak bullet points using strong action verbs and clear technical contributions. Where numbers/impact are missing, insert explicit placeholders like `[add metric]` instead of guessing.'
    );
  }

  if (vagueStatements.length > 0) {
    required.push(
      'Replace vague or generic phrases flagged in the analysis with specific, truthful descriptions of what I actually built, used, or delivered.'
    );
  }

  const projectWeak = weakSections.find((s) => /project/i.test(s.name));
  if (projectWeak) {
    required.push(
      `Strengthen the Projects section (${cleanText(projectWeak.feedback) || 'add clearer technical contribution, architecture/stack details, and outcomes without fabricating results'}).`
    );
  }

  const expWeak = weakSections.find((s) => /experience|intern/i.test(s.name));
  if (expWeak) {
    required.push(
      `Improve the Experience / Internship section (${cleanText(expWeak.feedback) || 'clarify scope, responsibilities, and technical ownership truthfully'}).`
    );
  }

  const skillsWeak = weakSections.find((s) => /skill/i.test(s.name));
  if (skillsWeak) {
    required.push(
      `Improve Technical Skills categorization (${cleanText(skillsWeak.feedback) || 'group logically into Languages, Frameworks, Databases, Tools, etc., listing only verified skills'}).`
    );
  }

  if (missingSkills.length > 0) {
    required.push(
      `Keyword optimization: Do NOT falsely claim I know these missing skills (${missingSkills.join(', ')}). Only weave one in if it is genuinely implied by my existing resume; otherwise list it separately under "Missing Information / Recommended Skills to Learn".`
    );
  }

  const atsWeak =
    (typeof scores.atsCompatibility === 'number' && scores.atsCompatibility < 80) ||
    weakSections.some((s) => /ats|format|readab|grammar/i.test(s.name));
  if (atsWeak) {
    required.push(
      'Fix grammar, inconsistent formatting, and ATS readability issues: use standard section headings, consistent tense/dates, plain clean structure (no tables/columns/icons), and clear bullet formatting.'
    );
  }

  if (missingSections.length > 0) {
    required.push(
      `Address missing sections (${missingSections.map((s) => s.name).join(', ')}): include a clear placeholder or ask me a targeted question for any genuine information I should add.`
    );
  }

  checklist.forEach((item) => {
    const prefix = item.priority ? `[${item.priority.toUpperCase()}] ` : '';
    required.push(`${prefix}${cleanText(item.label)}`);
  });

  suggestions.forEach((s) => {
    if (!required.some((r) => r.toLowerCase().includes(s.toLowerCase().slice(0, 32)))) {
      required.push(s);
    }
  });

  if (required.length === 0) {
    required.push(
      'Polish grammar, structure, technical clarity, and ATS compatibility across all existing sections without inventing new information.'
    );
  }

  parts.push(
    [
      '## D. Required Improvements',
      ...required.map((item, idx) => `${idx + 1}. ${item}`),
    ].join('\n')
  );

  // ---------------------------------------------------------------------------
  // E. Final Resume Generation Instructions
  // ---------------------------------------------------------------------------
  parts.push(
    [
      '## E. Final Resume Generation Instructions',
      'Follow every instruction below strictly:',
      '1. Improve my existing resume rather than creating an unrelated resume.',
      '2. Preserve all genuine candidate information (contact details, links, education, projects, internships, certifications, and skills).',
      '3. NEVER invent experience, internships, achievements, certifications, metrics, numbers, skills, or project results.',
      '4. NEVER add technologies, frameworks, or tools that I do not actually know or have not shown in my resume.',
      '5. Rewrite content professionally with stronger action verbs and clearer technical phrasing while keeping every claim truthful.',
      '6. Optimize relevant keywords naturally for the selected job role (and job description, if provided).',
      '7. Maintain an ATS-friendly, single-column professional structure with standard headings.',
      '8. Prioritize the most relevant projects, experience, and technical skills for the target role.',
      '9. Keep the resume concise, scannable, and recruiter-friendly.',
      '10. Mark any missing information that requires my input with clear placeholders (e.g. `[add metric]`, `[GitHub link]`) or list follow-up questions instead of guessing.',
      '11. Output the **complete improved resume** ready for me to review and copy.',
      '12. After the resume, provide a **separate summary of what was changed and why**, plus a short list of questions/missing details I should fill in.',
    ].join('\n')
  );

  const prompt = parts.join('\n\n---\n\n');
  const wordCount = prompt ? prompt.trim().split(/\s+/).filter(Boolean).length : 0;

  return {
    prompt,
    wordCount,
    charCount: prompt.length,
    lineCount: prompt ? prompt.split('\n').length : 0,
    hasExtractedText: Boolean(extractedText),
  };
}
