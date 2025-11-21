import {
  Session,
  SessionStatus,
  CreateSessionInput,
  SessionWithProgress,
} from "@/types";

// Mock sessions data - Enhanced with more comprehensive test data
const mockSessions: Session[] = [
  {
    id: "session-1",
    title: "Week 1 - Arrays Practice",
    description: "Practice problems on arrays and basic operations. Perfect for beginners!",
    courseId: "course-1",
    sheetIds: ["sheet-1"],
    status: SessionStatus.ACTIVE,
    opensAt: new Date("2024-12-01T09:00:00"),
    closesAt: new Date("2024-12-03T23:59:59"),
    timeLimitMinutes: 60,
    maxAttempts: 3,
    xpReward: 100,
    rules: "No external help allowed. Use only provided resources.",
    createdAt: new Date("2024-11-28"),
    updatedAt: new Date("2024-12-01"),
  },
  {
    id: "session-2",
    title: "Linked Lists Challenge",
    description: "Advanced problems on linked lists. Test your data structure knowledge!",
    courseId: "course-1",
    sheetIds: ["sheet-2"],
    status: SessionStatus.UPCOMING,
    opensAt: new Date("2024-12-05T09:00:00"),
    closesAt: new Date("2024-12-07T23:59:59"),
    timeLimitMinutes: 90,
    maxAttempts: 5,
    xpReward: 150,
    rules: "You have 90 minutes to complete all questions. Maximum 5 attempts per question.",
    createdAt: new Date("2024-11-30"),
    updatedAt: new Date("2024-12-01"),
  },
  {
    id: "session-3",
    title: "Sorting Quiz",
    description: "Test your knowledge of sorting algorithms and their complexities",
    courseId: "course-1",
    sheetIds: ["sheet-3"],
    status: SessionStatus.CLOSED,
    opensAt: new Date("2024-11-20T09:00:00"),
    closesAt: new Date("2024-11-22T23:59:59"),
    xpReward: 80,
    rules: "Closed session",
    createdAt: new Date("2024-11-18"),
    updatedAt: new Date("2024-11-22"),
  },
  {
    id: "session-4",
    title: "OOP Fundamentals Practice",
    description: "Object-oriented programming concepts and design patterns",
    courseId: "course-2",
    sheetIds: [],
    status: SessionStatus.UPCOMING,
    opensAt: new Date("2024-12-08T09:00:00"),
    closesAt: new Date("2024-12-10T23:59:59"),
    xpReward: 120,
    createdAt: new Date("2024-12-02"),
    updatedAt: new Date("2024-12-02"),
  },
  {
    id: "session-5",
    title: "Data Structures Comprehensive",
    description: "All major data structures in one session",
    courseId: "course-1",
    sheetIds: ["sheet-1", "sheet-2"],
    status: SessionStatus.ACTIVE,
    opensAt: new Date("2024-12-02T00:00:00"),
    closesAt: new Date("2024-12-06T23:59:59"),
    timeLimitMinutes: 120,
    maxAttempts: 3,
    xpReward: 200,
    rules: "Complete all questions within the time limit",
    createdAt: new Date("2024-12-01"),
    updatedAt: new Date("2024-12-02"),
  },
];

class SessionService {
  async getAllSessions(courseId?: string): Promise<Session[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (courseId) {
      return mockSessions.filter((s) => s.courseId === courseId);
    }
    return mockSessions;
  }

  async getSessionById(id: string): Promise<SessionWithProgress | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const session = mockSessions.find((s) => s.id === id);
    if (!session) return null;

    // Load sheets if needed
    if (session.sheetIds.length > 0 && !session.sheets) {
      const { sheetService } = await import("./sheet.service");
      const sheets = await Promise.all(
        session.sheetIds.map((sheetId) => sheetService.getSheetById(sheetId))
      );
      session.sheets = sheets.filter((s) => s !== null) as any;
    }

    // Calculate total questions from sheets
    const totalQuestions = session.sheets
      ? session.sheets.reduce((sum, sheet) => sum + (sheet.questionCount || 0), 0)
      : 0;

    // Mock progress data
    return {
      ...session,
      totalQuestions,
      attemptedQuestions: Math.floor(totalQuestions * 0.4),
      studentProgress: 40,
    };
  }

  async getActiveSessionsForStudent(studentId: string): Promise<Session[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const now = new Date();
    return mockSessions.filter(
      (s) =>
        s.status === SessionStatus.ACTIVE &&
        s.opensAt <= now &&
        s.closesAt >= now
    );
  }

  async createSession(input: CreateSessionInput): Promise<Session> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const now = new Date();
    let status = SessionStatus.DRAFT;
    if (input.opensAt <= now && input.closesAt >= now) {
      status = SessionStatus.ACTIVE;
    } else if (input.opensAt > now) {
      status = SessionStatus.UPCOMING;
    } else {
      status = SessionStatus.CLOSED;
    }

    const newSession: Session = {
      ...input,
      id: `session-${Date.now()}`,
      status,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockSessions.push(newSession);
    return newSession;
  }

  async updateSession(id: string, input: Partial<CreateSessionInput>): Promise<Session> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const sessionIndex = mockSessions.findIndex((s) => s.id === id);
    if (sessionIndex === -1) throw new Error("Session not found");

    const now = new Date();
    let status = mockSessions[sessionIndex].status;
    if (input.opensAt || input.closesAt) {
      const opensAt = input.opensAt || mockSessions[sessionIndex].opensAt;
      const closesAt = input.closesAt || mockSessions[sessionIndex].closesAt;
      if (opensAt <= now && closesAt >= now) {
        status = SessionStatus.ACTIVE;
      } else if (opensAt > now) {
        status = SessionStatus.UPCOMING;
      } else {
        status = SessionStatus.CLOSED;
      }
    }

    mockSessions[sessionIndex] = {
      ...mockSessions[sessionIndex],
      ...input,
      status,
      updatedAt: new Date(),
    };
    return mockSessions[sessionIndex];
  }

  async publishSession(id: string): Promise<Session> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const sessionIndex = mockSessions.findIndex((s) => s.id === id);
    if (sessionIndex === -1) throw new Error("Session not found");

    const now = new Date();
    const session = mockSessions[sessionIndex];
    let status = SessionStatus.DRAFT;
    if (session.opensAt <= now && session.closesAt >= now) {
      status = SessionStatus.ACTIVE;
    } else if (session.opensAt > now) {
      status = SessionStatus.UPCOMING;
    }

    mockSessions[sessionIndex] = {
      ...session,
      status,
      updatedAt: new Date(),
    };
    return mockSessions[sessionIndex];
  }

  async deleteSession(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = mockSessions.findIndex((s) => s.id === id);
    if (index !== -1) {
      mockSessions.splice(index, 1);
    }
  }
}

export const sessionService = new SessionService();

