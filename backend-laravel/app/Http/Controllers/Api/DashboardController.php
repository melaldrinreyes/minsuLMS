<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Progress;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Get student dashboard data.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $enrollments = Enrollment::where('user_id', $user->id)
            ->with(['course.modules', 'course.instructor'])
            ->where('status', 'active')
            ->get();

        $completedCourses = Enrollment::where('user_id', $user->id)
            ->where('status', 'completed')
            ->count();

        $totalHoursSpent = Progress::where('user_id', $user->id)
            ->sum('time_spent') / 3600; // Convert seconds to hours

        $recentProgress = Progress::where('user_id', $user->id)
            ->with(['lesson.module.course'])
            ->latest('updated_at')
            ->limit(5)
            ->get();

        return response()->json([
            'enrollments' => $enrollments,
            'completed_courses' => $completedCourses,
            'total_hours_spent' => round($totalHoursSpent, 1),
            'recent_progress' => $recentProgress,
            'certifications_earned' => $user->certifications_earned ?? [],
        ]);
    }

    /**
     * Get course statistics for instructor/admin.
     */
    public function courseStats(Request $request, $courseId)
    {
        $enrollmentCount = Enrollment::where('course_id', $courseId)->count();
        $activeStudents = Enrollment::where('course_id', $courseId)
            ->where('status', 'active')
            ->count();
        $completedStudents = Enrollment::where('course_id', $courseId)
            ->where('status', 'completed')
            ->count();
        
        $averageProgress = Enrollment::where('course_id', $courseId)
            ->avg('progress_percentage');

        return response()->json([
            'total_enrollments' => $enrollmentCount,
            'active_students' => $activeStudents,
            'completed_students' => $completedStudents,
            'average_progress' => round($averageProgress, 1),
        ]);
    }
}
