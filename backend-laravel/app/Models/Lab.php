<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lab extends Model
{
    protected $fillable = [
        'lesson_id',
        'title',
        'description',
        'objectives',
        'instructions',
        'type',
        'lab_file_url',
        'estimated_time',
        'topology',
        'grading_criteria',
        'auto_grade'
    ];

    protected $casts = [
        'topology' => 'array',
        'auto_grade' => 'boolean'
    ];

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(LabSubmission::class);
    }
}
