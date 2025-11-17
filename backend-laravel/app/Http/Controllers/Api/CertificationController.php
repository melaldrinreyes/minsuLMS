<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certification;
use Illuminate\Http\Request;

class CertificationController extends Controller
{
    use AddsCorsHeaders;

    /**
     * Display a listing of certifications.
     */
    public function index()
    {
        $certifications = Certification::withCount('courses')
            ->orderBy('level')
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certifications
        ]));
    }

    /**
     * Store a newly created certification.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'required|string|unique:certifications',
            'description' => 'required|string',
            'level' => 'required|string',
            'category' => 'required|string',
            'duration_months' => 'nullable|integer',
            'exam_fee' => 'nullable|numeric',
            'prerequisites' => 'nullable|array',
            'badge_url' => 'nullable|string|max:500',
            'is_active' => 'nullable|boolean',
        ]);

        // Set default is_active to true if not provided
        if (!isset($validated['is_active'])) {
            $validated['is_active'] = true;
        }

        $certification = Certification::create($validated);

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certification,
            'message' => 'Certification created successfully'
        ], 201));
    }

    /**
     * Display the specified certification.
     */
    public function show($id)
    {
        $certification = Certification::with('courses')->findOrFail($id);
        
        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certification
        ]));
    }

    /**
     * Update the specified certification.
     */
    public function update(Request $request, Certification $certification)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'code' => 'sometimes|string|unique:certifications,code,' . $certification->id,
            'description' => 'sometimes|string',
            'level' => 'sometimes|string',
            'category' => 'sometimes|string',
            'duration_months' => 'nullable|integer',
            'exam_fee' => 'nullable|numeric',
            'prerequisites' => 'nullable|array',
            'badge_url' => 'nullable|string|max:500',
            'is_active' => 'sometimes|boolean',
        ]);

        $certification->update($validated);
        $certification->refresh();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certification,
            'message' => 'Certification updated successfully'
        ]));
    }

    /**
     * Remove the specified certification.
     */
    public function destroy(Certification $certification)
    {
        // Check if certification has associated courses
        $courseCount = $certification->courses()->count();
        
        if ($courseCount > 0) {
            return $this->withCorsHeaders(response()->json([
                'success' => false,
                'message' => "Cannot delete certification. It has {$courseCount} associated course(s)."
            ], 422));
        }

        $certification->delete();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'message' => 'Certification deleted successfully'
        ]));
    }
}
