<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Progress;
use App\Models\Enrollment;
use App\Models\Lesson;
use Illuminate\Http\Request;

class ProgressController extends Controller
{
    /**
     * Mark section as complete.
     */
    public function updateSectionProgress(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'section_id' => 'required|integer',
        ]);

        $progress = Progress::firstOrCreate(
            [
                'user_id' => $request->user()->id,
                'lesson_id' => $validated['lesson_id'],
            ],
            [
                'enrollment_id' => $validated['enrollment_id'],
                'status' => 'in_progress',
                'completed_sections' => [],
            ]
        );

        $completedSections = $progress->completed_sections ?? [];
        if (!in_array($validated['section_id'], $completedSections)) {
            $completedSections[] = $validated['section_id'];
            $progress->update(['completed_sections' => $completedSections]);
        }

        return response()->json($progress);
    }

    /**
     * Update or create lesson progress.
     */
    public function updateLessonProgress(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'status' => 'required|in:not_started,in_progress,completed',
            'time_spent' => 'nullable|integer',
            'video_progress' => 'nullable|integer',
        ]);

        $progress = Progress::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'lesson_id' => $validated['lesson_id'],
            ],
            [
                'enrollment_id' => $validated['enrollment_id'],
                'status' => $validated['status'],
                'time_spent' => $validated['time_spent'] ?? 0,
                'video_progress' => $validated['video_progress'] ?? 0,
                'started_at' => $validated['status'] === 'in_progress' ? now() : null,
                'completed_at' => $validated['status'] === 'completed' ? now() : null,
            ]
        );

        // Update enrollment progress percentage
        $this->updateEnrollmentProgress($validated['enrollment_id']);

        return response()->json($progress);
    }

    /**
     * Get progress for a specific enrollment.
     */
    public function getEnrollmentProgress($enrollmentId)
    {
        $enrollment = Enrollment::with(['progress.lesson'])->findOrFail($enrollmentId);

        if ($enrollment->user_id !== auth()->id()) {
            abort(403, 'Unauthorized');
        }

        return response()->json($enrollment);
    }

    /**
     * Calculate and update overall enrollment progress.
     */
    private function updateEnrollmentProgress($enrollmentId)
    {
        $enrollment = Enrollment::with('course.modules.lessons')->findOrFail($enrollmentId);
        
        $totalLessons = 0;
        $completedLessons = 0;

        foreach ($enrollment->course->modules as $module) {
            $totalLessons += $module->lessons->count();
        }

        if ($totalLessons > 0) {
            $completedLessons = Progress::where('enrollment_id', $enrollmentId)
                ->where('status', 'completed')
                ->count();

            $progressPercentage = round(($completedLessons / $totalLessons) * 100);

            $enrollment->update([
                'progress_percentage' => $progressPercentage,
                'completed_at' => $progressPercentage === 100 ? now() : null,
                'status' => $progressPercentage === 100 ? 'completed' : 'active',
            ]);
        }
    }
}
