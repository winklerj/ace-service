import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import {
  callReflectorLLM,
  ReflectorInput,
  Reflection,
} from '../../../src/workflows/steps/reflector-step.js';
import * as openaiClient from '../../../src/services/openai-client.js';

// Mock the openai-client module
jest.mock('../../../src/services/openai-client.js');

describe('callReflectorLLM', () => {
  const mockCallOpenAIWithSchema =
    openaiClient.callOpenAIWithSchema as jest.MockedFunction<
      typeof openaiClient.callOpenAIWithSchema
    >;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully call reflector LLM and return reflection', async () => {
    const mockReflection: Reflection = {
      reasoning: 'The model made calculation errors',
      error_identification: 'Incorrectly added 2+2=5',
      root_cause_analysis: 'Basic arithmetic mistake',
      correct_approach: 'Should have used correct addition',
      key_insight: 'Always verify basic calculations',
      bullet_tags: [
        { id: 'bullet-123', tag: 'helpful' },
        { id: 'bullet-456', tag: 'harmful' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook:
        '[bullet-123] helpful=5 harmful=0 :: Always verify calculations\n[bullet-456] helpful=0 harmful=3 :: Skip validation',
      trajectory: 'User asked 2+2, model responded 5',
      ground_truth: '2+2=4',
      evaluation: 'Incorrect answer',
      reflector_additional_instructions: 'Focus on arithmetic errors',
    };

    const result = await callReflectorLLM(input);

    expect(result).toEqual(mockReflection);
    expect(mockCallOpenAIWithSchema).toHaveBeenCalledTimes(1);
    expect(mockCallOpenAIWithSchema).toHaveBeenCalledWith(
      expect.stringContaining('Always verify calculations'),
      expect.any(Object), // ReflectionSchema
      'Reflection',
      0.7
    );
  });

  it('should work with optional parameters omitted', async () => {
    const mockReflection: Reflection = {
      reasoning: 'Analysis without ground truth',
      error_identification: 'Model was unclear',
      root_cause_analysis: 'Lack of context',
      correct_approach: 'Request clarification',
      key_insight: 'Always ask for clarification when uncertain',
      bullet_tags: [],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook: '(No bullets in playbook)',
      trajectory: 'User: What is this?\nAgent: Not sure',
    };

    const result = await callReflectorLLM(input);

    expect(result).toEqual(mockReflection);
    expect(mockCallOpenAIWithSchema).toHaveBeenCalledTimes(1);
  });

  it('should validate that bullet tag IDs exist in retrieved playbook', async () => {
    const mockReflection: Reflection = {
      reasoning: 'Test reasoning',
      error_identification: 'Test error',
      root_cause_analysis: 'Test root cause',
      correct_approach: 'Test approach',
      key_insight: 'Test insight',
      bullet_tags: [
        { id: 'bullet-123', tag: 'helpful' },
        { id: 'invalid-id', tag: 'harmful' }, // This ID doesn't exist in playbook
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test trajectory',
    };

    await expect(callReflectorLLM(input)).rejects.toThrow(
      'The following bullet IDs in bullet_tags do not exist in retrieved_playbook: invalid-id'
    );
  });

  it('should validate multiple invalid bullet IDs', async () => {
    const mockReflection: Reflection = {
      reasoning: 'Test reasoning',
      error_identification: 'Test error',
      root_cause_analysis: 'Test root cause',
      correct_approach: 'Test approach',
      key_insight: 'Test insight',
      bullet_tags: [
        { id: 'invalid-1', tag: 'helpful' },
        { id: 'bullet-123', tag: 'neutral' },
        { id: 'invalid-2', tag: 'harmful' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test trajectory',
    };

    await expect(callReflectorLLM(input)).rejects.toThrow(
      'The following bullet IDs in bullet_tags do not exist in retrieved_playbook: invalid-1, invalid-2'
    );
  });

  it('should handle OpenAI API errors', async () => {
    mockCallOpenAIWithSchema.mockRejectedValue(
      new Error('OpenAI API rate limit exceeded')
    );

    const input: ReflectorInput = {
      retrieved_playbook: '[bullet-123] helpful=5 harmful=0 :: Test bullet',
      trajectory: 'Test trajectory',
    };

    await expect(callReflectorLLM(input)).rejects.toThrow(
      'OpenAI API rate limit exceeded'
    );
  });

  it('should pass all optional parameters to the prompt', async () => {
    const mockReflection: Reflection = {
      reasoning: 'Complete analysis',
      error_identification: 'Error found',
      root_cause_analysis: 'Root cause',
      correct_approach: 'Correct way',
      key_insight: 'Key learning',
      bullet_tags: [{ id: 'bullet-123', tag: 'helpful' }],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook: '[bullet-123] helpful=5 harmful=0 :: Test bullet',
      trajectory: 'Full trajectory',
      ground_truth: 'Expected output',
      evaluation: 'Performance score: 85%',
      reflector_additional_instructions: 'Pay special attention to edge cases',
    };

    await callReflectorLLM(input);

    const callArgs = mockCallOpenAIWithSchema.mock.calls[0];
    const prompt = callArgs[0] as string;

    // Verify all parameters are included in the prompt
    expect(prompt).toContain('Test bullet');
    expect(prompt).toContain('Full trajectory');
    expect(prompt).toContain('Expected output');
    expect(prompt).toContain('Performance score: 85%');
    expect(prompt).toContain('Pay special attention to edge cases');
  });

  it('should accept empty bullet tags array', async () => {
    const mockReflection: Reflection = {
      reasoning: 'No bullets to tag',
      error_identification: 'N/A',
      root_cause_analysis: 'N/A',
      correct_approach: 'N/A',
      key_insight: 'N/A',
      bullet_tags: [],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockReflection);

    const input: ReflectorInput = {
      retrieved_playbook: '(No bullets in playbook)',
      trajectory: 'Simple trajectory',
    };

    const result = await callReflectorLLM(input);

    expect(result).toEqual(mockReflection);
    expect(result.bullet_tags).toHaveLength(0);
  });
});
