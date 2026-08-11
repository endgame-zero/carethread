# VitaLink MCP Server

Agent tooling bridge for [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
and Cursor over the **Model Context Protocol**.

AI proposes journeys and SMS drafts; humans approve, activate, and send.

## Prerequisites

1. VitaLink API running (`cd backend && npm run start:dev`)
2. Seeded demo data (`npm run seed` in backend)
3. Node 18+

## Install & run

```bash
cd mcp-server
npm install
npm run build
```

## Claude Code / Cursor config

Add to your MCP settings (e.g. Claude Code `~/.claude/mcp.json` or Cursor MCP
config):

```json
{
  "mcpServers": {
    "vitalink": {
      "command": "node",
      "args": ["/ABS/PATH/TO/hospital-management/mcp-server/dist/index.js"],
      "env": {
        "VITALINK_API_URL": "http://localhost:3000/api",
        "VITALINK_EMAIL": "admin@stmarys.io",
        "VITALINK_PASSWORD": "Password123!"
      }
    }
  }
}
```

## Tools

| Tool | Purpose |
|------|---------|
| `list_patients` | Hospital patient registry |
| `list_upcoming_appointments` | Upcoming schedule |
| `get_between_visits_caseload` | Care-team engagement board |
| `generate_care_journey` | AI → personalized plan (unsaved) |
| `save_care_journey` | Persist draft journey |
| `list_journeys` | All journeys |
| `activate_care_journey` | Start day-0 clock |
| `record_sms_consent` | HIPAA-aware consent |
| `draft_checkin_sms` | AI draft (human must approve) |
| `send_sms` | Send approved SMS (mock or Twilio) |

## Example prompt

> Using VitaLink MCP: list the between-visits caseload, pick a patient without SMS consent, record consent, generate a 14-day care journey from brief “post-op knee recovery, struggles with home exercises”, save it, draft a check-in SMS, and show me the draft — do not send until I approve.
