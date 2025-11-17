<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    protected $fillable = [
        'certification_id',
        'instructor_id',
        'title',
        'slug',
        'description',
        'learning_objectives',
        'difficulty_level',
        'estimated_hours',
        'thumbnail_url',
        'video_intro_url',
        'materials',
        'order',
        'is_published'
    ];

    protected $casts = [
        'materials' => 'array',
        'is_published' => 'boolean'
    ];

    public function certification(): BelongsTo
    {
        return $this->belongsTo(Certification::class);
    }

    public function modules(): HasMany
    {
        return $this->hasMany(Module::class)->orderBy('order');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }
}
