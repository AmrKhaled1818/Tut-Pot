import {
  Session,
  SessionStatus,
  CreateSessionInput,
  SessionWithProgress,
  Sheet,
} from "@/types";
import api from "@/lib/api";

// Helper to transform backend sheet to frontend Sheet (same as in sheet.service.ts)
const transformSheet = (backendSheet: any): Sheet => {
  const questions = backendSheet.questions || [];
  const questionIds = questions.map((q: any) => q.id);

  return {
    id: backendSheet.id,
    title: backendSheet.title,
    description: backendSheet.description,
    courseId: backendSheet.courseId,
    creatorId: backendSheet.creatorId || "",
    isPublic: backendSheet.isPublic || false,
    questionIds,
    questions: questions.length > 0 ? questions : undefined,
    questionCount: questions.length, // Calculate from questions array
    createdAt: new Date(backendSheet.createdAt),
    updatedAt: new Date(backendSheet.updatedAt),
  };
};

// Helper to transform backend session to frontend Session
const transformSession = (backendSession: any): Session => {
  const sheets = backendSession.sheets || [];
  const sheetIds = sheets.map((s: any) => s.id);
  
  // Transform sheets to include questionCount
  const transformedSheets = sheets.map(transformSheet);

  // Calculate total questions from all sheets
  const totalQuestions = transformedSheets.reduce((sum: number, sheet: any) => sum + (sheet.questionCount || 0), 0);

  // Ensure title is properly set - check if title exists and is not the ID
  let title = backendSession.title;
  
  // If title is missing, null, undefined, or equals the ID, use a fallback
  if (!title || title === backendSession.id || title.trim() === '') {
    console.warn('Session missing title, using fallback:', {
      id: backendSession.id,
      title: backendSession.title,
      fullSession: backendSession
    });
    title = `Session ${backendSession.id?.substring(0, 8) || 'Unknown'}`;
  }

  return {
    id: backendSession.id,
    title: title,
    description: backendSession.description,
    courseId: backendSession.courseId,
    sheetIds,
    sheets: transformedSheets.length > 0 ? transformedSheets : undefined,
    status: backendSession.status as SessionStatus,
    opensAt: new Date(backendSession.opensAt),
    closesAt: new Date(backendSession.closesAt),
    timeLimitMinutes: backendSession.timeLimitMinutes,
    maxAttempts: backendSession.maxAttempts,
    xpReward: backendSession.xpReward || 0,
    rules: backendSession.rules,
    createdAt: new Date(backendSession.createdAt),
    updatedAt: new Date(backendSession.updatedAt),
    // Include course info if available
    course: backendSession.course ? {
      id: backendSession.course.id,
      name: backendSession.course.name,
      code: backendSession.course.code,
    } : undefined,
    // Add totalQuestions for display in SessionCard
    totalQuestions,
  } as Session & { 
    course?: { id: string; name: string; code: string };
    totalQuestions?: number;
  };
};

class SessionService {
  async getAllSessions(courseId?: string): Promise<Session[]> {
    try {
      const params = courseId ? { courseId } : {};
      const response = await api.get<any[]>("/sessions", { params });
      return response.data.map(transformSession);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to fetch sessions"
      );
    }
  }

  async getSessionById(id: string): Promise<SessionWithProgress | null> {
    try {
      const response = await api.get<any>(`/sessions/${id}`);
      const session = transformSession(response.data);

      // Calculate total questions from sheets
      const totalQuestions = session.sheets
        ? session.sheets.reduce((sum, sheet) => sum + (sheet.questionCount || 0), 0)
        : 0;

      // TODO: Get actual progress from submissions API
      return {
        ...session,
        totalQuestions,
        attemptedQuestions: 0, // Will be calculated from submissions
        studentProgress: 0,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(
        error.response?.data?.message || "Failed to fetch session"
      );
    }
  }

  async getActiveSessionsForStudent(studentId: string): Promise<Session[]> {
    const allSessions = await this.getAllSessions();
    const now = new Date();
    return allSessions.filter(
      (s) =>
        s.status === SessionStatus.ACTIVE &&
        s.opensAt <= now &&
        s.closesAt >= now
    );
  }

  async createSession(input: CreateSessionInput): Promise<Session> {
    try {
      const response = await api.post<any>("/sessions", {
        title: input.title,
        description: input.description,
        courseId: input.courseId,
        sheetIds: input.sheetIds,
        opensAt: input.opensAt.toISOString(),
        closesAt: input.closesAt.toISOString(),
        timeLimitMinutes: input.timeLimitMinutes,
        maxAttempts: input.maxAttempts,
        xpReward: input.xpReward,
        rules: input.rules,
      });
      return transformSession(response.data);
    } catch (error: any) {
      console.error("Session creation error:", error);
      console.error("Error response:", error.response);
      const errorMessage = 
        error.response?.data?.message || 
        error.response?.data?.error ||
        error.message ||
        "Failed to create session";
      throw new Error(errorMessage);
    }
  }

  async updateSession(id: string, input: Partial<CreateSessionInput>): Promise<Session> {
    try {
      const updateData: any = { ...input };
      if (input.opensAt) updateData.opensAt = input.opensAt.toISOString();
      if (input.closesAt) updateData.closesAt = input.closesAt.toISOString();

      const response = await api.patch<any>(`/sessions/${id}`, updateData);
      return transformSession(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update session"
      );
    }
  }

  async publishSession(id: string): Promise<Session> {
    try {
      const response = await api.post<any>(`/sessions/${id}/publish`);
      return transformSession(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to publish session"
      );
    }
  }

  async deleteSession(id: string): Promise<void> {
    try {
      await api.delete(`/sessions/${id}`);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to delete session"
      );
    }
  }
}

export const sessionService = new SessionService();

