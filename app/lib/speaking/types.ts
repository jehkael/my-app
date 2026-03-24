export type DiffToken = {
  word: string;
  correct: boolean;
};

export type ThemeKey = "drama" | "kpop" | "daily";
export type DifficultyKey = "beginner" | "intermediate" | "advanced";

export type Mission = {
  id: string;
  situation: string;
  sentence: string;
  meaning: string;
  vibe?: string;
};

export type ChallengeResult = {
  missionId: string;
  theme: ThemeKey;
  difficulty: DifficultyKey;
  situation: string;
  sentence: string;
  transcript: string;
  score: number | null;
};

export type EvaluationState = {
  transcript: string;
  score: number | null;
  overallScore: number | null;
  accuracyScore: number | null;
  completenessScore: number | null;
  fluencyScore: number | null;
  feedback: string;
  error: string;
  spokenDiff: DiffToken[];
  missingWords: string[];
  suggestion: string;
  hasResult: boolean;
};