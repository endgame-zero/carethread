# Between-visit engagement, AI journeys & MCP

VitaLink modules that support **ongoing care between appointments**: SMS
check-ins, AI-assisted care plans, and agent tooling over MCP. Operating idea:

> **AI drafts the work. Clinicians decide what ships.**

Models propose journeys and SMS copy. Staff review, capture consent, activate
plans, and approve sends.

## Features

| Surface | What it does |
| --- | --- |
| **Care journeys** | Staff paste a patient brief → AI returns a multi-step between-visit plan → save as draft → activate |
| **Between visits** | Caseload board with attention flags, SMS consent, AI draft → human approve & send |
| **PHI audit** | Metadata-only log of generate / consent / draft / send (no message bodies) |
| **MCP server** | Claude Code / Cursor tools that call the same APIs |

## Config (`backend/.env`)

```bash
# mock | openai | openai-compatible | anthropic
LLM_PROVIDER=openai-compatible
LLM_BASE_URL=https://router.huggingface.co/v1
LLM_MODEL=meta-llama/Llama-3.3-70B-Instruct
LLM_API_KEY=hf_...

# Optional embeddings (HF feature-extraction)
EMBEDDING_PROVIDER=huggingface
EMBEDDING_BASE_URL=https://router.huggingface.co/hf-inference
EMBEDDING_MODEL=BAAI/bge-small-en-v1.5
EMBEDDING_API_KEY=hf_...
EMBEDDING_DIMENSIONS=384

# mock | twilio
SMS_PROVIDER=mock
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
```

With `LLM_PROVIDER=mock` (or an empty key), journeys and SMS drafts are produced
locally with no network call.

## API

| Method & path | Roles | Purpose |
| --- | --- | --- |
| `POST /journeys/generate` | HOSPITAL_ADMIN, DOCTOR | AI draft (unsaved) |
| `POST /journeys` | … | Save draft |
| `GET /journeys` | … | List |
| `POST /journeys/:id/activate` | … | Start day-0 clock |
| `GET /engagement/caseload` | … | Between-visits board |
| `POST /engagement/consent/:patientId` | … | Record SMS consent |
| `POST /engagement/draft-sms` | … | AI SMS draft |
| `POST /engagement/sms` | … | Send (requires consent) |
| `GET /engagement/audit` | … | PHI audit trail |

## MCP

See [`mcp-server/README.md`](../mcp-server/README.md).
