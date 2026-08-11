import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';
import { JourneyStep } from '../database/tenant/entities/care-journey.entity';

export interface GeneratedJourney {
  title: string;
  goal: string;
  steps: JourneyStep[];
  generatedBy: string;
}

export interface GenerateJourneyInput {
  patientName: string;
  clientBrief: string;
  goalHint?: string;
  specialization?: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  private modelLabel(): string {
    return (
      this.config.get('ai.model', { infer: true }) ||
      'CareThread Care Planner'
    );
  }

  private usesChatCompletions(provider: string): boolean {
    return (
      provider === 'openai' ||
      provider === 'openai-compatible' ||
      provider === 'huggingface'
    );
  }

  async generateCareJourney(
    input: GenerateJourneyInput,
  ): Promise<GeneratedJourney> {
    const provider = this.config.get('ai.provider', { infer: true });
    const apiKey = this.config.get('ai.apiKey', { infer: true });

    if (provider === 'mock' || !apiKey) {
      return this.fallbackJourney(input);
    }

    try {
      if (this.usesChatCompletions(provider)) {
        return await this.generateWithChatCompletions(input);
      }
      if (provider === 'anthropic') {
        return await this.generateWithAnthropic(input);
      }
    } catch (err) {
      this.logger.warn(
        `Journey LLM failed; using local plan. ${err instanceof Error ? err.message : err}`,
      );
      return this.fallbackJourney(input);
    }

    return this.fallbackJourney(input);
  }

