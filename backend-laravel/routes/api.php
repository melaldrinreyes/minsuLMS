                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        <?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CertificationController;
use App\Http\Controllers\Api\CertificationLevelController;
use App\Http\Controllers\Api\CertificationCategoryController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\EnrollmentController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\ProgressController;
use App\Http\Controllers\Api\LabController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\InstructorController;
use App\Http\Controllers\Api\ModuleController;
use App\Http\Controllers\Api\LessonController;
use App\Http\Controllers\Api\LessonSectionController;
use App\Http\Controllers\Api\CertificateController;
use App\Http\Controllers\Api\NoteController;
use App\Http\Controllers\Api\BookmarkController;

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Public course browsing
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{slug}', [CourseController::class, 'show']);
Route::get('/certifications', [CertificationController::class, 'index']);
Route::get('/certifications/{id}', [CertificationController::class, 'show']);
Route::get('/certification-levels', [CertificationLevelController::class, 'index']);
Route::get('/certification-categories', [CertificationCategoryController::class, 'index']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    
    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/dashboard/course-stats/{courseId}', [DashboardController::class, 'courseStats']);
    
    // Enrollments
    Route::apiResource('enrollments', EnrollmentController::class);
    
    // Progress tracking
    Route::post('/progress/lesson', [ProgressController::class, 'updateLessonProgress']);
    Route::post('/progress/section', [ProgressController::class, 'updateSectionProgress']);
    Route::post('/progress/video', [ProgressController::class, 'updateVideoProgress']);
    Route::post('/progress/section-time', [ProgressController::class, 'updateSectionTime']);
    Route::get('/progress/section/{sectionId}', [ProgressController::class, 'getSectionProgress']);
    Route::get('/progress/enrollment/{enrollmentId}', [ProgressController::class, 'getEnrollmentProgress']);
    
    // Certificates
    Route::get('/certificates', [CertificateController::class, 'index']);
    Route::get('/certificates/{id}', [CertificateController::class, 'show']);
    Route::post('/certificates/generate/{enrollmentId}', [CertificateController::class, 'generate']);
    Route::get('/certificates/verify/{certificateNumber}', [CertificateController::class, 'verify']);
    
    // Notes
    Route::get('/notes', [NoteController::class, 'index']);
    Route::post('/notes', [NoteController::class, 'store']);
    Route::put('/notes/{id}', [NoteController::class, 'update']);
    Route::delete('/notes/{id}', [NoteController::class, 'destroy']);
    
    // Bookmarks
    Route::get('/bookmarks', [BookmarkController::class, 'index']);
    Route::post('/bookmarks/toggle', [BookmarkController::class, 'toggle']);
    Route::get('/bookmarks/check/{lessonId}', [BookmarkController::class, 'check']);
    
    // Screen Time Tracking
    Route::post('/enrollments/{enrollmentId}/update-screen-time', [EnrollmentController::class, 'updateScreenTime']);
    Route::post('/enrollments/{enrollmentId}/activity-status', [EnrollmentController::class, 'updateActivityStatus']);
    Route::post('/enrollments/{enrollmentId}/continue-learning', [EnrollmentController::class, 'updateContinueLearning']);
    
    // Quizzes
    Route::get('/quizzes', [QuizController::class, 'index']);
    Route::get('/quizzes/{quiz}', [QuizController::class, 'show']);
    Route::post('/quizzes/{quiz}/submit', [QuizController::class, 'submitQuiz']);
    Route::get('/quizzes/{quiz}/my-attempt', [QuizController::class, 'getMyAttempt']);
    Route::get('/quizzes/{quiz}/attempts', [QuizController::class, 'getQuizAttempts']);
    
    // Labs
    Route::apiResource('labs', LabController::class);
    Route::post('/labs/{lab}/submit', [LabController::class, 'submitLab']);
    Route::get('/labs/{lab}/submissions', [LabController::class, 'getSubmissions']);
    
    // Admin/Instructor routes
    Route::middleware('role:admin,instructor')->group(function () {
        Route::apiResource('courses', CourseController::class)->except(['index', 'show']);
        
        // Quiz management
        Route::post('/quizzes', [QuizController::class, 'store']);
        Route::put('/quizzes/{quiz}', [QuizController::class, 'update']);
        Route::delete('/quizzes/{quiz}', [QuizController::class, 'destroy']);
        
        // Module management
        Route::get('/courses/{courseId}/modules', [ModuleController::class, 'index']);
        Route::post('/courses/{courseId}/modules', [ModuleController::class, 'store']);
        Route::put('/modules/{id}', [ModuleController::class, 'update']);
        Route::delete('/modules/{id}', [ModuleController::class, 'destroy']);
        
        // Lesson management
        Route::post('/modules/{moduleId}/lessons', [LessonController::class, 'store']);
        Route::put('/lessons/{id}', [LessonController::class, 'update']);
        Route::delete('/lessons/{id}', [LessonController::class, 'destroy']);
        
        // Lesson section management
        Route::get('/lessons/{lessonId}/sections', [LessonSectionController::class, 'index']);
        Route::post('/lessons/{lessonId}/sections', [LessonSectionController::class, 'store']);
        Route::put('/lesson-sections/{id}', [LessonSectionController::class, 'update']);
        Route::delete('/lesson-sections/{id}', [LessonSectionController::class, 'destroy']);
        
        // Instructor routes
        Route::get('/instructor/enrollments', [InstructorController::class, 'getEnrollments']);
        Route::get('/instructor/enrollments/{enrollmentId}', [InstructorController::class, 'getStudentDetail']);
    });
    
    // Admin only routes
    Route::middleware('role:admin')->group(function () {
        // Certification management (Admin only)
        Route::apiResource('certifications', CertificationController::class)->except(['index', 'show']);
        Route::apiResource('certification-levels', CertificationLevelController::class)->except(['index']);
        Route::apiResource('certification-categories', CertificationCategoryController::class)->except(['index']);
        
        // User management
        Route::get('/admin/users', [UserController::class, 'index']);
        Route::post('/admin/users', [UserController::class, 'store']);
        Route::get('/admin/users/{id}', [UserController::class, 'show']);
        Route::put('/admin/users/{id}', [UserController::class, 'update']);
        Route::delete('/admin/users/{id}', [UserController::class, 'destroy']);
        Route::post('/admin/users/{userId}/transfer-courses', [UserController::class, 'transferCourses']);
        Route::get('/admin/analytics/users', [UserController::class, 'analytics']);
    });
});
