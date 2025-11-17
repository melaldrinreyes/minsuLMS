<?php

namespace App\Http\Controllers\Api;

trait AddsCorsHeaders
{
    /**
     * Add CORS headers to a response
     */
    protected function withCorsHeaders($response)
    {
        if (method_exists($response, 'header')) {
            $response->header('Access-Control-Allow-Origin', '*')
                     ->header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
                     ->header('Access-Control-Allow-Headers', '*')
                     ->header('Access-Control-Allow-Credentials', 'true');
        }
        
        return $response;
    }

    /**
     * Handle OPTIONS preflight request
     */
    protected function handlePreflightRequest()
    {
        return response()->json([], 200)
            ->header('Access-Control-Allow-Origin', '*')
            ->header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
            ->header('Access-Control-Allow-Headers', '*')
            ->header('Access-Control-Allow-Credentials', 'true');
    }
}
