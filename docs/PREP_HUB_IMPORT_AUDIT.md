# NexHire Placement Preparation Hub — Import Audit & License Report

Generated during Phase 1–4 integration of three external repositories into NexHire's unified `/prep-hub` module.
The existing **AI Engineering Question Bank** (`628` questions + `6` Must Know items under `/ai-engineering`) was **not modified**.

## 1. Imported Content Summary

| Hub Section | Source Repository | Raw Count | Imported Count | Merged Duplicates | Answer Availability | License | Import Status |
| --- | --- | ---: | ---: | ---: | --- | --- | --- |
| AI & ML Role Q&As (`ai_ml`) | `interview_questions` (local clone) | 40 | **40** | 0 | `written` (40/40) | `UNLICENSED_REVIEW_REQUIRED` | `pending_license_review` |
| CS Fundamentals Roadmap (`cs_roadmap`) | `jwasham/coding-interview-university` | 463 | **463** | 0 | `external_links_only` / `question_only` | `CC-BY-SA-4.0` | `imported` |
| Cheat Sheet PDF Metadata (`cs_roadmap`) | `jwasham/coding-interview-university` | 10 | **10** | 0 | Upstream GitHub link only *(no PDF copied)* | `THIRD_PARTY_PDF_LINK_ONLY` | `reference_only` |
| Placement DSA Bank (`placement_dsa`) | `anushka23g/Complete-Placement-Preparation` | 720 | **498** | **222** | `external_links_only` (Techie Delight / GFG) | `UNLICENSED_REVIEW_REQUIRED` | `reference_only` |
| **Total (new unified collection)** | — | **1,233** | **1,011** | **222** | — | — | — |
| AI Engineering Bank *(separate, untouched)* | `amitshekhariitbhu/ai-engineering-interview-questions` | 628 + 6 | **628 + 6** | 0 | `external_links_only` (381), `question_only` (247) | `Apache-2.0` | `imported` |

## 2. Deduplication Methodology
- **Canonical URL normalization** (`http://` → `https://`, strip trailing `/`, lowercase) merged **222** cross-topic duplicate links inside `Complete-Placement-Preparation` (`720` → `498` unique problems; note 1 extra match beyond the initial exact-URL count of `499` due to `http`/`https` or trailing-slash normalization).
- For every merged record, **all topic tags** and **all source file paths** are retained inside `tags[]` and `sources[]` so nothing is lost.
- Full merge log is saved in `backend/src/data/prep-hub/prep-hub-items.json` under `dedupMerges`.
- Exact-title check against the existing **628** AI Engineering questions returned **0** exact duplicates. Thematic overlaps with `interview_questions` are kept separate because the two sources differ in wording and answer format (written prose vs external links).

## 3. Legal & Pre-Deployment Checklist

> **ACTION REQUIRED BEFORE PUBLIC PRODUCTION DEPLOYMENT**

1. **`interview_questions` (40 full Q&As) — `UNLICENSED_REVIEW_REQUIRED`**
   - No `LICENSE` file or author attribution exists in the local clone.
   - Marked `importStatus: "pending_license_review"` and `redistributionAllowed: false`.
   - Restricted to local development use until upstream license permission is verified or replaced with original content.
2. **`Complete-Placement-Preparation` (498 unique problem links) — `UNLICENSED_REVIEW_REQUIRED`**
   - No `LICENSE` file exists in the repository, and links point to third-party sites (`techiedelight.com`, `geeksforgeeks.org`).
   - Marked `importStatus: "reference_only"` and `redistributionAllowed: false`.
   - **No third-party PDFs were copied into `frontend/public` or hosted by NexHire.**
3. **`coding-interview-university` (463 checklist items) — `CC-BY-SA-4.0`**
   - Redistribution allowed with attribution to **John Washam** and ShareAlike license notice (`backend/src/data/prep-hub/LICENSE-CIU.txt`).
4. **Cheat Sheet PDFs (10 entries) — `THIRD_PARTY_PDF_LINK_ONLY`**
   - Stored as **metadata + upstream GitHub links only**. No PDF files were copied or hosted.
5. **AI Engineering Question Bank (628 Qs) — `Apache-2.0`**
   - `LICENSE` and `NOTICE` retained in `backend/src/data/ai-engineering/`, crediting **Amit Shekhar / Outcome School**.

## 4. Safeguards Applied
- Original content fields (`bodyMarkdown`, `answer`, `referenceLinks`) are strictly separated from `supplementaryExplanation` (`origin: "nexhire_generated"`).
- No missing answers or solutions were fabricated.
- Existing NexHire modules (`Session.js`, Interview Studio, Auth, Dashboards, AI Engineering Question Bank) remain unmodified.
