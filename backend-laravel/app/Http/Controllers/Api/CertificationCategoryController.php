<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CertificationCategory;
use Illuminate\Http\Request;

class CertificationCategoryController extends Controller
{
    use AddsCorsHeaders;

    public function index()
    {
        $categories = CertificationCategory::active()
            ->ordered()
            ->get();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $categories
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

        $category = CertificationCategory::create($validated);

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $category,
            'message' => 'Certification category created successfully'
        ], 201));
    }

    public function update(Request $request, CertificationCategory $certificationCategory)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'order' => 'sometimes|integer',
            'is_active' => 'sometimes|boolean',
        ]);

        $certificationCategory->update($validated);
        $certificationCategory->refresh();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'data' => $certificationCategory,
            'message' => 'Certification category updated successfully'
        ]));
    }

    public function destroy(CertificationCategory $certificationCategory)
    {
        $certificationCategory->delete();

        return $this->withCorsHeaders(response()->json([
            'success' => true,
            'message' => 'Certification category deleted successfully'
        ]));
    }
}
