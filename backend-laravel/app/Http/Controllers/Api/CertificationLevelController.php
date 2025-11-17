<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CertificationLevel;
use Illuminate\Http\Request;

class CertificationLevelController extends Controller
{
    use AddsCorsHeaders;

    public function index()
    {
        $levels = CertificationLevel::active()
            ->ordered()
            ->get();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $levels
        ]));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'order' => 'required|integer',
            'is_active' => 'nullable|boolean',
        ]);

        $level = CertificationLevel::create($validated);

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $level,
            'message' => 'Certification level created successfully'
        ], 201));
    }

    public function update(Request $request, CertificationLevel $certificationLevel)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'order' => 'sometimes|integer',
            'is_active' => 'sometimes|boolean',
        ]);

        $certificationLevel->update($validated);
        $certificationLevel->refresh();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certificationLevel,
            'message' => 'Certification level updated successfully'
        ]));
    }

    public function destroy(CertificationLevel $certificationLevel)
    {
        $certificationLevel->delete();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'message' => 'Certification level deleted successfully'
        ]));
    }
}
