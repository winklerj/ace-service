import { describe, it } from 'node:test';
import assert from 'node:assert';
import { extractPlaybookFromTrajectory } from '../trajectory-parser.js';

describe('extractPlaybookFromTrajectory', () => {
  it('should extract valid playbook content between markers', () => {
    const trajectory = `
Some text before the marker
**PLAYBOOK_BEGIN**
This is the playbook content
with multiple lines
**PLAYBOOK_END**
Some text after the marker
`;
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(
      result,
      'This is the playbook content\nwith multiple lines'
    );
  });

  it('should return (None) when no markers are present', () => {
    const trajectory = 'Just some regular text without any markers';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should return (None) when only begin marker is present', () => {
    const trajectory = `
Some text before the marker
**PLAYBOOK_BEGIN**
This content has no end marker
`;
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should return (None) when only end marker is present', () => {
    const trajectory = `
Some text before the marker
**PLAYBOOK_END**
This content has no begin marker
`;
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should handle empty content between markers', () => {
    const trajectory = '**PLAYBOOK_BEGIN****PLAYBOOK_END**';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should handle whitespace-only content between markers', () => {
    const trajectory = '**PLAYBOOK_BEGIN**   \n\t  **PLAYBOOK_END**';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should trim whitespace from extracted content', () => {
    const trajectory =
      '**PLAYBOOK_BEGIN**\n\n  Content with spaces  \n\n**PLAYBOOK_END**';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, 'Content with spaces');
  });

  it('should handle multiple occurrences and extract first match', () => {
    const trajectory = `
**PLAYBOOK_BEGIN**
First playbook
**PLAYBOOK_END**
**PLAYBOOK_BEGIN**
Second playbook
**PLAYBOOK_END**
`;
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, 'First playbook');
  });

  it('should handle empty trajectory string', () => {
    const trajectory = '';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, '(None)');
  });

  it('should handle markers with markdown content', () => {
    const trajectory =
      '**PLAYBOOK_BEGIN**\n# Playbook Title\n\n- Item 1\n- Item 2\n**PLAYBOOK_END**';
    const expected = '# Playbook Title\n\n- Item 1\n- Item 2';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, expected);
  });

  it('should handle content with partial marker strings', () => {
    const trajectory = `
Some text with **PLAYBOOK partial markers
**PLAYBOOK_BEGIN**
Actual content
**PLAYBOOK_END**
More text with END** fragments
`;
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, 'Actual content');
  });

  it('should handle content with special characters', () => {
    const trajectory =
      '**PLAYBOOK_BEGIN**\nContent with "quotes" and {braces} and $symbols\n**PLAYBOOK_END**';
    const expected = 'Content with "quotes" and {braces} and $symbols';
    const result = extractPlaybookFromTrajectory(trajectory);
    assert.strictEqual(result, expected);
  });
});
