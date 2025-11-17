<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Certification extends Model
{
    protected $fillable = [
        'name',
        'code',
        'description',
        'level',
        'category',
        'duration_months',
        'exam_fee',
        'prerequisites',
        'badge_url',
        'is_active'
    ];

    protected $casts = [
        'prerequisites' => 'array',
        'exam_fee' => 'decimal:2',
        'is_active' => 'boolean'
    ];

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }
}
