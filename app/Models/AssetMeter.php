<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AssetMeter extends Model
{
    protected $fillable = ['asset_id', 'reading', 'reading_date', 'recorded_by', 'notes'];

    protected function casts(): array
    {
        return [
            'reading' => 'decimal:2',
            'reading_date' => 'date',
        ];
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
