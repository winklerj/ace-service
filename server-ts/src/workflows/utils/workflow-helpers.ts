import { StepConfig as DBOSStepConfig } from '@dbos-inc/dbos-sdk';

// Workflow step configuration with retries
export interface StepConfig {
  name: string;
  retriesAllowed?: boolean;
  maxAttempts?: number;
  intervalSeconds?: number;
  backoffRate?: number;
}

// Convert our StepConfig to DBOS StepConfig
export function toDBOSStepConfig(config: StepConfig): DBOSStepConfig {
  return {
    retriesAllowed: config.retriesAllowed,
    maxAttempts: config.maxAttempts,
    intervalSeconds: config.intervalSeconds,
    backoffRate: config.backoffRate,
  };
}

// Standard step configuration for general operations
export function executeStep(config: Partial<StepConfig> = {}): DBOSStepConfig {
  return {
    retriesAllowed: config.retriesAllowed ?? false,
    maxAttempts: config.maxAttempts ?? 1,
    intervalSeconds: config.intervalSeconds ?? 1,
    backoffRate: config.backoffRate ?? 2,
  };
}

// LLM step configuration with longer retry delays
export function executeLLMStep(): DBOSStepConfig {
  return {
    retriesAllowed: true,
    maxAttempts: 3,
    intervalSeconds: 5,
    backoffRate: 2,
  };
}

// Database step configuration with shorter retry delays
export function executeDBStep(): DBOSStepConfig {
  return {
    retriesAllowed: true,
    maxAttempts: 2,
    intervalSeconds: 1,
    backoffRate: 1.5,
  };
}

// Workflow error handler
export class WorkflowError extends Error {
  constructor(
    message: string,
    public workflowId: string,
    public stepName?: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'WorkflowError';
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      workflowId: this.workflowId,
      stepName: this.stepName,
      originalError: this.originalError?.message,
    };
  }
}
