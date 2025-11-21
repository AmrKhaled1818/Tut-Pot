export enum QuestionType {
  CODING = "CODING",
  MCQ = "MCQ",
  SHORT_ANSWER = "SHORT_ANSWER",
  DIAGRAM = "DIAGRAM",
}

export enum Difficulty {
  EASY = "EASY",
  MEDIUM = "MEDIUM",
  HARD = "HARD",
}

export enum SupportedLanguage {
  PYTHON = "python",
  CPP = "cpp",
  JAVA = "java",
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  points: number;
}

export interface MCQOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  sheetId: string;
  type: QuestionType;
  title: string;
  description: string;
  difficulty: Difficulty;
  points: number;
  tags: string[];
  language?: SupportedLanguage;
  starterCode?: string;
  testCases?: TestCase[];
  mcqOptions?: MCQOption[];
  constraints?: string;
  examples?: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateQuestionInput {
  sheetId: string;
  type: QuestionType;
  title: string;
  description: string;
  difficulty: Difficulty;
  points: number;
  tags?: string[];
  language?: SupportedLanguage;
  starterCode?: string;
  testCases?: TestCase[];
  mcqOptions?: MCQOption[];
  constraints?: string;
  examples?: Array<{
    input: string;
    output: string;
    explanation?: string;
  }>;
}

