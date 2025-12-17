import {
  Question,
  CreateQuestionInput,
  QuestionType,
  Difficulty,
  SupportedLanguage,
} from "@/types";
import api from "@/lib/api";

// Helper to transform backend question to frontend Question
const transformQuestion = (backendQuestion: any): Question => {
  return {
    id: backendQuestion.id,
    sheetId: backendQuestion.sheetId,
    type: backendQuestion.type as QuestionType,
    title: backendQuestion.title,
    description: backendQuestion.description,
    difficulty: backendQuestion.difficulty as Difficulty,
    points: backendQuestion.points,
    tags: backendQuestion.tags || [],
    language: backendQuestion.language as SupportedLanguage | undefined,
    starterCode: backendQuestion.starterCode,
    testCases: backendQuestion.testCases?.map((tc: any) => ({
      id: tc.id,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      isHidden: tc.isHidden,
      points: tc.points,
    })),
    mcqOptions: backendQuestion.mcqOptions?.map((opt: any) => ({
      id: opt.id,
      text: opt.text,
      isCorrect: opt.isCorrect,
    })),
    constraints: backendQuestion.constraints,
    examples: backendQuestion.examples,
    createdAt: new Date(backendQuestion.createdAt),
    updatedAt: new Date(backendQuestion.updatedAt),
  };
};

class QuestionService {
  async getQuestionById(id: string): Promise<Question | null> {
    try {
      const response = await api.get<any>(`/questions/${id}`);
      return transformQuestion(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(
        error.response?.data?.message || "Failed to fetch question"
      );
    }
  }

  async getQuestionsBySheet(sheetId: string): Promise<Question[]> {
    try {
      const response = await api.get<any[]>("/questions", {
        params: { sheetId },
      });
      return response.data.map(transformQuestion);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch questions"
      );
    }
  }

  async createQuestion(input: CreateQuestionInput): Promise<Question> {
    try {
      const response = await api.post<any>("/questions", {
        sheetId: input.sheetId,
        type: input.type,
        title: input.title,
        description: input.description,
        difficulty: input.difficulty,
        points: input.points,
        tags: input.tags,
        language: input.language,
        starterCode: input.starterCode,
        constraints: input.constraints,
        examples: input.examples,
        testCases: input.testCases?.map((tc) => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
          points: tc.points,
        })),
        mcqOptions: input.mcqOptions?.map((opt) => ({
          text: opt.text,
          isCorrect: opt.isCorrect,
        })),
      });
      return transformQuestion(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to create question"
      );
    }
  }

  async updateQuestion(
    id: string,
    input: Partial<CreateQuestionInput>
  ): Promise<Question> {
    let updateData: any;
    try {
      updateData = { ...input };
      
      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      if (input.testCases) {
        updateData.testCases = input.testCases
          .filter((tc) => tc.input && tc.expectedOutput) // Only include valid test cases
          .map((tc) => ({
            input: String(tc.input).trim(),
            expectedOutput: String(tc.expectedOutput).trim(),
            isHidden: tc.isHidden ?? false,
            points: Number(tc.points) || 0, // Ensure points is a number
          }));
      }
      
      if (input.mcqOptions) {
        updateData.mcqOptions = input.mcqOptions
          .filter((opt) => opt.text && opt.text.trim()) // Only include valid options
          .map((opt) => ({
            text: String(opt.text).trim(),
            isCorrect: opt.isCorrect ?? false,
          }));
      }

      // Ensure examples are properly formatted
      if (input.examples) {
        updateData.examples = input.examples
          .filter((ex) => ex.input && ex.output)
          .map((ex) => ({
            input: String(ex.input).trim(),
            output: String(ex.output).trim(),
            explanation: ex.explanation ? String(ex.explanation).trim() : undefined,
          }));
      }

      console.log("Sending update request:", { id, updateData });
      const response = await api.patch<any>(`/questions/${id}`, updateData);
      return transformQuestion(response.data);
    } catch (error: any) {
      // Better error logging
      const errorData = error.response?.data || {};
      const errorMessage = 
        errorData.message || 
        errorData.error ||
        error.message || 
        "Failed to update question";
      
      console.error("Update question error:", {
        message: errorMessage,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: errorData,
        fullError: error,
        requestData: updateData,
      });
      
      throw new Error(errorMessage);
    }
  }

  async deleteQuestion(id: string): Promise<void> {
    try {
      await api.delete(`/questions/${id}`);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete question"
      );
    }
  }

  async searchQuestions(query: string, sheetId?: string): Promise<Question[]> {
    // Backend doesn't have search endpoint, so filter client-side
    const questions = sheetId
      ? await this.getQuestionsBySheet(sheetId)
      : await this.getQuestionsBySheet(""); // This won't work, need to get all

    return questions.filter(
      (q) =>
        q.title.toLowerCase().includes(query.toLowerCase()) ||
        q.description.toLowerCase().includes(query.toLowerCase()) ||
        q.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
    );
  }
}

export const questionService = new QuestionService();

