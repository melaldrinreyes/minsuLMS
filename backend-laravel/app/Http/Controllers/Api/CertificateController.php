<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use App\Models\Enrollment;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;

class CertificateController extends Controller
{
    /**
     * Get user's certificates
     */
    public function index(Request $request)
    {
        $certificates = Certificate::where('user_id', $request->user()->id)
            ->with('course')
            ->orderBy('issued_at', 'desc')
            ->get();

        return response()->json($certificates);
    }

    /**
     * Get specific certificate
     */
    public function show($id)
    {
        $certificate = Certificate::with(['user', 'course'])
            ->findOrFail($id);

        // Verify ownership or admin
        if ($certificate->user_id !== auth()->id() && auth()->user()->role !== 'admin') {
            abort(403, 'Unauthorized');
        }

        return response()->json($certificate);
    }

    /**
     * Generate certificate for completed course
     */
    public function generate(Request $request, $enrollmentId)
    {
        $enrollment = Enrollment::with(['course', 'progress'])
            ->findOrFail($enrollmentId);

        // Verify ownership
        if ($enrollment->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

        // Check if already has certificate
        $existingCert = Certificate::where('enrollment_id', $enrollmentId)->first();
        if ($existingCert) {
            return response()->json($existingCert);
        }

        // Verify course completion (100% progress)
        if ($enrollment->progress_percentage < 100) {
            return response()->json([
                'message' => 'Course must be 100% complete to generate certificate'
            ], 422);
        }

        // Calculate final grade from quiz attempts
        $quizAttempts = QuizAttempt::whereHas('quiz', function($query) use ($enrollment) {
            $query->where('course_id', $enrollment->course_id);
        })->where('user_id', $request->user()->id)
          ->whereNotNull('completed_at')
          ->get();

        $avgScore = $quizAttempts->avg('score') ?? 0;
        $gradeLetter = Certificate::calculateGradeLetter($avgScore);

        // Check passing grade
        if ($avgScore < 60) {
            return response()->json([
                'message' => 'Minimum 60% grade required to earn certificate'
            ], 422);
        }

        // Create certificate
        $certificate = Certificate::create([
            'user_id' => $request->user()->id,
            'course_id' => $enrollment->course_id,
            'enrollment_id' => $enrollmentId,
            'certificate_number' => Certificate::generateCertificateNumber(),
            'final_grade' => $avgScore,
            'grade_letter' => $gradeLetter,
            'issued_at' => now(),
            'course_details' => [
                'title' => $enrollment->course->title,
                'duration' => $enrollment->course->estimated_hours,
                'instructor' => $enrollment->course->instructor->name ?? 'N/A'
            ]
        ]);

        // Mark enrollment as completed
        $enrollment->update([
            'completed_at' => now(),
            'final_score' => $avgScore,
            'certificate_issued' => true
        ]);

        return response()->json($certificate, 201);
    }

    /**
     * Verify certificate by number
     */
    public function verify($certificateNumber)
    {
        $certificate = Certificate::with(['user', 'course'])
            ->where('certificate_number', $certificateNumber)
            ->first();

        if (!$certificate) {
            return response()->json(['message' => 'Certificate not found'], 404);
        }

        return response()->json([
            'valid' => true,
            'student_name' => $certificate->user->name,
            'course_title' => $certificate->course->title,
            'grade' => $certificate->grade_letter,
            'issued_at' => $certificate->issued_at->format('F d, Y'),
        ]);
    }
}
