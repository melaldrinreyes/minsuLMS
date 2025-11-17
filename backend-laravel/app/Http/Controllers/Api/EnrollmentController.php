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
                    $q->with('quiz.questions.answers')->orderBy('order');
                }]);
            },
            'course.modules.lessons.quiz.questions.answers',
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
}