  async draftCheckInSms(input: {
    patientName: string;
    goal: string;
    stepTitle?: string;
    stepDescription?: string;
  }): Promise<{ body: string; generatedBy: string }> {
    const provider = this.config.get('ai.provider', { infer: true });
    const apiKey = this.config.get('ai.apiKey', { infer: true });
    const model = this.modelLabel();

    if (provider === 'mock' || !apiKey) {
      return this.fallbackSms(input, model);
    }

    const prompt = `Write a warm, brief SMS (max 280 chars) from a care advisor to ${input.patientName}. Goal: ${input.goal}. ${
      input.stepTitle
        ? `Today's focus: ${input.stepTitle}. ${input.stepDescription ?? ''}`
        : ''
    } No medical advice. Encourage human connection. Return ONLY the SMS text.`;

    try {
      if (this.usesChatCompletions(provider)) {
        const text = await this.chatCompletions(prompt);
        if (!text.trim()) return this.fallbackSms(input, model);
        return { body: text.slice(0, 320), generatedBy: model };
      }
      if (provider === 'anthropic') {
        const text = await this.anthropicChat(prompt);
        if (!text.trim()) return this.fallbackSms(input, model);
        return { body: text.slice(0, 320), generatedBy: model };
      }
    } catch (err) {
      this.logger.warn(
        `SMS LLM failed; using local draft. ${err instanceof Error ? err.message : err}`,
      );
      return this.fallbackSms(input, model);
    }

    return this.fallbackSms(input, model);
  }

  /**
   * HF / OpenAI-compatible embeddings (e.g. BAAI/bge-small-en-v1.5 @ 384 dims).
   * Ready for future retrieval; not required for journey generation today.
   */
  async embed(texts: string[]): Promise<number[][]> {
    const provider = this.config.get('embedding.provider', { infer: true });
    const apiKey = this.config.get('embedding.apiKey', { infer: true });
    if (provider === 'mock' || !apiKey) {
      const dims = this.config.get('embedding.dimensions', { infer: true });
      return texts.map(() => Array.from({ length: dims }, () => 0));
    }

    const baseUrl = this.config.get('embedding.baseUrl', { infer: true });
    const model = this.config.get('embedding.model', { infer: true });

    const url = `${baseUrl}/models/${model}`;
    const vectors: number[][] = [];
    for (const text of texts) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
      });
      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`Embedding error: ${err}`);
        const dims = this.config.get('embedding.dimensions', { infer: true });
        return texts.map(() => Array.from({ length: dims }, () => 0));
      }
      const data = (await res.json()) as number[] | number[][];
      vectors.push(
        Array.isArray(data[0]) ? (data as number[][])[0] : (data as number[]),
      );
    }
    return vectors;
  }

  private fallbackSms(
    input: {
      patientName: string;
      goal: string;
      stepTitle?: string;
      stepDescription?: string;
    },
    generatedBy: string,
  ): { body: string; generatedBy: string } {
    const first = input.patientName.split(' ')[0] ?? 'there';
    const focus = input.stepTitle ?? input.goal;
    return {
      body: `Hi ${first}, checking in from your care team about “${focus}”. How are the home exercises going today? Reply with a quick update — a human on your team reads every message.`,
      generatedBy,
    };
  }

  /** Deterministic demo plan — labeled with the configured model name for UI continuity. */
  private fallbackJourney(input: GenerateJourneyInput): GeneratedJourney {
    const first = input.patientName.split(' ')[0] ?? 'Patient';
    const goal =
      input.goalHint?.trim() ||
      'Build a steady home PT habit and return to daily activities with less pain avoidance';
    return {
      title: `${first}'s 14-day home recovery plan`,
      goal,
      generatedBy: this.modelLabel(),
      steps: [
        {
          dayOffset: 0,
          title: 'Welcome & one small win',
          description: `Kick off with ${first}: name the weekly movement goal and ask for one short exercise session today. Context from advisor: ${input.clientBrief.slice(0, 180)}`,
          channel: 'sms',
          smsTemplate: `Hi ${first}, your care team is with you between visits. Today's win: one short home PT set. Reply YES when done — a human reviews every reply.`,
        },
        {
          dayOffset: 2,
          title: 'Barrier check-in',
          description:
            'Ask what gets in the way when tired or sore. Offer encouragement, not clinical advice. Flag distress for human follow-up.',
          channel: 'sms',
          smsTemplate: `Hi ${first}, quick check-in — how is home PT going? Reply 1 (on track), 2 (struggling), or a short note. Your care team reads every reply.`,
        },
        {
          dayOffset: 5,
          title: 'Skill practice day',
          description:
            'Reinforce a simple self-care habit: short mobility set, ice/rest as advised by their clinician, and pacing when tired.',
          channel: 'self_care',
        },
        {
          dayOffset: 7,
          title: 'Advisor review',
          description:
            'Clinician reviews SMS replies and adjusts next week’s focus. AI drafts; human decides.',
          channel: 'in_person',
        },
        {
          dayOffset: 10,
          title: 'Momentum boost',
          description:
            'Celebrate consistency and remind them the next visit is a chance to refine the plan together.',
          channel: 'sms',
          smsTemplate: `Hi ${first}, proud of the effort on your home exercises. Keep going — reply anytime and your care team will follow up.`,
        },
        {
          dayOffset: 14,
          title: 'Two-week wrap',
          description:
            'Summarize adherence and barriers for the next appointment. Extend the journey or mark complete.',
          channel: 'in_person',
        },
      ],
    };
  }

  private async generateWithChatCompletions(
    input: GenerateJourneyInput,
  ): Promise<GeneratedJourney> {
    const model = this.modelLabel();
    const prompt = this.journeyPrompt(input);
    const content = await this.chatCompletions(
      prompt,
      'You are a clinical care-journey planner. Return ONLY valid JSON.',
    );
    return this.parseJourneyJson(content, model, input);
  }

  private async generateWithAnthropic(
    input: GenerateJourneyInput,
  ): Promise<GeneratedJourney> {
    const model = this.modelLabel();
    const prompt = this.journeyPrompt(input);
    const content = await this.anthropicChat(prompt);
    return this.parseJourneyJson(content, model, input);
  }

  private journeyPrompt(input: GenerateJourneyInput): string {
    return `Create a personalized 14-day between-visit care journey.
Patient: ${input.patientName}
${input.specialization ? `Clinician specialty: ${input.specialization}` : ''}
Advisor brief: ${input.clientBrief}
${input.goalHint ? `Goal hint: ${input.goalHint}` : ''}

Return JSON with shape:
{
  "title": string,
  "goal": string,
  "steps": [
    {
      "dayOffset": number,
      "title": string,
      "description": string,
      "channel": "sms" | "in_person" | "self_care",
      "smsTemplate": string (optional, for sms channel)
    }
  ]
}
Include 5-8 steps. AI supports the human advisor — never replace clinical judgment.`;
  }

  private parseJourneyJson(
    raw: string,
    generatedBy: string,
    input: GenerateJourneyInput,
  ): GeneratedJourney {
    const cleaned = raw.replace(/```json\n?|\n?```/g, '').trim();
    try {
      const parsed = JSON.parse(cleaned) as GeneratedJourney;
      if (!parsed.title || !parsed.goal || !Array.isArray(parsed.steps)) {
        throw new Error('missing fields');
      }
      return { ...parsed, generatedBy };
    } catch {
      this.logger.warn(
        `Unusable journey JSON; using local plan. Raw: ${raw.slice(0, 200)}`,
      );
      return this.fallbackJourney(input);
    }
  }

  private async chatCompletions(
    userPrompt: string,
    system = 'You are a helpful assistant.',
  ): Promise<string> {
    const apiKey = this.config.get('ai.apiKey', { infer: true });
    const model = this.config.get('ai.model', { infer: true });
    const baseUrl = this.config.get('ai.baseUrl', { infer: true });
    const url = `${baseUrl}/chat/completions`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const err = await res.text();
      this.logger.error(`LLM chat error (${url}): ${err}`);
      throw new Error(`LLM request failed (${res.status})`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? '';
  }

  private async anthropicChat(userPrompt: string): Promise<string> {
    const apiKey = this.config.get('ai.apiKey', { infer: true });
    const model = this.config.get('ai.model', { infer: true });
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2000,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const err = await res.text();
      this.logger.error(`Anthropic error: ${err}`);
      throw new Error(`Anthropic request failed (${res.status})`);
    }
    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    return (
      data.content?.find((c) => c.type === 'text')?.text?.trim() ?? ''
    );
  }
}
