"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { UserRole, Question, Difficulty } from "@/types";
import { questionService } from "@/services/question.service";
import { submissionService } from "@/services/submission.service";
import { gamificationService } from "@/services/gamification.service";
import { useAuth } from "@/lib/auth-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { XPBadge } from "@/components/ui/XPBadge";
import { CheckCircleIcon, XCircleIcon } from "@/components/icons";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

// Dynamically import Monaco Editor to avoid SSR issues
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

export default function QuestionSolvingPage() {
  const params = useParams();
  const { user } = useAuth();
  const sessionId = params.id as string;
  const questionId = params.qid as string;

  const [question, setQuestion] = useState<Question | null>(null);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [output, setOutput] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [xpGained, setXpGained] = useState<number | null>(null);

  useEffect(() => {
    if (questionId) {
      loadQuestion();
    }
  }, [questionId]);

  const loadQuestion = async () => {
    try {
      const data = await questionService.getQuestionById(questionId);
      if (data) {
        setQuestion(data);
        setCode(data.starterCode || "");
        setLanguage(data.language || "python");
      }
    } catch (error) {
      console.error("Failed to load question:", error);
    }
  };

  const handleRun = async () => {
    if (!question || !user) return;
    setRunning(true);
    setOutput(null);

    try {
      // Simulate code execution
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Mock output for demonstration
      setOutput({
        status: "RUNNING",
        testResults: question.testCases
          ?.filter((tc: any) => !tc.isHidden)
          .map((tc: any, idx: number) => ({
            testCaseId: tc.id,
            passed: Math.random() > 0.3,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: Math.random() > 0.3 ? tc.expectedOutput : "Wrong output",
            executionTime: 0.01 + Math.random() * 0.05,
            memoryUsed: 256 + Math.random() * 512,
          })) || [],
        executionTime: 0.05,
        memoryUsed: 1024,
      });
    } catch (error) {
      console.error("Failed to run code:", error);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!question || !user) return;
    setLoading(true);
    setOutput(null);

    try {
      let submissionInput: any = {
        questionId: question.id,
        sessionId,
      };

      if (question.type === "CODING") {
        submissionInput.code = code;
        submissionInput.language = language;
      } else if (question.type === "MCQ") {
        submissionInput.selectedOptionId = selectedOption;
      }

      const result = await submissionService.createSubmission(submissionInput);
      setOutput(result);

      // Handle success
      if (result.status === "PASSED") {
        // Add XP
        if (question.points > 0) {
          const xpAmount = question.points;
          await gamificationService.addXP(
            user.id,
            xpAmount,
            `Solved: ${question.title}`,
            sessionId,
            question.id
          );
          setXpGained(xpAmount);

          // Show confetti
          if (typeof window !== "undefined" && confetti) {
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ["#7C5BFF", "#B94BFF", "#4AC9FF", "#00D68F"],
            });
          }

          // Update streak
          await gamificationService.updateStreak(user.id, true);
        }
      } else {
        // Shake animation on failure
        const editor = document.getElementById("code-editor");
        if (editor) {
          editor.classList.add("shake");
          setTimeout(() => editor.classList.remove("shake"), 500);
        }
      }
    } catch (error) {
      console.error("Failed to submit:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!question) {
    return (
      <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-white text-xl">Loading...</div>
        </div>
      </ProtectedRoute>
    );
  }

  const difficultyColors: Record<Difficulty, string> = {
    [Difficulty.EASY]: "bg-success-green",
    [Difficulty.MEDIUM]: "bg-warning-yellow",
    [Difficulty.HARD]: "bg-fail-red",
  };

  return (
    <ProtectedRoute allowedRoles={[UserRole.STUDENT]}>
      <div className="min-h-screen bg-deep-navy p-4 lg:p-6">
        <div className="max-w-7xl mx-auto h-[calc(100vh-8rem)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
            {/* Left Panel - Problem Statement */}
            <GlassCard className="overflow-y-auto">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold text-white mb-2">
                      {question.title}
                    </h1>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${difficultyColors[question.difficulty] || difficultyColors[Difficulty.EASY]}`}
                      >
                        {question.difficulty}
                      </span>
                      <span className="text-gray-400 text-sm">
                        {question.points} points
                      </span>
                      {xpGained && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="inline-block"
                        >
                          <XPBadge xp={xpGained} size="sm" animated />
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="prose prose-invert max-w-none">
                  <p className="text-gray-300 whitespace-pre-wrap">
                    {question.description}
                  </p>
                </div>

                {/* Examples */}
                {question.examples && question.examples.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Examples
                    </h3>
                    {question.examples.map((example: any, idx: number) => (
                      <GlassCard key={idx} className="p-4 mb-3">
                        <div className="space-y-2 font-mono text-sm">
                          <div>
                            <span className="text-gray-400">Input: </span>
                            <span className="text-white">{example.input}</span>
                          </div>
                          <div>
                            <span className="text-gray-400">Output: </span>
                            <span className="text-white">{example.output}</span>
                          </div>
                          {example.explanation && (
                            <div className="text-gray-400 mt-2">
                              {example.explanation}
                            </div>
                          )}
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                )}

                {/* Constraints */}
                {question.constraints && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">
                      Constraints
                    </h3>
                    <p className="text-gray-300 font-mono text-sm">
                      {question.constraints}
                    </p>
                  </div>
                )}

                {/* MCQ Options */}
                {question.type === "MCQ" && question.mcqOptions && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">
                      Select an option
                    </h3>
                    <div className="space-y-2">
                      {question.mcqOptions.map((option: any) => (
                        <label
                          key={option.id}
                          className={`flex items-center p-3 rounded-lg cursor-pointer transition-all ${
                            selectedOption === option.id
                              ? "bg-purple-500/20 border-2 border-purple-500"
                              : "bg-white/5 border-2 border-transparent hover:bg-white/10"
                          }`}
                        >
                          <input
                            type="radio"
                            name="mcq-option"
                            value={option.id}
                            checked={selectedOption === option.id}
                            onChange={(e) => setSelectedOption(e.target.value)}
                            className="mr-3"
                          />
                          <span className="text-white">{option.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>

            {/* Right Panel - Code Editor / Submission */}
            <div className="flex flex-col space-y-4 h-full">
              {question.type === "CODING" && (
                <>
                  {/* Language Selector */}
                  <div className="flex items-center justify-between">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="python">Python</option>
                      <option value="cpp">C++</option>
                      <option value="java">Java</option>
                    </select>
                    <div className="flex gap-2">
                      <GradientButton
                        onClick={handleRun}
                        disabled={running}
                        variant="secondary"
                        size="sm"
                      >
                        {running ? "Running..." : "Run"}
                      </GradientButton>
                      <GradientButton
                        onClick={handleSubmit}
                        disabled={loading || running}
                        size="sm"
                      >
                        {loading ? "Submitting..." : "Submit"}
                      </GradientButton>
                    </div>
                  </div>

                  {/* Monaco Editor */}
                  <div
                    id="code-editor"
                    className="flex-1 rounded-lg overflow-hidden border border-white/10"
                  >
                    <MonacoEditor
                      height="100%"
                      language={language}
                      value={code}
                      onChange={(value) => setCode(value || "")}
                      theme="vs-dark"
                      options={{
                        minimap: { enabled: false },
                        fontSize: 14,
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        tabSize: 2,
                        wordWrap: "on",
                      }}
                    />
                  </div>
                </>
              )}

              {/* Output Panel */}
              {output && (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                  >
                    <GlassCard className="max-h-64 overflow-y-auto">
                      <div className="space-y-3">
                        <div
                          className={`flex items-center justify-between p-2 rounded-lg ${
                            output.status === "PASSED"
                              ? "bg-success-green/20"
                              : "bg-fail-red/20"
                          }`}
                        >
                          <span
                            className={`font-semibold flex items-center gap-2 ${
                              output.status === "PASSED"
                                ? "text-success-green"
                                : "text-fail-red"
                            }`}
                          >
                            {output.status === "PASSED" ? (
                              <>
                                <CheckCircleIcon size={20} color="currentColor" />
                                Passed
                              </>
                            ) : (
                              <>
                                <XCircleIcon size={20} color="currentColor" />
                                Failed
                              </>
                            )}
                          </span>
                          <span className="text-gray-400 text-sm">
                            Score: {output.score}/{output.maxScore}
                          </span>
                        </div>

                        {output.testResults && output.testResults.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-white">
                              Test Cases
                            </h4>
                            {output.testResults.map((test: any, idx: number) => (
                              <div
                                key={idx}
                                className={`p-3 rounded-lg border ${
                                  test.passed
                                    ? "bg-success-green/10 border-success-green/30"
                                    : "bg-fail-red/10 border-fail-red/30"
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span
                                    className={`font-semibold flex items-center gap-1 ${
                                      test.passed
                                        ? "text-success-green"
                                        : "text-fail-red"
                                    }`}
                                  >
                                    {test.passed ? (
                                      <CheckCircleIcon size={16} color="currentColor" />
                                    ) : (
                                      <XCircleIcon size={16} color="currentColor" />
                                    )}
                                    Test {idx + 1}: {test.passed ? "Passed" : "Failed"}
                                  </span>
                                  {test.executionTime && (
                                    <span className="text-xs text-gray-400">
                                      {test.executionTime.toFixed(2)}s
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs font-mono space-y-1">
                                  <div>
                                    <span className="text-gray-400">Input: </span>
                                    <span className="text-white">{test.input}</span>
                                  </div>
                                  <div>
                                    <span className="text-gray-400">
                                      Expected:{" "}
                                    </span>
                                    <span className="text-white">
                                      {test.expectedOutput}
                                    </span>
                                  </div>
                                  {test.actualOutput && (
                                    <div>
                                      <span className="text-gray-400">Got: </span>
                                      <span className="text-white">
                                        {test.actualOutput}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {output.executionTime && (
                          <div className="text-xs text-gray-400 pt-2 border-t border-white/10">
                            Execution Time: {output.executionTime.toFixed(2)}s
                            {output.memoryUsed && (
                              <> • Memory: {output.memoryUsed} KB</>
                            )}
                          </div>
                        )}
                      </div>
                    </GlassCard>
                  </motion.div>
                </AnimatePresence>
              )}

              {question.type === "MCQ" && (
                <GradientButton
                  onClick={handleSubmit}
                  disabled={loading || !selectedOption}
                  className="w-full"
                >
                  {loading ? "Submitting..." : "Submit Answer"}
                </GradientButton>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes shake {
          0%,
          100% {
            transform: translateX(0);
          }
          10%,
          30%,
          50%,
          70%,
          90% {
            transform: translateX(-5px);
          }
          20%,
          40%,
          60%,
          80% {
            transform: translateX(5px);
          }
        }
        .shake {
          animation: shake 0.5s;
        }
      `}</style>
    </ProtectedRoute>
  );
}

