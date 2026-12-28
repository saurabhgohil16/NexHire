# NexHire — AI Interview Multi-Topic Report

## Summary
Upgraded AI Interview Studio (`TopicSelectPage.jsx`, `useInterview.js`, `Session.js`, `sessionRoutes.js`, `sessionController.js`, and `AIService.js`) to support multi-topic selection, balanced question rotation, and full session persistence while keeping single-topic sessions 100% backward compatible.

## Changes
- **Frontend (`TopicSelectPage.jsx`):**
  - Replaced single-select state with deduplicated `selectedTopics` array (`{ topic, subject }`, max 20).
  - Added removable chips with subject prefix, selected count badge, search/filter, `Select all` (visible/filtered topics), `Clear all`, validation message requiring ≥1 topic, and `balanced`/`sequential` topic distribution toggle.
  - Updated Interview Summary panel to display count and distribution mode.
  - **Removed `<SlitRiseCard>` blur-fade-in wrapper ONLY from `3. Primary Focus Topic`** so it renders immediately without blur or fade-in; all other sections remain untouched.
- **Backend (`Session.js`, `sessionRoutes.js`, `sessionController.js`):**
  - Added `topicDistribution` (`balanced` | `weighted` | `sequential`, default `balanced`) to `Session`.
  - Updated `providerUsed` enum to support all 8 gateway providers (`gemini`, `openai`, `anthropic`, `groq`, `mistral`, `deepseek`, `openrouter`, `together`, `''`).
  - Validated `topics` array (`1..20`) and `topicDistribution` in `POST /api/session/start`.
  - Deduplicated incoming `topics` in `startSession`, persisted them on `Session`, and included `topics` + `topicDistribution` in `GET /api/session/history` and `GET /api/session/:id`.
- **Prompt Engine (`AIService.js`):**
  - Lists all deduplicated selected topics and their count.
  - Computes a balanced target topic rotation per `currentQuestionNumber` and instructs the AI not to ask consecutive questions on the same topic without a follow-up reason.
  - Preserves exact single-topic prompt behavior when only one topic is selected.
