<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Module;
use App\Models\Course;
use Illuminate\Http\Request;

class ModuleController extends Controller
{
    /**
     * Get all modules for a course.
     */
    public function index($courseId)
    {
        $modules = Module::where('course_id', $courseId)
            ->with(['lessons.sections' => function($query) {
                $query->with(['quiz' => function($quiz) {
                    $quiz->with('questions.answers');
                }])->orderBy('order');
            }])
            ->with('lessons')
            ->orderBy('order')
            ->get();

        return response()->json(['data' => $modules]);
    }

    /**
     * Store a new module.
     */
    public function store(Request $request, $courseId)
    {
        // Debug: Log what we're receiving
        \Log::info('Module Store Request', [
            'all' => $request->all(),
            'files' => $request->allFiles(),
            'content_type' => $request->header('Content-Type'),
            'has_video_file' => $request->hasFile('video_file'),
        ]);
        
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,flv,mkv',
            'video_duration' => 'nullable|string',
            'estimated_hours' => 'nullable|integer',
            'order' => 'nullable|integer',
            'is_published' => 'boolean',
        ]);

        $validated['course_id'] = $courseId;

        // Set default order if not provided or empty
        if (!isset($validated['order']) || $validated['order'] === null || $validated['order'] === '') {
            $maxOrder = Module::where('course_id', $courseId)->max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            $path = $request->file('video_file')->store('videos/modules', 'public');
            $validated['video_file'] = $path;
        } else {
            // Remove video_file from validated data if not uploaded
            unset($validated['video_file']);
        }

        $module = Module::create($validated);

        return response()->json($module, 201);
    }

    /**
     * Update a module.
     */
    public function update(Request $request, $id)
    {
        $module = Module::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,flv,mkv',
            'video_duration' => 'nullable|string',
            'estimated_hours' => 'nullable|integer',
            'order' => 'nullable|integer',
            'is_published' => 'boolean',
        ]);

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            // Delete old video file if exists
            if ($module->video_file && \Storage::disk('public')->exists($module->video_file)) {
                \Storage::disk('public')->delete($module->video_file);
            }
            $path = $request->file('video_file')->store('videos/modules', 'public');
            $validated['video_file'] = $path;
        } else {
            // Remove video_file from validated data if not uploaded
            unset($validated['video_file']);
        }

        $module->update($validated);

        return response()->json($module);
    }

    /**
     * Delete a module.
     */
    public function destroy($id)
    {
        $module = Module::findOrFail($id);
        
        // Delete video file if exists
        if ($module->video_file && \Storage::disk('public')->exists($module->video_file)) {
            \Storage::disk('public')->delete($module->video_file);
        }
        
        $module->delete();

        return response()->json(['message' => 'Module deleted successfully']);
    }
}
