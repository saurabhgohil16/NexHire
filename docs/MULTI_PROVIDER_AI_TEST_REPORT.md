# NexHire — Multi-Provider AI Test Report

Executed on `2026-12-26` against live code in `d:\Coding\PrepAi_master-main\PrepAi_master-main\backend`. No secrets were printed or logged.

## Gateway & Security Tests
| Test | Result | Evidence |
| --- | --- | --- |
| Backend syntax (`node --check` on 13 files) | **PASS** | `ALL_BACKEND_SYNTAX_OK` |
| Frontend `npm run lint` & `npm run build` | **PASS** | `0` errors; `2,363` modules built in `17.91s` |
| Backend `/api/health` | **PASS** | `{"status":"ok","database":"connected"}` |
| Unauthenticated `/api/user/ai/*` (6 routes) | **PASS** | All returned HTTP `401` |
| Secret redaction (`redactSecrets`) | **PASS** | Stripped `AIzaSy...` and `sk-ant-...` patterns |
| Policy `personal_only` | **PASS** | `["groq:byok","gemini:byok"]` |
| Policy `platform_only` | **PASS** | `["gemini:platform","openai:platform"]` |
| Policy `personal_preferred` | **PASS** | `["groq:byok","gemini:byok","gemini:platform","openai:platform"]` |
| Policy `platform_preferred` | **PASS** | `["groq:byok","gemini:platform","gemini:byok","openai:platform"]` |
| Capability check (`audio` on `deepseek-reasoner`) | **PASS** | Rejected with suggestion `try gemini:gemini-3.6-flash` |

## Provider Live Validation Matrix
| Provider | Platform Key Present | Live Validation Result |
| --- | --- | --- |
| Google Gemini (`gemini`) | Yes | **FAILED (`TIMEOUT`)** — request timed out during live probe |
| OpenAI (`openai`) | Yes | **FAILED (`QUOTA_OR_RATE_LIMIT`)** — no credits remaining on account |
| Anthropic Claude (`anthropic`) | No | **BLOCKED** — no credential configured |
| Groq (`groq`) | No | **BLOCKED** — no credential configured |
| Mistral AI (`mistral`) | No | **BLOCKED** — no credential configured |
| DeepSeek (`deepseek`) | No | **BLOCKED** — no credential configured |
| OpenRouter (`openrouter`) | No | **BLOCKED** — no credential configured |
| Together AI (`together`) | No | **BLOCKED** — no credential configured |
