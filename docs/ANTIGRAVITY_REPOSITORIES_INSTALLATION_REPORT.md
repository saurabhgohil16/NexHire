# Antigravity Repositories Installation Report

**Date:** 2026-12-25  
**NexHire Source Code Modified:** None (all standalone repos and Python venv live under `D:\Coding\antigravity-tools\`).

## 1. Environment Checked

- **Git:** `2.55.0.windows.3`
- **Node.js:** `v24.22.1` | **npm:** `12.1.0`
- **Python:** `Python 3.14.6`
- **Docker:** `29.6.2, build dfc4efb`
- **Antigravity Global Skills Directory:** `C:\Users\SAURABH\.gemini\config\skills\`
- **Existing MCP Config:** `C:\Users\SAURABH\.gemini\config\mcp_config.json` (backed up to `mcp_config.json.bak` before modification; preserved existing `github-mcp-server` and `mcp-server-neon` entries verbatim).

## 2. Repository-by-Repository Status

| # | Repository | Type | Installed Path | Method | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | **Hallmark** (`Nutlope/hallmark`) | Agent Skill | `C:\Users\SAURABH\.gemini\config\skills\hallmark\` | Official shallow clone + copy of `skills\hallmark\` | **Installed & Verified** (`SKILL.md` present) |
| 2 | **Humanizer** (`blader/humanizer`) | Agent Skill | `C:\Users\SAURABH\.gemini\config\skills\humanizer\` | Official shallow clone + copy of `skills\humanizer\` | **Installed & Verified** (`SKILL.md` present) |
| 3 | **Onyx** (`onyx-dot-app/onyx`) | Standalone App | `D:\Coding\antigravity-tools\onyx\` | Official shallow clone only (**NOT deployed**) | **Cloned — Awaiting Approval to Deploy** |
| 4 | **Impeccable** (`pbakaus/impeccable`) | Agent Skill | `C:\Users\SAURABH\.gemini\config\skills\impeccable\` | Official shallow clone + copy of `.gemini\skills\impeccable\` | **Installed & Verified** (`SKILL.md` present, Antigravity/Gemini variant) |
| 5 | **UI UX Pro Max** (`nextlevelbuilder/ui-ux-pro-max-skill`) | Agent Skill + Data | `C:\Users\SAURABH\.agents\skills\ui-ux-pro-max\` | Already installed (no duplicate created) | **Pre-installed & Search Verified** (`scripts/search.py` returned active style results) |
| 6 | **Last 30 Days** (`mvanhorn/last30days-skill`) | Agent Skill | `C:\Users\SAURABH\.gemini\config\skills\last30days\` | Official shallow clone + copy of `skills\last30days\` | **Installed & Verified** (`SKILL.md` present; optional API keys not configured) |
| 7 | **Scrapling** (`D4Vinci/Scrapling`) | Python Framework + Skill + MCP | `D:\Coding\antigravity-tools\Scrapling\` + `.venv\` + `C:\Users\SAURABH\.gemini\config\skills\scrapling-official\` | Official shallow clone, isolated venv (`pip install -e ".[ai]"`), skill copied, `scrapling` registered in `mcp_config.json` | **Installed & MCP Registered** (browser binaries optional, not yet downloaded) |
| 8 | **Diagram Design** (`cathrynlavery/diagram-design`) | Agent Skill | `C:\Users\SAURABH\.gemini\config\skills\diagram-design\` | Official shallow clone + copy of `skills\diagram-design\` | **Installed & Verified** (`SKILL.md` present) |

## 3. MCP Configuration Change

- **Backup created:** `C:\Users\SAURABH\.gemini\config\mcp_config.json.bak`
- **Existing servers preserved:** `github-mcp-server`, `mcp-server-neon`
- **Added entry:**
  ```json
  "scrapling": {
    "command": "D:/Coding/antigravity-tools/Scrapling/.venv/Scripts/scrapling-mcp.exe",
    "args": []
  }
  ```

## 4. Onyx Deployment Status

- Cloned cleanly to `D:\Coding\antigravity-tools\onyx\`.
- **NOT started or deployed** (per instructions).
- Official deployment files live in `D:\Coding\antigravity-tools\onyx\deployment\docker_compose\`.
- Guided install uses `onyx-cli deploy install` or `docker compose up -d` inside `deployment/docker_compose` after copying `env.template` to `.env`.
- Say the word if you want to review resource requirements and start Onyx in Docker.

## 5. Manual Steps / Optional Next Actions

1. **Restart Antigravity** (or open a fresh conversation) so the 6 newly added skills and the `scrapling` MCP server are loaded into tool discovery.
2. **Scrapling browser binaries (optional):** For stealth headless Chromium fetching/rendering, run:
   ```powershell
   & "D:\Coding\antigravity-tools\Scrapling\.venv\Scripts\scrapling.exe" install
   ```
3. **Last 30 Days optional API keys:** Add `SCRAPECREATORS_API_KEY`, `OPENAI_API_KEY`, or `XAI_API_KEY` only if you want those optional research sources enabled (no keys were fabricated or added).
4. **Onyx:** Approve before deploying Docker containers.
