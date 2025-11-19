<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Progress;
use App\Models\SectionProgress;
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

    /**
     * Update video progress (position and duration).
     */
    public function updateVideoProgress(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'video_position' => 'required|integer|min:0',
            'video_duration' => 'required|integer|min:0',
        ]);

        $progress = Progress::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'lesson_id' => $validated['lesson_id'],
            ],
            [
                'enrollment_id' => $validated['enrollment_id'],
                'status' => 'in_progress',
            ]
        );

        $progress->update([
            'video_position' => $validated['video_position'],
            'video_duration' => $validated['video_duration'],
            'video_completed' => $validated['video_position'] >= ($validated['video_duration'] * 0.9),
        ]);

        return response()->json($progress);
    }

    /**
     * Update section time tracking.
     */
    public function updateSectionTime(Request $request)
    {
        $validated = $request->validate([
            'section_id' => 'required|exists:lesson_sections,id',
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'time_spent' => 'required|integer|min:1|max:3600', // Max 1 hour per update
            'video_position' => 'nullable|integer|min:0',
            'video_duration' => 'nullable|integer|min:0',
        ]);

        $sectionProgress = SectionProgress::updateOrCreate(
            [
                'user_id' => $request->user()->id,
                'section_id' => $validated['section_id'],
            ],
            [
                'enrollment_id' => $validated['enrollment_id'],
                'lesson_id' => $validated['lesson_id'],
                'started_at' => now(),
            ]
        );

        // Increment time spent
        $sectionProgress->increment('time_spent', $validated['time_spent']);
        
        // Update video progress if provided
        if (isset($validated['video_position']) && isset($validated['video_duration'])) {
            $sectionProgress->update([
                'video_position' => $validated['video_position'],
                'video_duration' => $validated['video_duration'],
            ]);
        }
        
        $sectionProgress->update([
            'last_accessed_at' => now(),
            'is_active' => true
        ]);

        return response()->json($sectionProgress);
    }

    /**
     * Get section progress for a specific section.
     */
    public function getSectionProgress($sectionId)
    {
        $sectionProgress = SectionProgress::where('user_id', auth()->id())
            ->where('section_id', $sectionId)
            ->first();

        return response()->json($sectionProgress);
    }
}
