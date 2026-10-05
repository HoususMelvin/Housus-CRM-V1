export const PIPELINE_STAGES = [
  'New Request',
  'Applied',
  'Client Selected',
  'In Progress',
  'Docs Pending',
  'Closed',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export function canAdvance(from: string, to: string): boolean {
  const fromIndex = PIPELINE_STAGES.indexOf(from as PipelineStage);
  const toIndex = PIPELINE_STAGES.indexOf(to as PipelineStage);
  if (fromIndex === -1 || toIndex === -1) return false;
  return toIndex === fromIndex + 1;
}
