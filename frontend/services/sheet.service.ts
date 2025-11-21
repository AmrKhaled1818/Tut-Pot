import { Sheet, CreateSheetInput, UpdateSheetInput, Question } from "@/types";
import api from "@/lib/api";

// Helper to transform backend sheet to frontend Sheet
const transformSheet = (backendSheet: any): Sheet => {
  const questions = backendSheet.questions || [];
  const questionIds = questions.map((q: any) => q.id);

  return {
    id: backendSheet.id,
    title: backendSheet.title,
    description: backendSheet.description,
    courseId: backendSheet.courseId,
    creatorId: "", // Backend doesn't track creator, set empty
    isPublic: backendSheet.isPublic || false,
    questionIds,
    questions: questions.length > 0 ? questions : undefined,
    questionCount: questions.length,
    createdAt: new Date(backendSheet.createdAt),
    updatedAt: new Date(backendSheet.updatedAt),
  };
};

class SheetService {
  async getAllSheets(courseId: string): Promise<Sheet[]> {
    try {
      const response = await api.get<any[]>("/sheets", {
        params: { courseId },
      });
      return response.data.map(transformSheet);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch sheets"
      );
    }
  }

  async getMySheets(courseId: string, creatorId: string): Promise<Sheet[]> {
    // Backend doesn't filter by creator, so return all sheets for the course
    return this.getAllSheets(courseId);
  }

  async getPublicSheets(courseId: string, excludeCreatorId: string): Promise<Sheet[]> {
    const allSheets = await this.getAllSheets(courseId);
    return allSheets.filter((s) => s.isPublic);
  }

  async getSheetById(id: string): Promise<Sheet | null> {
    try {
      const response = await api.get<any>(`/sheets/${id}`);
      return transformSheet(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(
        error.response?.data?.message || "Failed to fetch sheet"
      );
    }
  }

  async createSheet(input: CreateSheetInput, creatorId: string): Promise<Sheet> {
    try {
      const response = await api.post<any>("/sheets", {
        title: input.title,
        description: input.description,
        courseId: input.courseId,
        isPublic: input.isPublic,
      });
      const sheet = transformSheet(response.data);
      // Set creatorId from parameter since backend doesn't track it
      return { ...sheet, creatorId };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to create sheet"
      );
    }
  }

  async updateSheet(id: string, input: UpdateSheetInput): Promise<Sheet> {
    try {
      const response = await api.patch<any>(`/sheets/${id}`, input);
      return transformSheet(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update sheet"
      );
    }
  }

  async deleteSheet(id: string): Promise<void> {
    try {
      await api.delete(`/sheets/${id}`);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete sheet"
      );
    }
  }

  async cloneSheet(id: string, newCreatorId: string): Promise<Sheet> {
    try {
      const response = await api.post<any>(`/sheets/${id}/clone`);
      const sheet = transformSheet(response.data);
      // Set creatorId from parameter
      return { ...sheet, creatorId: newCreatorId };
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to clone sheet"
      );
    }
  }
}

export const sheetService = new SheetService();

