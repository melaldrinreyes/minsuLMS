<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    use AddsCorsHeaders;

    /**
     * Display a listing of courses.
     */
    public function index(Request $request)
    {
        // Handle preflight
        if ($request->method() === 'OPTIONS') {
            return $this->handlePreflightRequest();
        }

        // Manually authenticate if token is present (optional authentication)
        $user = null;
        if ($request->bearerToken()) {
            $user = \Laravel\Sanctum\PersonalAccessToken::findToken($request->bearerToken())?->tokenable;
        }

        $query = Course::with([
            'certification', 
            'modules.lessons.sections' => function($query) {
                $query->where('is_published', true)->orderBy('order');
            }
        ])
            ->withCount('enrollments');

        // For public browsing, show only published courses
        if (!$user) {
            $query->where('is_published', true);
        } else {
            // If user is instructor in manage mode, show all their courses (published and draft)
            if ($user->role === 'instructor' && $request->has('manage')) {
                $query->where('instructor_id', $user->id);
                // Don't filter by is_published - show both drafts and published
            } elseif ($user->role !== 'admin') {
                // For students browsing, show only published courses
                $query->where('is_published', true);
            }
            // Admins see all courses (no filter)
        }

        if ($request->has('certification_id')) {
            $query->where('certification_id', $request->certification_id);
        }

        if ($request->has('difficulty_level')) {
            $query->where('difficulty_level', $request->difficulty_level);
        }

        if ($request->has('search')) {
            $query->where(function($q) use ($request) {
                $q->where('title', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        $courses = $query->orderBy('order')->paginate(12);

        return $this->withCorsHeaders(response()->json($courses));
    }

    /**
     * Display the specified course with full details.
     */
    public function show($slug)
    {
        $course = Course::where('slug', $slug)
            ->with([
                'certification',
                'instructor:id,name,email',
                'modules.lessons.sections' => function($query) {
                    $query->with('quiz.questions.answers')->where('is_published', true)->orderBy('order');
                },
                'modules.lessons' => function($query) {
                    $query->where('is_published', true)->orderBy('order');
                },
                'modules' => function($query) {
                    $query->where('is_published', true)->orderBy('order');
                }
            ])
            ->firstOrFail();

        return $this->withCorsHeaders(response()->json($course));
    }

    /**
     * Store a newly created course (Admin/Instructor only).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'certification_id' => 'nullable|exists:certifications,id',
            'instructor_id' => 'nullable|exists:users,id',
            'title' => 'required|string|max:255',
            'slug' => 'required|string|unique:courses',
            'description' => 'required|string',
            'learning_objectives' => 'nullable|string',
            'difficulty_level' => 'required|in:Beginner,Intermediate,Advanced',
            'estimated_hours' => 'nullable|integer',
            'thumbnail_url' => 'nullable|string',
            'thumbnail_file' => 'nullable|image|mimes:jpeg,jpg,png,gif,webp|max:5120', // Max 5MB
            'video_intro_url' => 'nullable|string',
            'materials.*' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,txt,zip,rar',
        ]);

        // If no instructor is specified and user is an instructor, assign to them
        if (!isset($validated['instructor_id']) && $request->user()->role === 'instructor') {
            $validated['instructor_id'] = $request->user()->id;
        }

        // Handle thumbnail image upload
        if ($request->hasFile('thumbnail_file')) {
            $file = $request->file('thumbnail_file');
            $filename = time() . '_' . str_replace(' ', '_', $file->getClientOriginalName());
            $path = $file->storeAs('thumbnails', $filename, 'public');
            $validated['thumbnail_url'] = '/storage/' . $path;
            unset($validated['thumbnail_file']);
        }

        // Handle materials upload
        if ($request->hasFile('materials')) {
            $materials = [];
            foreach ($request->file('materials') as $file) {
                $path = $file->store('materials/courses', 'public');
                $materials[] = [
                    'name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'size' => $file->getSize(),
                    'type' => $file->getClientMimeType(),
                    'url' => url('storage/' . $path)
                ];
            }
            $validated['materials'] = $materials;
        }

        $course = Course::create($validated);

        return response()->json($course, 201);
    }

    /**
     * Update the specified course.
     */
    public function update(Request $request, Course $course)
    {
        $validated = $request->validate([
            'certification_id' => 'nullable|exists:certifications,id',
            'title' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|unique:courses,slug,' . $course->id,
            'description' => 'sometimes|string',
            'learning_objectives' => 'nullable|string',
            'difficulty_level' => 'sometimes|in:Beginner,Intermediate,Advanced',
            'estimated_hours' => 'nullable|integer',
            'thumbnail_url' => 'nullable|string',
            'thumbnail_file' => 'nullable|image|mimes:jpeg,jpg,png,gif,webp|max:5120', // Max 5MB
            'video_intro_url' => 'nullable|string',
            'materials.*' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,txt,zip,rar',
            'is_published' => 'sometimes|boolean',
        ]);

        // Handle thumbnail image upload
        if ($request->hasFile('thumbnail_file')) {
            $file = $request->file('thumbnail_file');
            $filename = time() . '_' . str_replace(' ', '_', $file->getClientOriginalName());
            $path = $file->storeAs('thumbnails', $filename, 'public');
            $validated['thumbnail_url'] = '/storage/' . $path;
            unset($validated['thumbnail_file']);
        }

        // Handle materials upload
        if ($request->hasFile('materials')) {
            $materials = $course->materials ?? [];
            foreach ($request->file('materials') as $file) {
                $path = $file->store('materials/courses', 'public');
                $materials[] = [
                    'name' => $file->getClientOriginalName(),
                    'path' => $path,
                    'size' => $file->getSize(),
                    'type' => $file->getClientMimeType(),
                    'url' => url('storage/' . $path)
                ];
            }
            $validated['materials'] = $materials;
        }

        $course->update($validated);

        return response()->json($course);
    }

    /**
     * Remove the specified course.
     */
    public function destroy(Course $course)
    {
        // Check if instructor is trying to delete someone else's course
        if (auth()->user()->role === 'instructor' && $course->instructor_id !== auth()->id()) {
            return response()->json([
                'message' => 'You can only delete your own courses'
            ], 403);
        }

        // Delete course materials files
        if ($course->materials) {
            foreach ($course->materials as $material) {
                if (isset($material['path']) && \Storage::disk('public')->exists($material['path'])) {
                    \Storage::disk('public')->delete($material['path']);
                }
            }
        }

        // Delete the course (cascade will handle modules, lessons, etc.)
        $course->delete();

        return response()->json([
            'message' => 'Course deleted successfully'
        ]);
    }
}
