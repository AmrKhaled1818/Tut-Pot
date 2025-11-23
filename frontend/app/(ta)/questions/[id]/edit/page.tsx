"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole, QuestionType, Difficulty, SupportedLanguage } from "@/types";
import { questionService } from "@/services/question.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { motion } from "framer-motion";

interface TestCaseInput {
  id?: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  points: number;
}

interface MCQOptionInput {
  id?: string;
  text: string;
  isCorrect: boolean;
}

interface ExampleInput {
  input: string;
  output: string;
  explanation?: string;
}

function EditQuestionPageContent() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const questionId = params.id as string;

  const [questionType, setQuestionType] = useState<QuestionType>(QuestionType.CODING);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    difficulty: Difficulty.EASY,
    points: 10,
    language: SupportedLanguage.PYTHON,
    starterCode: "",
    constraints: "",
    tags: "",
  });

  const [testCases, setTestCases] = useState<TestCaseInput[]>([
    { input: "", expectedOutput: "", isHidden: false, points: 0 },
  ]);

  const [mcqOptions, setMcqOptions] = useState<MCQOptionInput[]>([
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);

  const [examples, setExamples] = useState<ExampleInput[]>([
    { input: "", output: "", explanation: "" },
  ]);

  const [loading, setLoading] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (questionId) {
      loadQuestion();
    }
  }, [questionId]);

  const loadQuestion = async () => {
    setLoadingQuestion(true);
    try {
      const question = await questionService.getQuestionById(questionId);
      if (!question) {
        setError("Question not found");
        setLoadingQuestion(false);
        return;
      }

      // Populate form with existing question data
      setQuestionType(question.type);
      setFormData({
        title: question.title,
        description: question.description,
        difficulty: question.difficulty,
        points: question.points,
        language: question.language || SupportedLanguage.PYTHON,
        starterCode: question.starterCode || "",
        constraints: question.constraints || "",
        tags: question.tags?.join(", ") || "",
      });

      // Populate test cases
      if (question.testCases && question.testCases.length > 0) {
        setTestCases(
          question.testCases.map((tc) => ({
            id: tc.id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden,
            points: tc.points,
          }))
        );
      } else {
        setTestCases([{ input: "", expectedOutput: "", isHidden: false, points: 0 }]);
      }

      // Populate MCQ options
      if (question.mcqOptions && question.mcqOptions.length > 0) {
        setMcqOptions(
          question.mcqOptions.map((opt) => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
          }))
        );
      } else {
        setMcqOptions([
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ]);
      }

      // Populate examples
      if (question.examples && question.examples.length > 0) {
        setExamples(question.examples);
      } else {
        setExamples([{ input: "", output: "", explanation: "" }]);
      }
    } catch (error: any) {
      setError(error.message || "Failed to load question");
      console.error("Failed to load question:", error);
    } finally {
      setLoadingQuestion(false);
    }
  };

  const addTestCase = () => {
    setTestCases([...testCases, { input: "", expectedOutput: "", isHidden: false, points: 0 }]);
  };

  const removeTestCase = (index: number) => {
    setTestCases(testCases.filter((_, i) => i !== index));
  };

  const updateTestCase = (index: number, field: keyof TestCaseInput, value: any) => {
    const updated = [...testCases];
    updated[index] = { ...updated[index], [field]: value };
    setTestCases(updated);
  };

  const addMcqOption = () => {
    setMcqOptions([...mcqOptions, { text: "", isCorrect: false }]);
  };

  const removeMcqOption = (index: number) => {
    if (mcqOptions.length > 2) {
      setMcqOptions(mcqOptions.filter((_, i) => i !== index));
    }
  };

  const updateMcqOption = (index: number, field: keyof MCQOptionInput, value: any) => {
    const updated = [...mcqOptions];
    updated[index] = { ...updated[index], [field]: value };
    setMcqOptions(updated);
  };

  const addExample = () => {
    setExamples([...examples, { input: "", output: "", explanation: "" }]);
  };

  const removeExample = (index: number) => {
    setExamples(examples.filter((_, i) => i !== index));
  };

  const updateExample = (index: number, field: keyof ExampleInput, value: any) => {
    const updated = [...examples];
    updated[index] = { ...updated[index], [field]: value };
    setExamples(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionId || !user) {
      setError("Question ID and user information are required");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const tagsArray = formData.tags
        ? formData.tags.split(",").map((tag) => tag.trim()).filter((tag) => tag.length > 0)
        : [];

      const questionData: any = {
        type: questionType,
        title: formData.title,
        description: formData.description,
        difficulty: formData.difficulty,
        points: formData.points,
        tags: tagsArray,
      };

      if (questionType === QuestionType.CODING) {
        questionData.language = formData.language;
        questionData.starterCode = formData.starterCode || undefined;
        questionData.constraints = formData.constraints || undefined;
        questionData.testCases = testCases.filter(
          (tc) => tc.input && tc.expectedOutput
        );
        questionData.examples = examples.filter(
          (ex) => ex.input && ex.output
        );
      } else if (questionType === QuestionType.MCQ) {
        questionData.mcqOptions = mcqOptions.filter((opt) => opt.text);
        // Validate at least one correct option
        if (!questionData.mcqOptions.some((opt: MCQOptionInput) => opt.isCorrect)) {
          setError("At least one MCQ option must be marked as correct");
          setLoading(false);
          return;
        }
      }

      await questionService.updateQuestion(questionId, questionData);
      
      // Get the question to find the sheetId for redirect
      const updatedQuestion = await questionService.getQuestionById(questionId);
      if (updatedQuestion?.sheetId) {
        router.push(`/sheets/${updatedQuestion.sheetId}`);
      } else {
        router.back();
      }
    } catch (error: any) {
      setError(error.message || "Failed to update question. Please try again.");
      console.error("Failed to update question:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loadingQuestion) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
        <div className="min-h-screen bg-deep-navy flex items-center justify-center">
          <div className="text-white text-xl">Loading question...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={[UserRole.TA, UserRole.ADMIN]}>
      <div className="min-h-screen bg-deep-navy p-6 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl font-bold text-white mb-2">
              Edit Question
            </h1>
            <p className="text-gray-400">
              Update the question details
            </p>
          </motion.div>

          <GlassCard className="p-8">
            {error && (
              <div className="mb-6 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Question Type */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Question Type *
                </label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  required
                >
                  <option value={QuestionType.CODING}>Coding</option>
                  <option value={QuestionType.MCQ}>Multiple Choice (MCQ)</option>
                </select>
              </div>

              {/* Common Fields */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Question Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="e.g., Find Maximum Element"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description *
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="Describe the problem or question"
                  rows={4}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Difficulty *
                  </label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) =>
                      setFormData({ ...formData, difficulty: e.target.value as Difficulty })
                    }
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                    required
                  >
                    <option value={Difficulty.EASY}>Easy</option>
                    <option value={Difficulty.MEDIUM}>Medium</option>
                    <option value={Difficulty.HARD}>Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Points *
                  </label>
                  <input
                    type="number"
                    value={formData.points}
                    onChange={(e) =>
                      setFormData({ ...formData, points: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) =>
                    setFormData({ ...formData, tags: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                  placeholder="e.g., arrays, loops, recursion"
                />
              </div>

              {/* CODING Question Fields */}
              {questionType === QuestionType.CODING && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Programming Language *
                    </label>
                    <select
                      value={formData.language}
                      onChange={(e) =>
                        setFormData({ ...formData, language: e.target.value as SupportedLanguage })
                      }
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                      required
                    >
                      <option value={SupportedLanguage.PYTHON}>Python</option>
                      <option value={SupportedLanguage.CPP}>C++</option>
                      <option value={SupportedLanguage.JAVA}>Java</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Starter Code
                    </label>
                    <textarea
                      value={formData.starterCode}
                      onChange={(e) =>
                        setFormData({ ...formData, starterCode: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all font-mono text-sm"
                      placeholder="def function_name():\n    # Your code here\n    pass"
                      rows={6}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Constraints
                    </label>
                    <textarea
                      value={formData.constraints}
                      onChange={(e) =>
                        setFormData({ ...formData, constraints: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                      placeholder="e.g., 1 <= n <= 1000"
                      rows={2}
                    />
                  </div>

                  {/* Examples */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-300">
                        Examples
                      </label>
                      <GradientButton
                        type="button"
                        variant="secondary"
                        onClick={addExample}
                        className="text-xs"
                      >
                        + Add Example
                      </GradientButton>
                    </div>
                    {examples.map((example, idx) => (
                      <div key={idx} className="mb-4 p-4 rounded-lg bg-white/5 border border-white/10">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-gray-400">Example {idx + 1}</span>
                          {examples.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeExample(idx)}
                              className="text-red-400 hover:text-red-300 text-sm"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={example.input}
                            onChange={(e) => updateExample(idx, "input", e.target.value)}
                            className="w-full px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                            placeholder="Input"
                          />
                          <input
                            type="text"
                            value={example.output}
                            onChange={(e) => updateExample(idx, "output", e.target.value)}
                            className="w-full px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                            placeholder="Output"
                          />
                          <input
                            type="text"
                            value={example.explanation || ""}
                            onChange={(e) => updateExample(idx, "explanation", e.target.value)}
                            className="w-full px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                            placeholder="Explanation (optional)"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Test Cases */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-300">
                        Test Cases *
                      </label>
                      <GradientButton
                        type="button"
                        variant="secondary"
                        onClick={addTestCase}
                        className="text-xs"
                      >
                        + Add Test Case
                      </GradientButton>
                    </div>
                    {testCases.map((testCase, idx) => (
                      <div key={idx} className="mb-4 p-4 rounded-lg bg-white/5 border border-white/10">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-gray-400">Test Case {idx + 1}</span>
                          {testCases.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTestCase(idx)}
                              className="text-red-400 hover:text-red-300 text-sm"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={testCase.input}
                            onChange={(e) => updateTestCase(idx, "input", e.target.value)}
                            className="w-full px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                            placeholder="Input"
                            required
                          />
                          <input
                            type="text"
                            value={testCase.expectedOutput}
                            onChange={(e) => updateTestCase(idx, "expectedOutput", e.target.value)}
                            className="w-full px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                            placeholder="Expected Output"
                            required
                          />
                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-sm text-gray-300">
                              <input
                                type="checkbox"
                                checked={testCase.isHidden}
                                onChange={(e) => updateTestCase(idx, "isHidden", e.target.checked)}
                                className="w-4 h-4 rounded"
                              />
                              Hidden Test Case
                            </label>
                            <input
                              type="number"
                              value={testCase.points}
                              onChange={(e) => updateTestCase(idx, "points", parseInt(e.target.value) || 0)}
                              className="w-20 px-2 py-1 rounded bg-white/5 border border-white/10 text-white text-sm"
                              placeholder="Points"
                              min="0"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* MCQ Question Fields */}
              {questionType === QuestionType.MCQ && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-300">
                      MCQ Options * (at least 2, mark one as correct)
                    </label>
                    <GradientButton
                      type="button"
                      variant="secondary"
                      onClick={addMcqOption}
                      className="text-xs"
                    >
                      + Add Option
                    </GradientButton>
                  </div>
                  {mcqOptions.map((option, idx) => (
                    <div key={idx} className="mb-3 p-4 rounded-lg bg-white/5 border border-white/10">
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={option.text}
                          onChange={(e) => updateMcqOption(idx, "text", e.target.value)}
                          className="flex-1 px-3 py-2 rounded bg-white/5 border border-white/10 text-white text-sm placeholder-gray-500"
                          placeholder={`Option ${idx + 1}`}
                          required
                        />
                        <label className="flex items-center gap-2 text-sm text-gray-300 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={option.isCorrect}
                            onChange={(e) => {
                              // Uncheck other options if this one is checked
                              const updated = mcqOptions.map((opt, i) => ({
                                ...opt,
                                isCorrect: i === idx ? e.target.checked : false,
                              }));
                              setMcqOptions(updated);
                            }}
                            className="w-4 h-4 rounded"
                          />
                          Correct
                        </label>
                        {mcqOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeMcqOption(idx)}
                            className="text-red-400 hover:text-red-300 text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <GradientButton
                  type="submit"
                  className="flex-1"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Question"}
                </GradientButton>
                <GradientButton
                  type="button"
                  variant="secondary"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  Cancel
                </GradientButton>
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function EditQuestionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-deep-navy flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    }>
      <EditQuestionPageContent />
    </Suspense>
  );
}

