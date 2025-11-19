<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LessonSection;
use Illuminate\Http\Request;

class LessonSectionController extends Controller
{
    /**
     * Display a listing of sections for a lesson.
     */
    public function index($lessonId)
    {
        $sections = LessonSection::where('lesson_id', $lessonId)
            ->with('quiz.questions.answers')
            ->orderBy('order')
            ->get();

        return response()->json($sections);
    }

    /**
     * Store a newly created section.
     */
    public function store(Request $request, $lessonId)
    {
        \Log::info('Section store request received', [
            'lesson_id' => $lessonId,
            'all_data' => $request->all(),
            'has_file' => $request->hasFile('video_file')
        ]);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'type' => 'required|in:text,video,quiz,code,file',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,webm,mkv,flv', // No size limit
            'video_duration' => 'nullable|integer',
            'estimated_minutes' => 'nullable|integer',
            'resources' => 'nullable|array',
            'order' => 'nullable|integer',
            'is_published' => 'nullable|boolean'
        ]);

        $validated['lesson_id'] = $lessonId;

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            $file = $request->file('video_file');
            $filename = time() . '_' . str_replace(' ', '_', $file->getClientOriginalName());
            $path = $file->storeAs('videos', $filename, 'public');
            $validated['video_url'] = '/storage/' . $path;
            
            \Log::info('Video file uploaded', [
                'filename' => $filename,
                'path' => $path,
                'video_url' => $validated['video_url']
            ]);
        }

        // Set default order if not provided
        if (!isset($validated['order']) || $validated['order'] === null || $validated['order'] === '') {
            $maxOrder = LessonSection::where('lesson_id', $lessonId)->max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        $section = LessonSection::create($validated);

        \Log::info('Section created successfully', [
            'section_id' => $section->id,
            'title' => $section->title,
            'type' => $section->type
        ]);

        return response()->json($section, 201);
    }

    /**
     * Display the specified section.
     */
    public function show(string $id)
    {
        $section = LessonSection::findOrFail($id);
        return response()->json($section);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        \Log::info('Section update request received', [
            'section_id' => $id,
            'all_data' => $request->all(),
            'has_file' => $request->hasFile('video_file'),
            'content_type' => $request->header('Content-Type')
        ]);

        $section = LessonSection::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'nullable|string',
            'type' => 'sometimes|in:text,video,quiz,code,file',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,webm,mkv,flv', // No size limit
            'video_duration' => 'nullable|integer',
            'estimated_minutes' => 'nullable|integer',
            'resources' => 'nullable|array',
            'order' => 'nullable|integer',
            'is_published' => 'nullable|boolean'
        ]);

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            $file = $request->file('video_file');
            $filename = time() . '_' . str_replace(' ', '_', $file->getClientOriginalName());
            $path = $file->storeAs('videos', $filename, 'public');
            $validated['video_url'] = '/storage/' . $path;
            
            \Log::info('Video file uploaded', [
                'filename' => $filename,
                'path' => $path,
                'video_url' => $validated['video_url']
            ]);
        }

        $section->update($validated);

        \Log::info('Section updated successfully', [
            'section_id' => $id,
            'title' => $section->title,
            'type' => $section->type,
            'content_length' => strlen($section->content ?? ''),
            'video_url' => $section->video_url
        ]);

        return response()->json($section);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $section = LessonSection::findOrFail($id);
        $section->delete();

        return response()->json(['message' => 'Section deleted successfully']);
    }
}
