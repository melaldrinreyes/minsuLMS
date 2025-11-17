<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$tables = [
    'courses',
    'modules', 
    'lessons',
    'lesson_sections',
    'enrollments',
    'progress',
    'quizzes',
    'questions',
    'answers',
    'users'
];

echo "=== DATABASE INDEXES CHECK ===\n\n";

foreach ($tables as $table) {
    try {
        $indexes = DB::select("SHOW INDEX FROM {$table}");
        
        echo "Table: {$table}\n";
        echo str_repeat("-", 80) . "\n";
        
        $indexGroups = [];
        foreach ($indexes as $index) {
            $keyName = $index->Key_name;
            if ($keyName === 'PRIMARY') continue;
            
            if (!isset($indexGroups[$keyName])) {
                $indexGroups[$keyName] = [];
            }
            $indexGroups[$keyName][] = $index->Column_name;
        }
        
        if (empty($indexGroups)) {
            echo "  No indexes (only PRIMARY key)\n";
        } else {
            foreach ($indexGroups as $keyName => $columns) {
                echo "  Index: {$keyName}\n";
                echo "    Columns: " . implode(', ', $columns) . "\n";
            }
        }
        
        echo "\n";
        
    } catch (Exception $e) {
        echo "Error checking table {$table}: " . $e->getMessage() . "\n\n";
    }
}

echo "=== CHECK COMPLETE ===\n";
