#!/usr/bin/env node
/**
 * CareThread MCP Server
 *
 * Exposes hospital engagement tools to Claude Code / Cursor via the
 * Model Context Protocol — list patients, generate AI care journeys,
 * draft/send SMS (human-approved), and inspect the between-visits caseload.
 *
 * Env:
 *   CARETHREAD_API_URL   default http://localhost:3000/api
 *   CARETHREAD_EMAIL     hospital admin or doctor email
 *   CARETHREAD_PASSWORD  account password
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { CareThreadClient } from './client.js';

const apiUrl = process.env.CARETHREAD_API_URL ?? process.env.CARETHREAD_API_URL ?? 'http://localhost:3000/api';
const email = process.env.CARETHREAD_EMAIL ?? process.env.CARETHREAD_EMAIL ?? 'admin@stmarys.io';
const password = process.env.CARETHREAD_PASSWORD ?? process.env.CARETHREAD_PASSWORD ?? 'Password123!';

const client = new CareThreadClient(apiUrl, email, password);

const server = new Server(
  { name: 'carethread', version: '1.0.0' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_patients',
      description:
        'List patients in the current hospital tenant (name, email, phone, SMS consent).',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'list_upcoming_appointments',
      description: 'List upcoming appointments for the hospital.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'get_between_visits_caseload',
      description:
        'Advisor caseload: patients between visits, journey status, SMS consent, attention flags.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'generate_care_journey',
      description:
        'AI journey builder (KOVA-style): turn a client brief into a personalized between-visit plan. Does NOT save — review then call save_care_journey.',
      inputSchema: {
        type: 'object',
        properties: {
          patientId: { type: 'string' },
          clientBrief: {
            type: 'string',
            description: 'Advisor description of the client and what they need',
          },
          goalHint: { type: 'string' },
          doctorId: { type: 'string' },
        },
        required: ['patientId', 'clientBrief'],
      },
    },
    {
      name: 'save_care_journey',
      description: 'Persist a generated (or edited) care journey as a draft.',
      inputSchema: {
        type: 'object',
        properties: {
          patientId: { type: 'string' },
          doctorId: { type: 'string' },
          title: { type: 'string' },
          clientBrief: { type: 'string' },
          goal: { type: 'string' },
          steps: { type: 'array' },
          generatedBy: { type: 'string' },
        },
        required: ['patientId', 'title', 'clientBrief', 'goal', 'steps'],
      },
    },
    {
      name: 'list_journeys',
      description: 'List care journeys for the hospital.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
    {
      name: 'activate_care_journey',
      description: 'Activate a draft journey (starts the day-0 clock).',
      inputSchema: {
        type: 'object',
        properties: { journeyId: { type: 'string' } },
        required: ['journeyId'],
      },
    },
    {
      name: 'record_sms_consent',
      description: 'Record HIPAA-aware SMS consent for a patient (required before send_sms).',
      inputSchema: {
        type: 'object',
        properties: {
          patientId: { type: 'string' },
          source: { type: 'string' },
        },
        required: ['patientId'],
      },
    },
    {
      name: 'draft_checkin_sms',
      description:
        'AI-draft an SMS check-in. Always requires human approval before send_sms — AI lifts the draft, humans send.',
      inputSchema: {
        type: 'object',
        properties: {
          patientId: { type: 'string' },
          journeyId: { type: 'string' },
          stepTitle: { type: 'string' },
        },
        required: ['patientId'],
      },
    },
    {
      name: 'send_sms',
      description:
        'Send an SMS that a human has approved. Fails without SMS consent. In mock mode, logs to API console.',
      inputSchema: {
        type: 'object',
        properties: {
          patientId: { type: 'string' },
          body: { type: 'string' },
          journeyId: { type: 'string' },
        },
        required: ['patientId', 'body'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  const a = args as Record<string, unknown>;

  try {
    let result: unknown;
    switch (name) {
      case 'list_patients':
        result = await client.request('GET', '/patients');
        break;
      case 'list_upcoming_appointments':
        result = await client.request(
          'GET',
          '/appointments?view=upcoming',
        );
        break;
      case 'get_between_visits_caseload':
        result = await client.request('GET', '/engagement/caseload');
        break;
      case 'generate_care_journey':
        result = await client.request('POST', '/journeys/generate', {
          patientId: a.patientId,
          clientBrief: a.clientBrief,
          goalHint: a.goalHint,
          doctorId: a.doctorId,
        });
        break;
      case 'save_care_journey':
        result = await client.request('POST', '/journeys', {
          patientId: a.patientId,
          doctorId: a.doctorId,
          title: a.title,
          clientBrief: a.clientBrief,
          goal: a.goal,
          steps: a.steps,
          generatedBy: a.generatedBy,
        });
        break;
      case 'list_journeys':
        result = await client.request('GET', '/journeys');
        break;
      case 'activate_care_journey':
        result = await client.request(
          'POST',
          `/journeys/${a.journeyId}/activate`,
        );
        break;
      case 'record_sms_consent':
        result = await client.request(
          'POST',
          `/engagement/consent/${a.patientId}`,
          { source: a.source ?? 'mcp_recorded' },
        );
        break;
      case 'draft_checkin_sms':
        result = await client.request('POST', '/engagement/draft-sms', {
          patientId: a.patientId,
          journeyId: a.journeyId,
          stepTitle: a.stepTitle,
        });
        break;
      case 'send_sms':
        result = await client.request('POST', '/engagement/sms', {
          patientId: a.patientId,
          body: a.body,
          journeyId: a.journeyId,
        });
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: 'text', text: message }],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
