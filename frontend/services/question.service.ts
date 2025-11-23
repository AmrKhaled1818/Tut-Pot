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

// Mock questions data - Enhanced with more comprehensive test data
const mockQuestions: Question[] = [
  {
    id: "q-1",
    sheetId: "sheet-1",
    type: QuestionType.CODING,
    title: "Find Maximum Element",
    description:
      "Write a function to find the maximum element in an array of integers.\n\nReturn the maximum value in the given array.",
    difficulty: Difficulty.EASY,
    points: 10,
    tags: ["arrays", "basics"],
    language: SupportedLanguage.PYTHON,
    starterCode: "def find_max(arr):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-1",
        input: "[1, 5, 3, 9, 2]",
        expectedOutput: "9",
        isHidden: false,
        points: 3,
      },
      {
        id: "tc-2",
        input: "[-10, -5, -1]",
        expectedOutput: "-1",
        isHidden: false,
        points: 3,
      },
      {
        id: "tc-3",
        input: "[100, 50, 75, 25]",
        expectedOutput: "100",
        isHidden: true,
        points: 4,
      },
    ],
    constraints: "1 <= arr.length <= 1000, -1000 <= arr[i] <= 1000",
    examples: [
      {
        input: "[1, 2, 3]",
        output: "3",
        explanation: "The maximum element is 3",
      },
      {
        input: "[5, 2, 8, 1]",
        output: "8",
        explanation: "8 is the largest number in the array",
      },
    ],
    createdAt: new Date("2024-11-01"),
    updatedAt: new Date("2024-11-01"),
  },
  {
    id: "q-2",
    sheetId: "sheet-1",
    type: QuestionType.MCQ,
    title: "Array Indexing",
    description: "What is the index of the first element in an array?",
    difficulty: Difficulty.EASY,
    points: 5,
    tags: ["arrays"],
    mcqOptions: [
      { id: "opt-1", text: "0", isCorrect: true },
      { id: "opt-2", text: "1", isCorrect: false },
      { id: "opt-3", text: "-1", isCorrect: false },
      { id: "opt-4", text: "First", isCorrect: false },
    ],
    createdAt: new Date("2024-11-01"),
    updatedAt: new Date("2024-11-01"),
  },
  {
    id: "q-3",
    sheetId: "sheet-1",
    type: QuestionType.CODING,
    title: "Reverse Array",
    description: "Write a function to reverse an array in-place. Modify the original array without creating a new one.",
    difficulty: Difficulty.MEDIUM,
    points: 15,
    tags: ["arrays", "two-pointers"],
    language: SupportedLanguage.PYTHON,
    starterCode: "def reverse_array(arr):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-4",
        input: "[1, 2, 3, 4, 5]",
        expectedOutput: "[5, 4, 3, 2, 1]",
        isHidden: false,
        points: 5,
      },
      {
        id: "tc-5",
        input: "['a', 'b', 'c']",
        expectedOutput: "['c', 'b', 'a']",
        isHidden: true,
        points: 10,
      },
    ],
    examples: [
      {
        input: "[1, 2, 3]",
        output: "[3, 2, 1]",
      },
    ],
    constraints: "1 <= arr.length <= 1000",
    createdAt: new Date("2024-11-02"),
    updatedAt: new Date("2024-11-02"),
  },
  {
    id: "q-4",
    sheetId: "sheet-2",
    type: QuestionType.CODING,
    title: "Linked List Node",
    description: "Implement a simple linked list node structure with initialization.",
    difficulty: Difficulty.MEDIUM,
    points: 20,
    tags: ["linked-list", "data-structures"],
    language: SupportedLanguage.PYTHON,
    starterCode:
      "class ListNode:\n    def __init__(self, val=0, next=None):\n        # Your code here\n        pass",
    testCases: [
      {
        id: "tc-6",
        input: "val=5",
        expectedOutput: "ListNode(val=5, next=None)",
        isHidden: false,
        points: 10,
      },
    ],
    examples: [
      {
        input: "val=10",
        output: "ListNode(val=10, next=None)",
        explanation: "Creates a node with value 10 and no next node",
      },
    ],
    createdAt: new Date("2024-11-10"),
    updatedAt: new Date("2024-11-10"),
  },
  {
    id: "q-5",
    sheetId: "sheet-2",
    type: QuestionType.CODING,
    title: "Delete Node from Linked List",
    description: "Delete a node with given value from a linked list. Return the head of the modified list.",
    difficulty: Difficulty.HARD,
    points: 25,
    tags: ["linked-list", "algorithms"],
    language: SupportedLanguage.PYTHON,
    starterCode:
      "def delete_node(head, val):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-7",
        input: "head=[1,2,3], val=2",
        expectedOutput: "[1,3]",
        isHidden: false,
        points: 12,
      },
      {
        id: "tc-8",
        input: "head=[1,2,3], val=5",
        expectedOutput: "[1,2,3]",
        isHidden: true,
        points: 13,
      },
    ],
    examples: [
      {
        input: "head=[1,2,3], val=2",
        output: "[1,3]",
        explanation: "Node with value 2 is removed",
      },
    ],
    constraints: "0 <= list length <= 1000",
    createdAt: new Date("2024-11-11"),
    updatedAt: new Date("2024-11-11"),
  },
  {
    id: "q-6",
    sheetId: "sheet-3",
    type: QuestionType.MCQ,
    title: "Bubble Sort Complexity",
    description: "What is the time complexity of bubble sort in the worst case?",
    difficulty: Difficulty.MEDIUM,
    points: 8,
    tags: ["sorting", "algorithms"],
    mcqOptions: [
      { id: "opt-5", text: "O(n)", isCorrect: false },
      { id: "opt-6", text: "O(n log n)", isCorrect: false },
      { id: "opt-7", text: "O(n²)", isCorrect: true },
      { id: "opt-8", text: "O(1)", isCorrect: false },
    ],
    createdAt: new Date("2024-11-15"),
    updatedAt: new Date("2024-11-15"),
  },
  {
    id: "q-7",
    sheetId: "sheet-3",
    type: QuestionType.CODING,
    title: "Implement Quick Sort",
    description: "Implement the quicksort algorithm to sort an array in ascending order.",
    difficulty: Difficulty.HARD,
    points: 30,
    tags: ["sorting", "algorithms", "recursion"],
    language: SupportedLanguage.PYTHON,
    starterCode:
      "def quicksort(arr):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-9",
        input: "[3, 1, 4, 1, 5, 9, 2, 6]",
        expectedOutput: "[1, 1, 2, 3, 4, 5, 6, 9]",
        isHidden: false,
        points: 15,
      },
      {
        id: "tc-10",
        input: "[5, 4, 3, 2, 1]",
        expectedOutput: "[1, 2, 3, 4, 5]",
        isHidden: true,
        points: 15,
      },
    ],
    examples: [
      {
        input: "[3, 1, 2]",
        output: "[1, 2, 3]",
        explanation: "Array sorted in ascending order",
      },
    ],
    constraints: "1 <= arr.length <= 1000",
    createdAt: new Date("2024-11-16"),
    updatedAt: new Date("2024-11-16"),
  },
  {
    id: "q-8",
    sheetId: "sheet-1",
    type: QuestionType.CODING,
    title: "Two Sum",
    description: "Given an array of integers and a target sum, find two numbers that add up to the target. Return their indices.",
    difficulty: Difficulty.MEDIUM,
    points: 20,
    tags: ["arrays", "hash-table"],
    language: SupportedLanguage.PYTHON,
    starterCode: "def two_sum(nums, target):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-11",
        input: "nums=[2,7,11,15], target=9",
        expectedOutput: "[0,1]",
        isHidden: false,
        points: 10,
      },
      {
        id: "tc-12",
        input: "nums=[3,2,4], target=6",
        expectedOutput: "[1,2]",
        isHidden: true,
        points: 10,
      },
    ],
    examples: [
      {
        input: "nums=[2,7,11,15], target=9",
        output: "[0,1]",
        explanation: "nums[0] + nums[1] = 2 + 7 = 9",
      },
    ],
    constraints: "2 <= nums.length <= 1000",
    createdAt: new Date("2024-11-03"),
    updatedAt: new Date("2024-11-03"),
  },
  {
    id: "q-9",
    sheetId: "sheet-1",
    type: QuestionType.MCQ,
    title: "Time Complexity Analysis",
    description: "What is the time complexity of binary search?",
    difficulty: Difficulty.MEDIUM,
    points: 6,
    tags: ["algorithms", "search"],
    mcqOptions: [
      { id: "opt-9", text: "O(n)", isCorrect: false },
      { id: "opt-10", text: "O(log n)", isCorrect: true },
      { id: "opt-11", text: "O(n²)", isCorrect: false },
      { id: "opt-12", text: "O(1)", isCorrect: false },
    ],
    createdAt: new Date("2024-11-04"),
    updatedAt: new Date("2024-11-04"),
  },
  {
    id: "q-10",
    sheetId: "sheet-2",
    type: QuestionType.CODING,
    title: "Merge Two Sorted Lists",
    description: "Merge two sorted linked lists and return it as a sorted list.",
    difficulty: Difficulty.MEDIUM,
    points: 22,
    tags: ["linked-list", "merge"],
    language: SupportedLanguage.PYTHON,
    starterCode: "def merge_lists(list1, list2):\n    # Your code here\n    pass",
    testCases: [
      {
        id: "tc-13",
        input: "list1=[1,2,4], list2=[1,3,4]",
        expectedOutput: "[1,1,2,3,4,4]",
        isHidden: false,
        points: 11,
      },
      {
        id: "tc-14",
        input: "list1=[], list2=[0]",
        expectedOutput: "[0]",
        isHidden: true,
        points: 11,
      },
    ],
    examples: [
      {
        input: "list1=[1,2], list2=[3,4]",
        output: "[1,2,3,4]",
        explanation: "Merged in sorted order",
      },
    ],
    constraints: "0 <= list lengths <= 50",
    createdAt: new Date("2024-11-12"),
    updatedAt: new Date("2024-11-12"),
  },
];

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
    try {
      const updateData: any = { ...input };
      if (input.testCases) {
        updateData.testCases = input.testCases.map((tc) => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
          points: tc.points,
        }));
      }
      if (input.mcqOptions) {
        updateData.mcqOptions = input.mcqOptions.map((opt) => ({
          text: opt.text,
          isCorrect: opt.isCorrect,
        }));
      }

      const response = await api.patch<any>(`/questions/${id}`, updateData);
      return transformQuestion(response.data);
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to update question"
      );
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

