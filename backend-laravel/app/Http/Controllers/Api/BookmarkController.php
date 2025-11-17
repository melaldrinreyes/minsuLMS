<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bookmark;
use Illuminate\Http\Request;

class BookmarkController extends Controller
{
    /**
     * Get user's bookmarks
     */
    public function index(Request $request)
    {
        $query = Bookmark::where('user_id', $request->user()->id);

        if ($request->has('enrollment_id')) {
            $query->where('enrollment_id', $request->enrollment_id);
        }

        $bookmarks = $query->with(['lesson.module'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($bookmarks);
    }

    /**
     * Toggle bookmark
     */
    public function toggle(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'enrollment_id' => 'required|exists:enrollments,id',
            'note' => 'nullable|string'
        ]);

        $bookmark = Bookmark::where('user_id', $request->user()->id)
            ->where('lesson_id', $validated['lesson_id'])
            ->first();

        if ($bookmark) {
            // Remove bookmark
            $bookmark->delete();
            return response()->json(['bookmarked' => false, 'message' => 'Bookmark removed']);
        } else {
            // Add bookmark
            $bookmark = Bookmark::create([
                'user_id' => $request->user()->id,
                'lesson_id' => $validated['lesson_id'],
                'enrollment_id' => $validated['enrollment_id'],
                'note' => $validated['note'] ?? null
            ]);
            return response()->json(['bookmarked' => true, 'bookmark' => $bookmark], 201);
        }
    }

    /**
     * Check if lesson is bookmarked
     */
    public function check(Request $request, $lessonId)
    {
        $bookmarked = Bookmark::where('user_id', $request->user()->id)
            ->where('lesson_id', $lessonId)
            ->exists();

        return response()->json(['bookmarked' => $bookmarked]);
    }
}
