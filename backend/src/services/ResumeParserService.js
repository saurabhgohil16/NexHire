const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const normalizeText = (raw) =>
    String(raw || '')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

const validateUploadedFile = (file) => {
    if (!file) {
        const err = new Error('Please upload a PDF or DOCX resume file.');
        err.statusCode = 400;
        throw err;
    }
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
        const err = new Error('Only PDF (.pdf) and DOCX (.docx) files are supported.');
        err.statusCode = 400;
        throw err;
    }
    if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
        const err = new Error('Invalid file MIME type. Please upload a valid PDF or DOCX file.');
        err.statusCode = 400;
        throw err;
    }
    if (!file.buffer || file.size === 0) {
        const err = new Error('Uploaded file is empty.');
        err.statusCode = 400;
        throw err;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
        const err = new Error('File exceeds the 5 MB size limit.');
        err.statusCode = 400;
        throw err;
    }
    return ext === '.pdf' ? 'pdf' : 'docx';
};

/**
 * Extract readable text strictly from an in-memory Buffer without writing files to disk.
 */
const extractResumeText = async (file) => {
    const fileType = validateUploadedFile(file);

    try {
        let rawText = '';
        if (fileType === 'pdf') {
            if (typeof pdfParse === 'function') {
                const parsed = await pdfParse(file.buffer);
                rawText = parsed?.text || '';
            } else if (pdfParse?.PDFParse) {
                const parser = new pdfParse.PDFParse({ data: file.buffer });
                const parsed = await parser.getText();
                rawText = parsed?.text || '';
            } else {
                throw new Error('PDF parser unavailable');
            }
        } else {
            const result = await mammoth.extractRawText({ buffer: file.buffer });
            rawText = result?.value || '';
        }

        const text = normalizeText(rawText);
        if (text.length < 40) {
            const err = new Error('Could not extract enough readable text from the document. Please upload a text-based PDF/DOCX or paste your resume text.');
            err.statusCode = 400;
            throw err;
        }

        return {
            fileType,
            fileName: path.basename(file.originalname || `resume.${fileType}`),
            fileSizeBytes: file.size,
            extractedText: text.slice(0, 15000),
        };
    } catch (err) {
        if (err.statusCode) throw err;
        const parseErr = new Error('Unable to parse the uploaded document. Ensure it is not password-protected or corrupted.');
        parseErr.statusCode = 400;
        throw parseErr;
    }
};

module.exports = {
    MAX_FILE_SIZE_BYTES,
    validateUploadedFile,
    extractResumeText,
    normalizeText,
};
