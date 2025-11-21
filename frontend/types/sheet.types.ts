import { Question } from "./question.types";
import { User } from "./user.types";

export interface Sheet {
  id: string;
  title: string;
  description?: string;
  courseId: string;
  creatorId: string;
  creator?: User;
  isPublic: boolean;
  questionIds: string[];
  questions?: Question[];
  questionCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSheetInput {
  title: string;
  description?: string;
  courseId: string;
  isPublic: boolean;
}

export interface UpdateSheetInput {
  title?: string;
  description?: string;
  isPublic?: boolean;
}

