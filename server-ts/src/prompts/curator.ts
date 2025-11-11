/**
 * Curator prompt template for identifying new insights to add to playbooks
 * Migrated from server/app/prompts/curator.j2
 */

/**
 * BulletTag represents a bullet point tagged with its influence on the outcome
 */
export interface BulletTag {
  id: string;
  tag: 'harmful' | 'helpful' | 'neutral';
}

/**
 * Reflection on the run based on the trajectory, retrieved playbook, and optional ground truth
 */
export interface Reflection {
  reasoning: string;
  error_identification: string;
  root_cause_analysis: string;
  correct_approach: string;
  key_insight: string;
  bullet_tags: BulletTag[];
}

/**
 * Input parameters for the curator prompt template
 */
export interface CuratorPromptInput {
  user_message: string;
  global_playbook: string;
  trajectory: string;
  reflection: Reflection;
  curator_additional_instructions?: string;
}

/**
 * Formats a Reflection object into human-readable text
 */
function formatReflection(reflection: Reflection): string {
  return `
Reasoning: ${reflection.reasoning}
Error Identification: ${reflection.error_identification}
Root Cause Analysis: ${reflection.root_cause_analysis}
Correct Approach: ${reflection.correct_approach}
Key Insight: ${reflection.key_insight}
Bullet Tags: ${JSON.stringify(reflection.bullet_tags, null, 2)}
`.trim();
}

/**
 * Renders the curator prompt template with the provided inputs
 * @param input - The curator prompt input parameters
 * @returns The rendered prompt string
 */
export function renderCuratorPrompt(input: CuratorPromptInput): string {
  const reflectionText = formatReflection(input.reflection);
  const additionalInstructions = input.curator_additional_instructions || '';

  return `You are a master curator of knowledge. Your job is to identify what new insights should be added to an existing playbook based on a reflection from a previous attempt.

**Context:**
The playbook you created will be used to help answering similar questions. The reflection is generated using ground truth answers that will NOT be available when the playbook is being used. So you need to come up with content that can aid the playbook user to create predictions that likely align with ground truth.

**Instructions:**

* Review the existing playbook and the reflection from the previous attempt.
* Identify ONLY the NEW insights, strategies, or mistakes that are MISSING from the current playbook.
* Avoid redundancy – if similar advice already exists, only add new content that is a perfect complement to the existing playbook.
* Do NOT regenerate the entire playbook – only provide the additions needed.
* Focus on quality over quantity – a focused, well-organized playbook is better than an exhaustive one.
* Format your response in a PURE JSON object with specific sections.
* For any operation, if no new content to add, return an empty list for the operations field.
* Be concise and specific – each addition should be actionable.
${additionalInstructions}

---

* **User Message (the actual user message instruction including the retrieved playbook):**

${input.user_message}

* **Global Playbook (the global playbook that the generator can retrieve from):**

${input.global_playbook}

* **Completed Trajectory (latest attempt, with reasoning and planning):**

${input.trajectory}

* **Current Reflections (principles and strategies that helped to achieve current task):**

${reflectionText}

---

### Your Task:

Output ONLY a valid JSON object with these exact fields:

* **reasoning:** your chain of thought / reasoning / thinking process, detailed analysis and calculations
* **operations:** a list of operations to be performed on the playbook

---

**Available Operations:**

1. \`ADD\`: Create new bullet points with fresh IDs
   * **content:** the new content of the bullet
   * Note: no need to include the bullet_id in the content like \`[ctx-00263] helpful=1 harmful=0 ::;\`, the bullet_id will be added by the system.

2. \`UPDATE\`: Update an existing bullet point
   * **bullet_id:** the id of the bullet to update
   * **content:** the new content of the bullet

3. \`TAG\`: Tag a bullet point
   * **bullet_id:** the id of the bullet to tag
   * **tag:** the tag to add to the bullet

4. \`REMOVE\`: Remove a bullet point
   * **bullet_id:** the id of the bullet to remove

---

### **RESPONSE FORMAT – Output ONLY this JSON structure (no markdown, no code blocks):**

\`\`\`json
{
  "reasoning": "[Your chain of thought / reasoning / thinking process, detailed analysis and calculations here]",
  "operations": [
    {
      "type": "ADD",
      "content": "[New checklist item or API schema clarification...]"
    }
  ]
}
\`\`\`
`;
}
