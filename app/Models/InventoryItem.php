<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Support\LogOptions;
use Spatie\Activitylog\Models\Concerns\LogsActivity;

class InventoryItem extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'warehouse_id', 'category_id', 'uom_id', 'sku', 'name', 'description',
        'min_stock', 'max_stock', 'reorder_level', 'current_stock', 'unit_cost',
        'location_code', 'is_active', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'min_stock' => 'decimal:2',
            'max_stock' => 'decimal:2',
            'reorder_level' => 'decimal:2',
            'current_stock' => 'decimal:2',
            'unit_cost' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'warehouse_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'category_id');
    }

    public function uom(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'uom_id');
    }

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class)->latest();
    }

    public function isLowStock(): bool
    {
        return (float) $this->current_stock <= (float) $this->reorder_level;
    }

    public function scopeLowStock($query)
    {
        return $query->whereColumn('current_stock', '<=', 'reorder_level');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
