<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Note;
use Illuminate\Http\Request;

class NoteController extends Controller
{
    /**
     * Get notes for a lesson
     */
    public function index(Request $request)
    {
        $query = Note::where('user_id', $request->user()->id);

        if ($request->has('lesson_id')) {
            $query->where('lesson_id', $request->lesson_id);
        }

        if ($request->has('enrollment_id')) {
            $query->where('enrollment_id', $request->enrollment_id);
        }

        $notes = $query->with('lesson')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($notes);
    }

    /**
     * Create a new note
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'content' => 'required|string',
            'video_timestamp' => 'nullable|integer|min:0'
        ]);

        $validated['user_id'] = $request->user()->id;

        $note = Note::create($validated);

        return response()->json($note, 201);
    }

    /**
     * Update a note
     */
    public function update(Request $request, $id)
    {
        $note = Note::findOrFail($id);

        // Verify ownership
        if ($note->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'content' => 'required|string',
            'video_timestamp' => 'nullable|integer|min:0'
        ]);

        $note->update($validated);

        return response()->json($note);
    }

    /**
     * Delete a note
     */
    public function destroy(Request $request, $id)
    {
        $note = Note::findOrFail($id);

        // Verify ownership
        if ($note->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

        $note->delete();

        return response()->json(['message' => 'Note deleted successfully']);
    }
}
