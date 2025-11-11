import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import {
  callCuratorLLM,
  CuratorInput,
  Curation,
} from '../../../src/workflows/steps/curator-step.js';
import * as openaiClient from '../../../src/services/openai-client.js';

// Mock the openai-client module
jest.mock('../../../src/services/openai-client.js');

describe('callCuratorLLM', () => {
  const mockCallOpenAIWithSchema =
    openaiClient.callOpenAIWithSchema as jest.MockedFunction<
      typeof openaiClient.callOpenAIWithSchema
    >;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully call curator LLM and return curation with ADD operations', async () => {
    const mockCuration: Curation = {
      reasoning: 'Need to add new helpful bullets based on this success',
      operations: [
        { type: 'ADD', content: 'Always verify input before processing' },
        { type: 'ADD', content: 'Document edge cases clearly' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Improve the playbook',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Existing bullet',
      trajectory: 'User: Test\nAgent: Success',
      reflection: {
        reasoning: 'Good performance',
        error_identification: 'None',
        root_cause_analysis: 'N/A',
        correct_approach: 'Current approach is good',
        key_insight: 'Keep doing this',
        bullet_tags: [{ id: 'bullet-123', tag: 'helpful' }],
      },
    };

    const result = await callCuratorLLM(input);

    expect(result).toEqual(mockCuration);
    expect(mockCallOpenAIWithSchema).toHaveBeenCalledTimes(1);
    expect(mockCallOpenAIWithSchema).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object), // CurationSchema
      'Curation',
      0.7
    );
  });

  it('should handle UPDATE operations and validate bullet IDs', async () => {
    const mockCuration: Curation = {
      reasoning: 'Need to refine existing bullets',
      operations: [
        {
          type: 'UPDATE',
          bullet_id: 'bullet-123',
          content: 'Updated: Always verify input before processing',
        },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Update the playbook',
      global_playbook:
        '[bullet-123] helpful=5 harmful=0 :: Always verify input',
      trajectory: 'Test trajectory',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    const result = await callCuratorLLM(input);

    expect(result).toEqual(mockCuration);
  });

  it('should handle TAG operations and validate bullet IDs', async () => {
    const mockCuration: Curation = {
      reasoning: 'Tag bullets based on performance',
      operations: [
        { type: 'TAG', bullet_id: 'bullet-123', tag: 'helpful' },
        { type: 'TAG', bullet_id: 'bullet-456', tag: 'harmful' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Tag the playbook',
      global_playbook:
        '[bullet-123] helpful=5 harmful=0 :: Good bullet\n[bullet-456] helpful=0 harmful=3 :: Bad bullet',
      trajectory: 'Test trajectory',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [
          { id: 'bullet-123', tag: 'helpful' },
          { id: 'bullet-456', tag: 'harmful' },
        ],
      },
    };

    const result = await callCuratorLLM(input);

    expect(result).toEqual(mockCuration);
  });

  it('should handle REMOVE operations and validate bullet IDs', async () => {
    const mockCuration: Curation = {
      reasoning: 'Remove outdated or harmful bullets',
      operations: [{ type: 'REMOVE', bullet_id: 'bullet-123' }],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Clean up the playbook',
      global_playbook: '[bullet-123] helpful=0 harmful=5 :: Outdated bullet',
      trajectory: 'Test trajectory',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [{ id: 'bullet-123', tag: 'harmful' }],
      },
    };

    const result = await callCuratorLLM(input);

    expect(result).toEqual(mockCuration);
  });

  it('should handle mixed operation types', async () => {
    const mockCuration: Curation = {
      reasoning: 'Comprehensive playbook update',
      operations: [
        { type: 'ADD', content: 'New best practice' },
        {
          type: 'UPDATE',
          bullet_id: 'bullet-123',
          content: 'Updated bullet',
        },
        { type: 'TAG', bullet_id: 'bullet-456', tag: 'helpful' },
        { type: 'REMOVE', bullet_id: 'bullet-789' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Full playbook review',
      global_playbook:
        '[bullet-123] helpful=3 harmful=0 :: Old content\n[bullet-456] helpful=5 harmful=0 :: Good bullet\n[bullet-789] helpful=0 harmful=5 :: Bad bullet',
      trajectory: 'Complex trajectory',
      reflection: {
        reasoning: 'Comprehensive analysis',
        error_identification: 'Multiple issues',
        root_cause_analysis: 'Various causes',
        correct_approach: 'Multi-faceted approach',
        key_insight: 'Multiple insights',
        bullet_tags: [
          { id: 'bullet-456', tag: 'helpful' },
          { id: 'bullet-789', tag: 'harmful' },
        ],
      },
    };

    const result = await callCuratorLLM(input);

    expect(result).toEqual(mockCuration);
  });

  it('should throw error when UPDATE operation references non-existent bullet', async () => {
    const mockCuration: Curation = {
      reasoning: 'Update non-existent bullet',
      operations: [
        {
          type: 'UPDATE',
          bullet_id: 'invalid-id',
          content: 'This should fail',
        },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    await expect(callCuratorLLM(input)).rejects.toThrow(
      'The following bullet IDs in operations do not exist in global_playbook: UPDATE: invalid-id'
    );
  });

  it('should throw error when TAG operation references non-existent bullet', async () => {
    const mockCuration: Curation = {
      reasoning: 'Tag non-existent bullet',
      operations: [{ type: 'TAG', bullet_id: 'invalid-id', tag: 'helpful' }],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    await expect(callCuratorLLM(input)).rejects.toThrow(
      'The following bullet IDs in operations do not exist in global_playbook: TAG: invalid-id'
    );
  });

  it('should throw error when REMOVE operation references non-existent bullet', async () => {
    const mockCuration: Curation = {
      reasoning: 'Remove non-existent bullet',
      operations: [{ type: 'REMOVE', bullet_id: 'invalid-id' }],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    await expect(callCuratorLLM(input)).rejects.toThrow(
      'The following bullet IDs in operations do not exist in global_playbook: REMOVE: invalid-id'
    );
  });

  it('should throw error with multiple invalid bullet IDs', async () => {
    const mockCuration: Curation = {
      reasoning: 'Multiple invalid operations',
      operations: [
        {
          type: 'UPDATE',
          bullet_id: 'invalid-1',
          content: 'Invalid update',
        },
        { type: 'TAG', bullet_id: 'invalid-2', tag: 'helpful' },
        { type: 'REMOVE', bullet_id: 'invalid-3' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Valid bullet',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    await expect(callCuratorLLM(input)).rejects.toThrow(
      'The following bullet IDs in operations do not exist in global_playbook: UPDATE: invalid-1, TAG: invalid-2, REMOVE: invalid-3'
    );
  });

  it('should not validate bullet IDs for ADD operations', async () => {
    const mockCuration: Curation = {
      reasoning: 'Adding new bullets',
      operations: [
        { type: 'ADD', content: 'New bullet 1' },
        { type: 'ADD', content: 'New bullet 2' },
      ],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Add new bullets',
      global_playbook: '(No bullets in playbook)',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    // Should not throw even with empty playbook
    const result = await callCuratorLLM(input);
    expect(result).toEqual(mockCuration);
  });

  it('should work with optional curator_additional_instructions', async () => {
    const mockCuration: Curation = {
      reasoning: 'Following additional instructions',
      operations: [{ type: 'ADD', content: 'New specific bullet' }],
    };

    mockCallOpenAIWithSchema.mockResolvedValue(mockCuration);

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Test',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
      curator_additional_instructions: 'Focus on specific domain knowledge',
    };

    await callCuratorLLM(input);

    const callArgs = mockCallOpenAIWithSchema.mock.calls[0];
    const prompt = callArgs[0] as string;

    expect(prompt).toContain('Focus on specific domain knowledge');
  });

  it('should handle OpenAI API errors', async () => {
    mockCallOpenAIWithSchema.mockRejectedValue(new Error('OpenAI API timeout'));

    const input: CuratorInput = {
      user_message: 'Test',
      global_playbook: '[bullet-123] helpful=5 harmful=0 :: Test',
      trajectory: 'Test',
      reflection: {
        reasoning: 'Test',
        error_identification: 'Test',
        root_cause_analysis: 'Test',
        correct_approach: 'Test',
        key_insight: 'Test',
        bullet_tags: [],
      },
    };

    await expect(callCuratorLLM(input)).rejects.toThrow('OpenAI API timeout');
  });
});
