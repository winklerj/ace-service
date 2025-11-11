// Workflow input/output type definitions

export interface LearnWorkflowInput {
  playbook_id: string;
  learn_job_id: string;
  user_message: string;
  trajectory: string;
  ground_truth?: string;
  evaluation?: string;
  reflector_additional_instructions?: string;
  curator_additional_instructions?: string;
}

export interface LearnWorkflowOutput {
  learn_job_id: string;
  status: 'completed' | 'failed';
  error?: string;
  reflection?: unknown;
  curation?: unknown;
}
