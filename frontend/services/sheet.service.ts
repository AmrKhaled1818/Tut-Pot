import { Sheet, CreateSheetInput, UpdateSheetInput, Question } from "@/types";
import { questionService } from "./question.service";

// Mock sheets data - Enhanced with more comprehensive test data
const mockSheets: Sheet[] = [
  {
    id: "sheet-1",
    title: "Array Problems - Week 1",
    description: "Basic array manipulation problems covering fundamentals",
    courseId: "course-1",
    creatorId: "ta-1",
    creator: { id: "ta-1", name: "TA User", email: "ta@bytebattle.com", role: "TA" as any, createdAt: new Date() },
    isPublic: true,
    questionIds: ["q-1", "q-2", "q-3", "q-8", "q-9"],
    questionCount: 5,
    createdAt: new Date("2024-11-01"),
    updatedAt: new Date("2024-11-05"),
  },
  {
    id: "sheet-2",
    title: "Linked Lists Practice",
    description: "Implementation and operations on linked lists with various scenarios",
    courseId: "course-1",
    creatorId: "ta-2",
    creator: { id: "ta-2", name: "TA John", email: "ta2@bytebattle.com", role: "TA" as any, createdAt: new Date() },
    isPublic: true,
    questionIds: ["q-4", "q-5", "q-10"],
    questionCount: 3,
    createdAt: new Date("2024-11-10"),
    updatedAt: new Date("2024-11-12"),
  },
  {
    id: "sheet-3",
    title: "Sorting Algorithms Quiz",
    description: "Test your understanding of sorting algorithms and their complexities",
    courseId: "course-1",
    creatorId: "ta-1",
    isPublic: false,
    questionIds: ["q-6", "q-7"],
    questionCount: 2,
    createdAt: new Date("2024-11-15"),
    updatedAt: new Date("2024-11-18"),
  },
  {
    id: "sheet-4",
    title: "Tree Traversal Problems",
    description: "Binary tree traversal techniques and implementations",
    courseId: "course-1",
    creatorId: "ta-2",
    creator: { id: "ta-2", name: "TA John", email: "ta2@bytebattle.com", role: "TA" as any, createdAt: new Date() },
    isPublic: true,
    questionIds: [],
    questionCount: 0,
    createdAt: new Date("2024-11-20"),
    updatedAt: new Date("2024-11-20"),
  },
  {
    id: "sheet-5",
    title: "Graph Algorithms",
    description: "BFS, DFS, and shortest path algorithms",
    courseId: "course-2",
    creatorId: "ta-1",
    isPublic: true,
    questionIds: [],
    questionCount: 0,
    createdAt: new Date("2024-11-22"),
    updatedAt: new Date("2024-11-22"),
  },
];

class SheetService {
  async getAllSheets(courseId: string): Promise<Sheet[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSheets.filter((s) => s.courseId === courseId);
  }

  async getMySheets(courseId: string, creatorId: string): Promise<Sheet[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSheets.filter(
      (s) => s.courseId === courseId && s.creatorId === creatorId
    );
  }

  async getPublicSheets(courseId: string, excludeCreatorId: string): Promise<Sheet[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return mockSheets.filter(
      (s) =>
        s.courseId === courseId &&
        s.isPublic &&
        s.creatorId !== excludeCreatorId
    );
  }

  async getSheetById(id: string): Promise<Sheet | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const sheet = mockSheets.find((s) => s.id === id);
    if (!sheet) return null;

    // Fetch questions if needed
    if (sheet.questionIds.length > 0 && !sheet.questions) {
      const questions = await Promise.all(
        sheet.questionIds.map((qId) => questionService.getQuestionById(qId))
      );
      sheet.questions = questions.filter((q) => q !== null) as Question[];
    }

    return sheet;
  }

  async createSheet(input: CreateSheetInput, creatorId: string): Promise<Sheet> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const newSheet: Sheet = {
      ...input,
      id: `sheet-${Date.now()}`,
      creatorId,
      questionIds: [],
      questionCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockSheets.push(newSheet);
    return newSheet;
  }

  async updateSheet(id: string, input: UpdateSheetInput): Promise<Sheet> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const sheetIndex = mockSheets.findIndex((s) => s.id === id);
    if (sheetIndex === -1) throw new Error("Sheet not found");

    mockSheets[sheetIndex] = {
      ...mockSheets[sheetIndex],
      ...input,
      updatedAt: new Date(),
    };
    return mockSheets[sheetIndex];
  }

  async deleteSheet(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = mockSheets.findIndex((s) => s.id === id);
    if (index !== -1) {
      mockSheets.splice(index, 1);
    }
  }

  async cloneSheet(id: string, newCreatorId: string): Promise<Sheet> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const originalSheet = mockSheets.find((s) => s.id === id);
    if (!originalSheet) throw new Error("Sheet not found");

    const clonedSheet: Sheet = {
      ...originalSheet,
      id: `sheet-${Date.now()}`,
      title: `${originalSheet.title} (Clone)`,
      creatorId: newCreatorId,
      isPublic: false, // Cloned sheets are private by default
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockSheets.push(clonedSheet);
    return clonedSheet;
  }
}

export const sheetService = new SheetService();

