<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    use AddsCorsHeaders;

    public function register(Request $request)
    {
        // Handle preflight
        if ($request->method() === 'OPTIONS') {
            return $this->handlePreflightRequest();
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        // Public registration is ALWAYS student role only
        // Admin can create instructor/admin accounts through user management
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'student', // Force student role for public registration
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return $this->withCorsHeaders(response()->json([
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ], 201));
    }

    public function login(Request $request)
    {
        // Handle preflight
        if ($request->method() === 'OPTIONS') {
            return $this->handlePreflightRequest();
        }

        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['Your account has been deactivated.'],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return $this->withCorsHeaders(response()->json([
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ]));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return $this->withCorsHeaders(response()->json([
            'message' => 'Logged out successfully'
        ]));
    }

    public function me(Request $request)
    {
        return $this->withCorsHeaders(response()->json($request->user()->load([
            'enrollments.course',
            'progress',
        ])));
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'avatar_url' => 'sometimes|nullable|string',
            'bio' => 'sometimes|nullable|string',
            'phone' => 'sometimes|nullable|string',
            'country' => 'sometimes|nullable|string',
        ]);

        $user->update($validated);

        return $this->withCorsHeaders(response()->json($user));
    }
}
