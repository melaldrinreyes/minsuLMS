<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Quiz;
use App\Models\Question;
use App\Models\Answer;
use App\Models\QuizAttempt;
use App\Models\Enrollment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class QuizController extends Controller
{
    /**
     * Get all quizzes (optionally filtered by course)
     */
    public function index(Request $request)
    {
        $query = Quiz::with(['questions.answers', 'section', 'lesson']);
        
        if ($request->has('course_id')) {
            $query->where('course_id', $request->course_id);
        }
        
        if ($request->has('section_id')) {
            $query->where('section_id', $request->section_id);
        }
        
        $quizzes = $query->get();
        
        return response()->json($quizzes);
    }

    /**
     * Get a single quiz with questions and answers
     */
    public function show($id)
    {
        $quiz = Quiz::with(['questions.answers', 'section', 'lesson'])->findOrFail($id);
        
        return response()->json($quiz);
    }

    /**
     * Create a new quiz
     */
    public function store(Request $request)
    {
        Log::info('Quiz creation request received', [
            'section_id' => $request->section_id,
            'lesson_id' => $request->lesson_id,
            'title' => $request->title,
            'questions_count' => count($request->questions ?? [])
        ]);

        try {
            $validated = $request->validate([
                'section_id' => 'required|exists:lesson_sections,id',
                'lesson_id' => 'required|exists:lessons,id',
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'type' => 'nullable|string',
                'time_limit' => 'nullable|integer',
                'passing_score' => 'required|integer|min:0|max:100',
                'max_attempts' => 'nullable|integer|min:1',
                'show_correct_answers' => 'boolean',
                'randomize_questions' => 'boolean',
                'is_published' => 'boolean',
                'questions' => 'required|array|min:1',
                'questions.*.question_text' => 'required|string',
                'questions.*.type' => 'required|in:multiple_choice,multi_select,true_false,matching',
                'questions.*.points' => 'nullable|integer|min:1',
                'questions.*.order' => 'nullable|integer',
                'questions.*.answers' => 'required_unless:questions.*.type,matching|array',
                'questions.*.matching_pairs' => 'required_if:questions.*.type,matching|array',
            ]);
            
            Log::info('Validation passed, creating quiz...');
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('Quiz validation failed', [
                'errors' => $e->errors(),
                'request_data' => $request->all()
            ]);
            throw $e;
        }

        DB::beginTransaction();
        try {
            // Get course_id and module_id from lesson
            $lesson = \App\Models\Lesson::findOrFail($validated['lesson_id']);
            $validated['course_id'] = $lesson->module->course_id;
            $validated['module_id'] = $lesson->module_id;

            // Create quiz
            $quiz = Quiz::create([
                'section_id' => $validated['section_id'],
                'lesson_id' => $validated['lesson_id'],
                'course_id' => $validated['course_id'],
                'module_id' => $validated['module_id'],
                'title' => $validated['title'],
                'description' => $validated['description'] ?? '',
                'type' => $validated['type'] ?? 'graded',
                'time_limit' => $validated['time_limit'],
                'passing_score' => $validated['passing_score'],
                'max_attempts' => $validated['max_attempts'],
                'show_correct_answers' => $validated['show_correct_answers'] ?? true,
                'randomize_questions' => $validated['randomize_questions'] ?? false,
                'is_published' => $validated['is_published'] ?? true,
            ]);

            Log::info('Quiz created', ['quiz_id' => $quiz->id, 'questions_count' => count($validated['questions'])]);

            // Create questions and answers
            foreach ($validated['questions'] as $index => $questionData) {
                $question = Question::create([
                    'quiz_id' => $quiz->id,
                    'question_text' => $questionData['question_text'],
                    'type' => $questionData['type'],
                    'points' => $questionData['points'] ?? 1,
                    'order' => $questionData['order'] ?? $index,
                    'matching_pairs' => $questionData['matching_pairs'] ?? null,
                ]);

                Log::info('Question created', [
                    'question_id' => $question->id,
                    'type' => $question->type,
                    'answers_count' => isset($questionData['answers']) ? count($questionData['answers']) : 0
                ]);

                // Create answers (not for matching type)
                if (isset($questionData['answers']) && is_array($questionData['answers'])) {
                    foreach ($questionData['answers'] as $ansIndex => $answerData) {
                        Answer::create([
                            'question_id' => $question->id,
                            'answer_text' => $answerData['answer_text'],
                            'is_correct' => $answerData['is_correct'] ?? false,
                            'order' => $answerData['order'] ?? $ansIndex,
                        ]);
                    }
                }
            }

            DB::commit();

            // Return quiz with relationships
            $quiz->load(['questions.answers']);
            
            return response()->json($quiz, 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error creating quiz', ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
            return response()->json(['message' => 'Error creating quiz: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Update a quiz
     */
    public function update(Request $request, $id)
    {
        $quiz = Quiz::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'type' => 'nullable|string',
            'time_limit' => 'nullable|integer',
            'passing_score' => 'sometimes|integer|min:0|max:100',
            'max_attempts' => 'nullable|integer|min:1',
            'show_correct_answers' => 'boolean',
            'randomize_questions' => 'boolean',
            'is_published' => 'boolean',
            'questions' => 'sometimes|array',
        ]);

        DB::beginTransaction();
        try {
            // Update quiz basic info
            $quiz->update($validated);

            // If questions are provided, update them
            if (isset($validated['questions'])) {
                // Delete old questions and answers
                foreach ($quiz->questions as $question) {
                    $question->answers()->delete();
                    $question->delete();
                }

                // Create new questions
                foreach ($validated['questions'] as $index => $questionData) {
                    $question = Question::create([
                        'quiz_id' => $quiz->id,
                        'question_text' => $questionData['question_text'],
                        'type' => $questionData['type'],
                        'points' => $questionData['points'] ?? 1,
                        'order' => $questionData['order'] ?? $index,
                        'matching_pairs' => $questionData['matching_pairs'] ?? null,
                    ]);

                    if (isset($questionData['answers']) && is_array($questionData['answers'])) {
                        foreach ($questionData['answers'] as $ansIndex => $answerData) {
                            Answer::create([
                                'question_id' => $question->id,
                                'answer_text' => $answerData['answer_text'],
                                'is_correct' => $answerData['is_correct'] ?? false,
                                'order' => $answerData['order'] ?? $ansIndex,
                            ]);
                        }
                    }
                }
            }

            DB::commit();

            $quiz->load(['questions.answers']);
            return response()->json($quiz);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error updating quiz', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Error updating quiz: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete a quiz
     */
    public function destroy($id)
    {
        $quiz = Quiz::findOrFail($id);
        
        DB::beginTransaction();
        try {
            // Delete all related data
            foreach ($quiz->questions as $question) {
                $question->answers()->delete();
                $question->delete();
            }
            
            $quiz->delete();
            
            DB::commit();
            return response()->json(['message' => 'Quiz deleted successfully']);
            
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Error deleting quiz'], 500);
        }
    }

    /**
     * Submit quiz answers
     */
    public function submitQuiz(Request $request, $id)
    {
        $quiz = Quiz::with(['questions.answers'])->findOrFail($id);
        $user = $request->user();

        $validated = $request->validate([
            'enrollment_id' => 'required|exists:enrollments,id',
            'answers' => 'required|array',
        ]);

        Log::info('Quiz submission received', [
            'quiz_id' => $id,
            'user_id' => $user->id,
            'answers_count' => count($validated['answers'])
        ]);

        // Check max attempts
        $attemptCount = QuizAttempt::where('quiz_id', $id)
            ->where('user_id', $user->id)
            ->count();

        if ($quiz->max_attempts && $attemptCount >= $quiz->max_attempts) {
            return response()->json(['message' => 'Maximum attempts reached'], 403);
        }

        // Calculate score
        $totalPoints = 0;
        $earnedPoints = 0;
        $results = [];

        foreach ($quiz->questions as $question) {
            $totalPoints += $question->points;
            $questionId = (string)$question->id;
            $userAnswer = $validated['answers'][$questionId] ?? null;

            $isCorrect = false;

            if ($question->type === 'multiple_choice' || $question->type === 'true_false') {
                $correctAnswer = $question->answers->where('is_correct', true)->first();
                if ($correctAnswer && $userAnswer == $correctAnswer->id) {
                    $isCorrect = true;
                    $earnedPoints += $question->points;
                }
            } elseif ($question->type === 'multi_select') {
                $correctAnswerIds = $question->answers->where('is_correct', true)->pluck('id')->toArray();
                $userAnswerArray = is_array($userAnswer) ? $userAnswer : [];
                
                sort($correctAnswerIds);
                sort($userAnswerArray);
                
                if ($correctAnswerIds === array_map('intval', $userAnswerArray)) {
                    $isCorrect = true;
                    $earnedPoints += $question->points;
                }
            } elseif ($question->type === 'matching') {
                // For matching, check if all pairs are correct
                $allCorrect = true;
                if (is_array($userAnswer) && $question->matching_pairs) {
                    foreach ($question->matching_pairs as $index => $pair) {
                        if (!isset($userAnswer[$index]) || $userAnswer[$index] != $index) {
                            $allCorrect = false;
                            break;
                        }
                    }
                } else {
                    $allCorrect = false;
                }
                
                if ($allCorrect) {
                    $isCorrect = true;
                    $earnedPoints += $question->points;
                }
            }

            $results[$questionId] = [
                'user_answer' => $userAnswer,
                'is_correct' => $isCorrect,
                'points_earned' => $isCorrect ? $question->points : 0,
            ];
        }

        $score = $totalPoints > 0 ? round(($earnedPoints / $totalPoints) * 100, 2) : 0;
        $passed = $score >= $quiz->passing_score;

        Log::info('Quiz graded', [
            'score' => $score,
            'earned_points' => $earnedPoints,
            'total_points' => $totalPoints,
            'passed' => $passed
        ]);

        // Save attempt
        $attempt = QuizAttempt::create([
            'user_id' => $user->id,
            'quiz_id' => $id,
            'enrollment_id' => $validated['enrollment_id'],
            'attempt_number' => $attemptCount + 1,
            'score' => $score,
            'earned_points' => $earnedPoints,
            'total_points' => $totalPoints,
            'passed' => $passed,
            'answers' => $validated['answers'],
            'results' => $results,
            'started_at' => now()->subMinutes(5), // Approximate
            'completed_at' => now(),
        ]);

        return response()->json([
            'attempt_id' => $attempt->id,
            'score' => $score,
            'earned_points' => $earnedPoints,
            'total_points' => $totalPoints,
            'passed' => $passed,
            'results' => $quiz->show_correct_answers ? $results : null,
            'attempt_number' => $attemptCount + 1,
            'max_attempts' => $quiz->max_attempts,
        ]);
    }

    /**
     * Get quiz attempts for a user
     */
    public function getMyAttempt(Request $request, $id)
    {
        $user = $request->user();
        
        $attempt = QuizAttempt::where('quiz_id', $id)
            ->where('user_id', $user->id)
            ->latest()
            ->first();

        if (!$attempt) {
            return response()->json(['attempt' => null]);
        }

        return response()->json(['attempt' => $attempt]);
    }

    /**
     * Get all attempts for a quiz (instructor only)
     */
    public function getQuizAttempts($id)
    {
        $attempts = QuizAttempt::where('quiz_id', $id)
            ->with('user:id,name,email')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($attempts);
    }
}

