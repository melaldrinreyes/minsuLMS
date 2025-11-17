<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Module;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    /**
     * Store a new lesson.
     */
    public function store(Request $request, $moduleId)
    {
        // Debug: Log what we're receiving
        \Log::info('Lesson Store Request', [
            'all' => $request->all(),
            'files' => $request->allFiles(),
            'content_type' => $request->header('Content-Type'),
            'has_video_file' => $request->hasFile('video_file'),
        ]);
        
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'type' => 'required|in:reading,video,lab,quiz',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,flv,mkv',
            'video_duration' => 'nullable|string',
            'materials.*' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,txt,zip,rar',
            'order' => 'nullable|integer',
            'is_published' => 'boolean',
            'is_free_preview' => 'boolean',
        ]);

        $validated['module_id'] = $moduleId;
        
        // Set default order if not provided or empty
        if (!isset($validated['order']) || $validated['order'] === null || $validated['order'] === '') {
            $maxOrder = Lesson::where('module_id', $moduleId)->max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            $path = $request->file('video_file')->store('videos/lessons', 'public');
            $validated['video_file'] = $path;
        } else {
            // Remove video_file from validated data if not uploaded
            unset($validated['video_file']);
        }

        // Handle materials upload
        if ($request->hasFile('materials')) {
            $materials = [];
            foreach ($request->file('materials') as $file) {
                $path = $file->store('materials/lessons', 'public');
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

        $lesson = Lesson::create($validated);

        return response()->json($lesson, 201);
    }

    /**
     * Update a lesson.
     */
    public function update(Request $request, $id)
    {
        $lesson = Lesson::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'nullable|string',
            'type' => 'sometimes|in:reading,video,lab,quiz',
            'video_url' => 'nullable|string',
            'video_file' => 'nullable|file|mimes:mp4,mov,avi,wmv,flv,mkv',
            'video_duration' => 'nullable|string',
            'materials.*' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,txt,zip,rar',
            'order' => 'nullable|integer',
            'is_published' => 'sometimes|boolean',
            'is_free_preview' => 'sometimes|boolean',
        ]);

        // Handle video file upload
        if ($request->hasFile('video_file')) {
            // Delete old video file if exists
            if ($lesson->video_file && \Storage::disk('public')->exists($lesson->video_file)) {
                \Storage::disk('public')->delete($lesson->video_file);
            }
            $path = $request->file('video_file')->store('videos/lessons', 'public');
            $validated['video_file'] = $path;
        } else {
            // Remove video_file from validated data if not uploaded
            unset($validated['video_file']);
        }

        // Handle materials upload
        if ($request->hasFile('materials')) {
            $materials = $lesson->materials ?? [];
            foreach ($request->file('materials') as $file) {
                $path = $file->store('materials/lessons', 'public');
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

        $lesson->update($validated);

        return response()->json($lesson);
    }

    /**
     * Delete a lesson.
     */
    public function destroy($id)
    {
        $lesson = Lesson::findOrFail($id);
        
        // Delete video file if exists
        if ($lesson->video_file && \Storage::disk('public')->exists($lesson->video_file)) {
            \Storage::disk('public')->delete($lesson->video_file);
        }
        
        $lesson->delete();

        return response()->json(['message' => 'Lesson deleted successfully']);
    }
}
