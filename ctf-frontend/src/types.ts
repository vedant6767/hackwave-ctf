export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type StageStatus = 'locked' | 'available' | 'completed';

export interface Stage {
  id: StageId;
  title: string;
  category: string;
  categoryColor: string;
  description: string;
  endpoint: string;
  icon: string;
  status: StageStatus;
  /** What the player must figure out and submit to unlock next stage */
  answerHint: string;
}

export interface VerifyResult {
  verified: boolean;
  unlocked?: number | null;
  message: string;
}

export interface SubmitResult {
  success: boolean;
  message: string;
  score?: number;
  rank?: string;
  time_seconds?: number;
}
