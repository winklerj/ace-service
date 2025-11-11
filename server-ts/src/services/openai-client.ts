import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY environment variable is required');
}

export const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 300000, // 5 minute timeout for LLM calls
  maxRetries: 2,
});

// Model configuration
export const OPENAI_MODEL = 'gpt-4o-2024-08-06';
export const DEFAULT_TEMPERATURE = 0.7;

// Helper for structured output parsing
export async function callOpenAIWithSchema<T>(
  prompt: string,
  schema: z.ZodSchema<T>,
  schemaName: string,
  temperature: number = DEFAULT_TEMPERATURE
): Promise<T> {
  const completion = await openaiClient.beta.chat.completions.parse({
    model: OPENAI_MODEL,
    messages: [{ role: 'user', content: prompt }],
    response_format: zodResponseFormat(schema, schemaName),
    temperature,
  });

  const message = completion.choices[0].message;

  if (message.refusal) {
    throw new Error(`OpenAI refused to respond: ${message.refusal}`);
  }

  if (!message.parsed) {
    throw new Error('Failed to parse OpenAI response');
  }

  return message.parsed;
}
