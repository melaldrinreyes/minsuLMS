<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Course;
use Illuminate\Http\Request;

class InstructorController extends Controller
{
    public function getEnrollments(Request $request)
    {
        $user = $request->user();
        
        // Get all courses by this instructor
        $courseIds = Course::where('instructor_id', $user->id)->pluck('id');
        
        // Get enrollments for these courses
        $query = Enrollment::with(['user', 'course.certification'])
            ->whereIn('course_id', $courseIds);
        
        // Filter by specific course if provided
        if ($request->has('course_id')) {
            $query->where('course_id', $request->course_id);
        }
        
        $enrollments = $query->orderBy('created_at', 'desc')->get();
        
        // Calculate progress percentage for each enrollment
        $enrollments->each(function ($enrollment) {
            $totalLessons = $enrollment->course->modules()
                ->withCount('lessons')
                ->get()
                ->sum('lessons_count');
            
            $completedLessons = $enrollment->progress()->count();
            
            $enrollment->progress_percentage = $totalLessons > 0 
                ? round(($completedLessons / $totalLessons) * 100) 
                : 0;
        });
        
        return response()->json($enrollments);
    }
    
    public function getStudentDetail(Request $request, $enrollmentId)
    {
        $user = $request->user();
        
        // Get the enrollment with detailed progress
        $enrollment = Enrollment::with([
            'user',
            'course.modules.lessons',
            'progress.lesson.module'
        ])->findOrFail($enrollmentId);
        
        // Verify this instructor owns the course
        if ($enrollment->course->instructor_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        // Get detailed progress information
        $modules = $enrollment->course->modules()->with('lessons')->get();
        $completedLessonIds = $enrollment->progress()->pluck('lesson_id')->toArray();
        
        $moduleProgress = $modules->map(function ($module) use ($completedLessonIds) {
            $totalLessons = $module->lessons->count();
            $completedLessons = $module->lessons->filter(function ($lesson) use ($completedLessonIds) {
                return in_array($lesson->id, $completedLessonIds);
            })->count();
            
            return [
                'module' => $module,
                'total_lessons' => $totalLessons,
                'completed_lessons' => $completedLessons,
                'progress_percentage' => $totalLessons > 0 
                    ? round(($completedLessons / $totalLessons) * 100) 
                    : 0,
            ];
        });
        
        return response()->json([
            'enrollment' => $enrollment,
            'module_progress' => $moduleProgress,
        ]);
    }
}
