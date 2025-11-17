<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class LabController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|exists:lessons,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'objectives' => 'nullable|string',
            'instructions' => 'nullable|string',
            'type' => 'nullable|string',
            'difficulty' => 'nullable|string',
            'required_tools' => 'nullable|string',
            'lab_file_url' => 'nullable|url',
            'estimated_time' => 'nullable|integer',
            'topology' => 'nullable|array',
            'grading_criteria' => 'nullable|string',
            'auto_grade' => 'nullable|boolean',
            'is_published' => 'nullable|boolean',
        ]);

        $lab = Lab::create([
            'lesson_id' => $validated['lesson_id'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'objectives' => $validated['objectives'] ?? null,
            'instructions' => $validated['instructions'] ?? null,
            'type' => $validated['type'] ?? $validated['difficulty'] ?? 'medium',
            'lab_file_url' => $validated['lab_file_url'] ?? null,
            'estimated_time' => $validated['estimated_time'] ?? null,
            'topology' => $validated['topology'] ?? null,
            'grading_criteria' => $validated['grading_criteria'] ?? $validated['required_tools'] ?? null,
            'auto_grade' => $validated['auto_grade'] ?? false,
        ]);

        return response()->json($lab, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
