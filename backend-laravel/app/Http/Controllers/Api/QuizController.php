<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Quiz;
use App\Models\Question;
use App\Models\Answer;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class QuizController extends Controller
{
    /**
     * Display a listing of quizzes.
     */
    public function index(Request $request)
    {
        $query = Quiz::with(['course', 'lesson', 'module', 'questions']);

        if ($request->has('course_id')) {
            $query->where('course_id', $request->course_id);
        }

        if ($request->has('lesson_id')) {
            $query->where('lesson_id', $request->lesson_id);
        }

        if ($request->has('module_id')) {
            $query->where('module_id', $request->module_id);
        }

        $quizzes = $query->get();
        return response()->json($quizzes);
    }

    /**
     * Store a newly created quiz.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'course_id' => 'nullable|exists:courses,id',
            'lesson_id' => 'nullable|exists:lessons,id',
            'section_id' => 'nullable|exists:lesson_sections,id',
            'module_id' => 'nullable|exists:modules,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'type' => 'nullable|string',
            'time_limit' => 'nullable|integer',
            'passing_score' => 'nullable|integer|min:0|max:100',
            'max_attempts' => 'nullable|integer|min:1',
            'show_correct_answers' => 'boolean',
            'show_answers' => 'boolean',
            'randomize_questions' => 'boolean',
            'is_published' => 'boolean',
            'questions' => 'nullable|array',
            'questions.*.question_text' => 'required|string',
            'questions.*.type' => 'required|string|in:multiple_choice,true_false,multi_select,fill_in_blank,matching',
            'questions.*.image_url' => 'nullable|url',
            'questions.*.explanation' => 'nullable|string',
            'questions.*.points' => 'required|integer|min:1',
            'questions.*.order' => 'nullable|integer',
            'questions.*.answers' => 'required|array|min:1',
            'questions.*.answers.*.answer_text' => 'required|string',
            'questions.*.answers.*.is_correct' => 'required|boolean',
            'questions.*.answers.*.order' => 'nullable|integer',
            'questions.*.matching_pairs' => 'nullable|array',
        ]);

        // Auto-derive course_id from section if not provided
        $courseId = $validated['course_id'] ?? null;
        if (!$courseId && isset($validated['section_id'])) {
            $section = \App\Models\LessonSection::with('lesson.module')->find($validated['section_id']);
            if ($section) {
                $courseId = $section->lesson->module->course_id;
                \Log::info("📚 Auto-derived course_id: {$courseId} from section {$validated['section_id']}");
            }
        }

        DB::beginTransaction();
        try {
            \Log::info("➕ Creating NEW quiz: {$validated['title']}");
            \Log::info("📋 Quiz data - section_id: " . ($validated['section_id'] ?? 'NULL') . ", lesson_id: " . ($validated['lesson_id'] ?? 'NULL'));
            
            $quiz = Quiz::create([
                'course_id' => $courseId,
                'lesson_id' => $validated['lesson_id'] ?? null,
                'section_id' => $validated['section_id'] ?? null,
                'module_id' => $validated['module_id'] ?? null,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'type' => $validated['type'] ?? 'quiz',
                'time_limit' => $validated['time_limit'] ?? null,
                'passing_score' => $validated['passing_score'] ?? 70,
                'max_attempts' => $validated['max_attempts'] ?? 3,
                'show_correct_answers' => $validated['show_correct_answers'] ?? $validated['show_answers'] ?? true,
                'randomize_questions' => $validated['randomize_questions'] ?? false,
                'is_published' => $validated['is_published'] ?? false,
            ]);

            \Log::info("✅ Quiz created with ID: {$quiz->id}");

            if (isset($validated['questions'])) {
                \Log::info('Processing questions, total count: ' . count($validated['questions']));
                
                foreach ($validated['questions'] as $index => $questionData) {
                    \Log::info('Creating question ' . ($index + 1) . ': ' . $questionData['question_text']);
                    
                    try {
                        $question = $quiz->questions()->create([
                            'question_text' => $questionData['question_text'],
                            'type' => $questionData['type'],
                            'image_url' => $questionData['image_url'] ?? null,
                            'explanation' => $questionData['explanation'] ?? null,
                            'points' => $questionData['points'],
                            'order' => $questionData['order'] ?? $index,
                            'matching_pairs' => $questionData['matching_pairs'] ?? null,
                        ]);

                        \Log::info('Question created with ID: ' . $question->id);

                        foreach ($questionData['answers'] as $answerIndex => $answerData) {
                            $question->answers()->create([
                                'answer_text' => $answerData['answer_text'],
                                'is_correct' => $answerData['is_correct'],
                                'order' => $answerData['order'] ?? $answerIndex,
                            ]);
                        }
                        
                        \Log::info('All answers created for question ' . $question->id);
                    } catch (\Exception $qe) {
                        \Log::error('Error creating question: ' . $qe->getMessage());
                        throw $qe;
                    }
                }
                
                \Log::info('All questions processed successfully');
            }

            DB::commit();
            return response()->json($quiz->load('questions.answers'), 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Failed to create quiz: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Display the specified quiz.
     */
    public function show(string $id)
    {
        $quiz = Quiz::with(['questions.answers', 'lesson', 'module'])->findOrFail($id);
        return response()->json($quiz);
    }

    /**
     * Update the specified quiz.
     */
    public function update(Request $request, string $id)
    {
        \Log::info("🔄 Quiz UPDATE called for ID: {$id}");
        $quiz = Quiz::findOrFail($id);
        \Log::info("📋 Existing quiz found: {$quiz->title} (ID: {$quiz->id})");
        \Log::info("❓ Current questions: " . $quiz->questions()->count());

        $validated = $request->validate([
            'course_id' => 'nullable|exists:courses,id',
            'lesson_id' => 'nullable|exists:lessons,id',
            'section_id' => 'nullable|exists:lesson_sections,id',
            'module_id' => 'nullable|exists:modules,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'type' => 'required|string',
            'time_limit' => 'nullable|integer',
            'passing_score' => 'required|integer|min:0|max:100',
            'max_attempts' => 'required|integer|min:1',
            'show_correct_answers' => 'boolean',
            'randomize_questions' => 'boolean',
            'is_published' => 'boolean',
            'questions' => 'nullable|array',
            'questions.*.id' => 'nullable|exists:questions,id',
            'questions.*.question_text' => 'required|string',
            'questions.*.type' => 'required|string|in:multiple_choice,true_false,multi_select,fill_in_blank,matching',
            'questions.*.image_url' => 'nullable|url',
            'questions.*.explanation' => 'nullable|string',
            'questions.*.points' => 'required|integer|min:1',
            'questions.*.order' => 'required|integer',
            'questions.*.answers' => 'required|array|min:1',
            'questions.*.answers.*.id' => 'nullable|exists:answers,id',
            'questions.*.answers.*.answer_text' => 'required|string',
            'questions.*.answers.*.is_correct' => 'required|boolean',
            'questions.*.answers.*.order' => 'required|integer',
            'questions.*.matching_pairs' => 'nullable|array',
        ]);

        // Auto-derive course_id from section if not provided
        $courseId = $validated['course_id'] ?? $quiz->course_id;
        if (!$courseId && isset($validated['section_id'])) {
            $section = \App\Models\LessonSection::with('lesson.module')->find($validated['section_id']);
            if ($section) {
                $courseId = $section->lesson->module->course_id;
                \Log::info("📚 Auto-derived course_id: {$courseId} from section {$validated['section_id']}");
            }
        }

        DB::beginTransaction();
        try {
            $quiz->update([
                'course_id' => $courseId,
                'lesson_id' => $validated['lesson_id'] ?? $quiz->lesson_id,
                'section_id' => $validated['section_id'] ?? $quiz->section_id,
                'module_id' => $validated['module_id'] ?? $quiz->module_id,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'type' => $validated['type'],
                'time_limit' => $validated['time_limit'] ?? null,
                'passing_score' => $validated['passing_score'],
                'max_attempts' => $validated['max_attempts'],
                'show_correct_answers' => $validated['show_correct_answers'] ?? true,
                'randomize_questions' => $validated['randomize_questions'] ?? false,
                'is_published' => $validated['is_published'] ?? false,
            ]);

            if (isset($validated['questions'])) {
                \Log::info("📝 Processing " . count($validated['questions']) . " questions");
                
                // Get existing question IDs
                $existingQuestionIds = $quiz->questions()->pluck('id')->toArray();
                \Log::info("🔍 Existing question IDs: " . implode(', ', $existingQuestionIds));
                
                $submittedQuestionIds = collect($validated['questions'])
                    ->pluck('id')
                    ->filter()
                    ->toArray();
                \Log::info("📤 Submitted question IDs: " . implode(', ', $submittedQuestionIds));

                // Delete questions that are not in the submitted data
                $questionsToDelete = array_diff($existingQuestionIds, $submittedQuestionIds);
                if (!empty($questionsToDelete)) {
                    \Log::info("🗑️ Deleting questions: " . implode(', ', $questionsToDelete));
                    Question::whereIn('id', $questionsToDelete)->delete();
                }

                foreach ($validated['questions'] as $index => $questionData) {
                    if (isset($questionData['id'])) {
                        // Update existing question
                        \Log::info("✏️ Updating question ID: {$questionData['id']}");
                        $question = Question::findOrFail($questionData['id']);
                        $question->update([
                            'question_text' => $questionData['question_text'],
                            'type' => $questionData['type'],
                            'image_url' => $questionData['image_url'] ?? null,
                            'explanation' => $questionData['explanation'] ?? null,
                            'points' => $questionData['points'],
                            'order' => $questionData['order'],
                            'matching_pairs' => $questionData['matching_pairs'] ?? null,
                        ]);
                    } else {
                        // Create new question
                        \Log::info("➕ Creating new question: " . substr($questionData['question_text'], 0, 50));
                        $question = $quiz->questions()->create([
                            'question_text' => $questionData['question_text'],
                            'type' => $questionData['type'],
                            'image_url' => $questionData['image_url'] ?? null,
                            'explanation' => $questionData['explanation'] ?? null,
                            'points' => $questionData['points'],
                            'order' => $questionData['order'],
                            'matching_pairs' => $questionData['matching_pairs'] ?? null,
                        ]);
                    }

                    // Handle answers
                    $existingAnswerIds = $question->answers()->pluck('id')->toArray();
                    $submittedAnswerIds = collect($questionData['answers'])
                        ->pluck('id')
                        ->filter()
                        ->toArray();

                    // Delete answers that are not in the submitted data
                    $answersToDelete = array_diff($existingAnswerIds, $submittedAnswerIds);
                    Answer::whereIn('id', $answersToDelete)->delete();

                    foreach ($questionData['answers'] as $answerData) {
                        if (isset($answerData['id'])) {
                            // Update existing answer
                            $answer = Answer::findOrFail($answerData['id']);
                            $answer->update([
                                'answer_text' => $answerData['answer_text'],
                                'is_correct' => $answerData['is_correct'],
                                'order' => $answerData['order'],
                            ]);
                        } else {
                            // Create new answer
                            $question->answers()->create([
                                'answer_text' => $answerData['answer_text'],
                                'is_correct' => $answerData['is_correct'],
                                'order' => $answerData['order'],
                            ]);
                        }
                    }
                }
            }

            DB::commit();
            \Log::info("✅ Quiz updated successfully! Quiz ID: {$quiz->id}, Total questions: " . $quiz->questions()->count());
            
            return response()->json($quiz->load('questions.answers'));
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error("❌ Quiz update failed: " . $e->getMessage());
            return response()->json(['error' => 'Failed to update quiz: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Remove the specified quiz.
     */
    public function destroy(string $id)
    {
        $quiz = Quiz::findOrFail($id);
        $quiz->delete();
        return response()->json(['message' => 'Quiz deleted successfully']);
    }

    /**
     * Submit quiz answers and calculate score.
     */
    public function submitQuiz(Request $request, string $id)
    {
        \Log::info('Quiz submission attempt', [
            'quiz_id' => $id,
            'user_id' => auth()->id(),
            'request_data' => $request->all()
        ]);

        $quiz = Quiz::with('questions.answers')->findOrFail($id);
        
        $validated = $request->validate([
            'enrollment_id' => 'required|exists:enrollments,id',
            'answers' => 'required|array',
            'answers.*.question_id' => 'required|exists:questions,id',
            'answers.*.answer_ids' => 'required|array',
            'answers.*.answer_ids.*' => 'exists:answers,id',
        ]);

        // Verify enrollment belongs to authenticated user
        $enrollment = \App\Models\Enrollment::findOrFail($validated['enrollment_id']);
        
        \Log::info('Enrollment check', [
            'enrollment_user_id' => $enrollment->user_id,
            'auth_user_id' => auth()->id(),
            'match' => $enrollment->user_id === auth()->id()
        ]);

        if ($enrollment->user_id !== auth()->id()) {
            \Log::warning('Unauthorized quiz submission attempt');
            return response()->json([
                'error' => 'Unauthorized. This enrollment does not belong to you.'
            ], 403);
        }

        // Check if already submitted (one-time only)
        $existingAttempt = QuizAttempt::where('user_id', auth()->id())
            ->where('quiz_id', $quiz->id)
            ->first();

        if ($existingAttempt) {
            return response()->json([
                'error' => 'You have already submitted this quiz. Only one submission is allowed.'
            ], 403);
        }

        $totalPoints = 0;
        $earnedPoints = 0;
        $results = [];

        foreach ($quiz->questions as $question) {
            $totalPoints += $question->points;
            
            $submittedAnswer = collect($validated['answers'])
                ->firstWhere('question_id', $question->id);

            if ($submittedAnswer) {
                $correctAnswerIds = $question->answers()
                    ->where('is_correct', true)
                    ->pluck('id')
                    ->sort()
                    ->values()
                    ->toArray();

                $submittedAnswerIds = collect($submittedAnswer['answer_ids'])
                    ->sort()
                    ->values()
                    ->toArray();

                $isCorrect = $correctAnswerIds === $submittedAnswerIds;

                if ($isCorrect) {
                    $earnedPoints += $question->points;
                }

                $results[] = [
                    'question_id' => $question->id,
                    'question_text' => $question->question_text,
                    'is_correct' => $isCorrect,
                    'points_earned' => $isCorrect ? $question->points : 0,
                    'points_possible' => $question->points,
                    'correct_answer_ids' => $quiz->show_correct_answers ? $correctAnswerIds : null,
                    'submitted_answer_ids' => $submittedAnswerIds,
                    'explanation' => $quiz->show_correct_answers ? $question->explanation : null,
                ];
            }
        }

        $score = $totalPoints > 0 ? round(($earnedPoints / $totalPoints) * 100, 2) : 0;
        $passed = $score >= $quiz->passing_score;

        // Save quiz attempt
        $attempt = QuizAttempt::create([
            'user_id' => auth()->id(),
            'quiz_id' => $quiz->id,
            'enrollment_id' => $validated['enrollment_id'],
            'attempt_number' => 1,
            'score' => $score,
            'earned_points' => $earnedPoints,
            'total_points' => $totalPoints,
            'passed' => $passed,
            'answers' => $validated['answers'],
            'results' => $results,
            'started_at' => now(),
            'completed_at' => now()
        ]);

        return response()->json([
            'attempt_id' => $attempt->id,
            'score' => $score,
            'earned_points' => $earnedPoints,
            'total_points' => $totalPoints,
            'passed' => $passed,
            'passing_score' => $quiz->passing_score,
            'attempt_number' => 1,
            'attempts_remaining' => 0,
            'results' => $results,
        ]);
    }

    /**
     * Get quiz attempts for a specific quiz (for teachers).
     */
    public function getQuizAttempts(string $id)
    {
        $quiz = Quiz::findOrFail($id);
        
        $attempts = QuizAttempt::where('quiz_id', $id)
            ->with(['user:id,name,email'])
            ->orderBy('completed_at', 'desc')
            ->get()
            ->map(function($attempt) {
                return [
                    'id' => $attempt->id,
                    'student_name' => $attempt->user->name,
                    'student_email' => $attempt->user->email,
                    'score' => $attempt->score,
                    'earned_points' => $attempt->earned_points,
                    'total_points' => $attempt->total_points,
                    'passed' => $attempt->passed,
                    'completed_at' => $attempt->completed_at,
                ];
            });

        return response()->json([
            'quiz' => $quiz,
            'attempts' => $attempts,
            'total_attempts' => $attempts->count(),
            'average_score' => $attempts->avg('score'),
            'pass_rate' => $attempts->count() > 0 
                ? round(($attempts->where('passed', true)->count() / $attempts->count()) * 100, 2)
                : 0,
        ]);
    }

    /**
     * Get quiz results/statistics.
     */
    public function getResults(string $id)
    {
        $quiz = Quiz::with(['questions.answers'])->findOrFail($id);
        
        return response()->json([
            'quiz' => $quiz,
            'total_questions' => $quiz->questions->count(),
            'total_points' => $quiz->questions->sum('points'),
        ]);
    }

    /**
     * Get student's own quiz attempt.
     */
    public function getMyAttempt(string $id)
    {
        $attempt = QuizAttempt::where('quiz_id', $id)
            ->where('user_id', auth()->id())
            ->first();

        return response()->json([
            'attempt' => $attempt
        ]);
    }

    /**
     * Create a question for a quiz.
     */
    public function storeQuestion(Request $request)
    {
        $validated = $request->validate([
            'quiz_id' => 'required|exists:quizzes,id',
            'question_text' => 'required|string',
            'question_type' => 'required|string|in:multiple_choice,true_false,multi_select,short_answer,fill_in_blank',
            'image_url' => 'nullable|url',
            'explanation' => 'nullable|string',
            'points' => 'required|integer|min:1',
            'order' => 'required|integer',
        ]);

        $question = Question::create([
            'quiz_id' => $validated['quiz_id'],
            'question_text' => $validated['question_text'],
            'type' => $validated['question_type'],
            'image_url' => $validated['image_url'] ?? null,
            'explanation' => $validated['explanation'] ?? null,
            'points' => $validated['points'],
            'order' => $validated['order'],
        ]);

        return response()->json($question, 201);
    }

    /**
     * Create an answer for a question.
     */
    public function storeAnswer(Request $request)
    {
        $validated = $request->validate([
            'question_id' => 'required|exists:questions,id',
            'answer_text' => 'required|string',
            'is_correct' => 'required|boolean',
            'order' => 'required|integer',
        ]);

        $answer = Answer::create([
            'question_id' => $validated['question_id'],
            'answer_text' => $validated['answer_text'],
            'is_correct' => $validated['is_correct'],
            'order' => $validated['order'],
        ]);

        return response()->json($answer, 201);
    }
}

