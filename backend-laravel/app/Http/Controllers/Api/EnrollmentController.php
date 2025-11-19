<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Course;
use Illuminate\Http\Request;

class EnrollmentController extends Controller
{
    /**
     * Get all enrollments for the authenticated user.
     */
    public function index(Request $request)
    {
        $enrollments = $request->user()
            ->enrollments()
            ->with(['course.modules', 'progress'])
            ->latest()
            ->get();

        return response()->json($enrollments);
    }

    /**
     * Enroll user in a course.
     */
    public function store(Request $request)
    {
        // Only students can enroll in courses
        if ($request->user()->role !== 'student') {
            return response()->json([
                'message' => 'Only students can enroll in courses. Instructors and admins have management access.'
            ], 403);
        }

        $validated = $request->validate([
            'course_id' => 'required|exists:courses,id',
        ]);

        $course = Course::findOrFail($validated['course_id']);

        // Check if already enrolled
        $existing = Enrollment::where('user_id', $request->user()->id)
            ->where('course_id', $course->id)
            ->first();

        if ($existing) {
            return response()->json([
                'message' => 'Already enrolled in this course',
                'enrollment' => $existing
            ], 409);
        }

        $enrollment = Enrollment::create([
            'user_id' => $request->user()->id,
            'course_id' => $course->id,
            'enrolled_at' => now(),
            'status' => 'active',
        ]);

        return response()->json([
            'message' => 'Successfully enrolled',
            'enrollment' => $enrollment->load('course')
        ], 201);
    }

    /**
     * Get enrollment details with progress.
     */
    public function show($id)
    {
        $enrollment = Enrollment::with([
            'course.modules.lessons' => function($query) {
                $query->with(['sections' => function($q) {
                    $q->with(['quiz' => function($quiz) {
                        $quiz->with('questions.answers');
                    }])->orderBy('order');
                }]);
            },
            'progress.lesson'
        ])->findOrFail($id);

        // Ensure user can only see their own enrollments
        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        return response()->json($enrollment);
    }

    /**
     * Update enrollment status.
     */
    public function update(Request $request, Enrollment $enrollment)
    {
        $validated = $request->validate([
            'status' => 'sometimes|in:active,completed,dropped',
        ]);

        $enrollment->update($validated);

        return response()->json($enrollment);
    }

    /**
     * Unenroll from course (drop).
     */
    public function destroy(Enrollment $enrollment)
    {
        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        $enrollment->update(['status' => 'dropped']);

        return response()->json([
            'message' => 'Successfully unenrolled from course'
        ]);
    }

    /**
     * Update screen time for enrollment.
     */
    public function updateScreenTime(Request $request, $enrollmentId)
    {
        $enrollment = Enrollment::findOrFail($enrollmentId);

        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'seconds' => 'required|integer|min:1|max:3600', // Max 1 hour per update
        ]);

        $enrollment->increment('total_screen_time', $validated['seconds']);
        $enrollment->update([
            'last_activity_at' => now(),
            'is_active' => true
        ]);

        return response()->json([
            'total_screen_time' => $enrollment->total_screen_time,
            'last_activity_at' => $enrollment->last_activity_at
        ]);
    }

    /**
     * Update activity status (active/inactive).
     */
    public function updateActivityStatus(Request $request, $enrollmentId)
    {
        $enrollment = Enrollment::findOrFail($enrollmentId);

        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'is_active' => 'required|boolean',
        ]);

        $enrollment->update([
            'is_active' => $validated['is_active'],
            'last_activity_at' => $validated['is_active'] ? now() : $enrollment->last_activity_at
        ]);

        return response()->json([
            'is_active' => $enrollment->is_active,
            'last_activity_at' => $enrollment->last_activity_at
        ]);
    }

    /**
     * Update continue learning position.
     */
    public function updateContinueLearning(Request $request, $enrollmentId)
    {
        $enrollment = Enrollment::findOrFail($enrollmentId);

        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'section_id' => 'nullable|exists:lesson_sections,id',
        ]);

        $enrollment->update([
            'last_lesson_id' => $validated['lesson_id'],
            'last_section_id' => $validated['section_id'] ?? null,
            'last_activity_at' => now()
        ]);

        return response()->json([
            'last_lesson_id' => $enrollment->last_lesson_id,
            'last_section_id' => $enrollment->last_section_id
        ]);
    }
}
