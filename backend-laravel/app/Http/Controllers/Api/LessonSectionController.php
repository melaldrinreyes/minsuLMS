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
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'type' => 'required|in:text,video,quiz,code,file',
            'video_url' => 'nullable|string',
            'video_duration' => 'nullable|integer',
            'resources' => 'nullable|array',
            'order' => 'nullable|integer',
            'is_published' => 'nullable|boolean'
        ]);

        $validated['lesson_id'] = $lessonId;

        // Set default order if not provided
        if (!isset($validated['order']) || $validated['order'] === null || $validated['order'] === '') {
            $maxOrder = LessonSection::where('lesson_id', $lessonId)->max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        $section = LessonSection::create($validated);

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
        $section = LessonSection::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'nullable|string',
            'type' => 'sometimes|in:text,video,quiz,code,file',
            'video_url' => 'nullable|string',
            'video_duration' => 'nullable|integer',
            'resources' => 'nullable|array',
            'order' => 'nullable|integer',
            'is_published' => 'nullable|boolean'
        ]);

        $section->update($validated);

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
