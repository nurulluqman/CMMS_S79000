<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class MaintenancePlan extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'asset_id', 'code', 'name', 'frequency_type', 'interval_value', 'interval_unit',
        'last_done_at', 'next_due_at', 'last_meter', 'meter_interval_hours',
        'priority_id', 'estimated_hours', 'instructions', 'source_label', 'is_active',
        'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'last_done_at' => 'datetime',
            'next_due_at' => 'datetime',
            'last_meter' => 'decimal:2',
            'meter_interval_hours' => 'decimal:2',
            'estimated_hours' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    protected static function booted(): void
    {
        static::saving(function (MaintenancePlan $plan) {
            $plan->syncNextDueAt();
        });
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function priority(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'priority_id');
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class);
    }

    public function usesCalendar(): bool
    {
        return in_array($this->frequency_type, ['calendar', 'dual'], true);
    }

    public function usesMeter(): bool
    {
        return in_array($this->frequency_type, ['meter', 'dual'], true);
    }

    public function meterIntervalHours(): ?float
    {
        if (! $this->usesMeter()) {
            return null;
        }

        $value = $this->frequency_type === 'dual'
            ? $this->meter_interval_hours
            : $this->interval_value;

        return $value === null ? null : (float) $value;
    }

    public function syncNextDueAt(): void
    {
        if ($this->usesCalendar() && $this->last_done_at !== null) {
            $this->next_due_at = $this->calendarDueDate();
        } else {
            $this->next_due_at = null;
        }
    }

    public function calendarDueDate(?CarbonInterface $base = null): ?Carbon
    {
        $base ??= $this->last_done_at;

        if ($base === null) {
            return null;
        }

        $timezone = config('app.timezone', 'Asia/Kuala_Lumpur');
        $date = Carbon::instance($base)->timezone($timezone)->startOfDay();
        $value = (int) $this->interval_value;

        return match ($this->interval_unit) {
            'weeks' => $date->addWeeks($value),
            'months' => $date->addMonthsNoOverflow($value),
            'years' => $date->addYearsNoOverflow($value),
            default => $date->addDays($value),
        };
    }

    /**
     * Evaluate both preventive triggers in the configured yard timezone.
     *
     * @return array{
     *     status: string,
     *     label: string,
     *     due: bool,
     *     overdue: bool,
     *     reason: string|null,
     *     warnings: array<int, string>,
     *     triggers: array<string, array<string, mixed>>,
     *     next_due_at: string|null,
     *     meter_threshold: float|null
     * }
     */
    public function dueState(?CarbonInterface $now = null): array
    {
        $timezone = config('app.timezone', 'Asia/Kuala_Lumpur');
        $today = ($now ? Carbon::instance($now) : Carbon::now())->timezone($timezone)->startOfDay();
        $triggers = [];
        $warnings = [];
        $meterThreshold = null;

        if (! $this->is_active) {
            return [
                'status' => 'inactive',
                'label' => 'Inactive',
                'due' => false,
                'overdue' => false,
                'reason' => 'Plan is inactive.',
                'warnings' => [],
                'triggers' => [],
                'next_due_at' => null,
                'meter_threshold' => null,
            ];
        }

        if ($this->usesCalendar()) {
            if ($this->last_done_at === null) {
                $triggers['calendar'] = [
                    'state' => 'incomplete',
                    'due_date' => null,
                    'message' => 'Calendar baseline (last completion date) is missing.',
                ];
                $warnings[] = 'Calendar baseline missing';
            } else {
                $dueDate = $this->calendarDueDate();
                $state = $today->lt($dueDate)
                    ? 'not_due'
                    : ($today->equalTo($dueDate) ? 'due' : 'overdue');
                $triggers['calendar'] = [
                    'state' => $state,
                    'due_date' => $dueDate->toDateString(),
                    'message' => 'Calendar '.$state.' (due '.$dueDate->toDateString().')',
                ];
            }
        }

        if ($this->usesMeter()) {
            $interval = $this->meterIntervalHours();
            $asset = $this->asset;

            if ($interval === null || $interval <= 0) {
                $triggers['meter'] = [
                    'state' => 'incomplete',
                    'threshold' => null,
                    'current' => $asset?->current_meter,
                    'message' => 'Running-hour interval is missing or not positive.',
                ];
                $warnings[] = 'Running-hour interval missing';
            } elseif ($this->last_meter === null) {
                $triggers['meter'] = [
                    'state' => 'incomplete',
                    'threshold' => null,
                    'current' => $asset?->current_meter,
                    'message' => 'Meter baseline (last meter) is missing.',
                ];
                $warnings[] = 'Meter baseline missing';
            } elseif ($asset === null || $asset->current_meter === null) {
                $triggers['meter'] = [
                    'state' => 'incomplete',
                    'threshold' => round((float) $this->last_meter + $interval, 2),
                    'current' => null,
                    'message' => 'Current meter reading is missing for the asset.',
                ];
                $warnings[] = 'Current meter reading missing';
            } else {
                $meterThreshold = round((float) $this->last_meter + $interval, 2);
                $current = round((float) $asset->current_meter, 2);
                $state = $current < $meterThreshold
                    ? 'not_due'
                    : ($current == $meterThreshold ? 'due' : 'overdue');
                $triggers['meter'] = [
                    'state' => $state,
                    'threshold' => $meterThreshold,
                    'current' => $current,
                    'message' => sprintf(
                        'Running hours %s: current %.2f, threshold %.2f',
                        str_replace('_', ' ', $state),
                        $current,
                        $meterThreshold,
                    ),
                ];
            }
        }

        $states = array_column($triggers, 'state');
        if (in_array('overdue', $states, true)) {
            $status = 'overdue';
        } elseif (in_array('due', $states, true)) {
            $status = 'due';
        } elseif ($states !== [] && count(array_filter($states, fn ($s) => $s === 'not_due')) === count($states)) {
            $status = 'not_due';
        } else {
            $status = 'incomplete';
        }

        $primaryState = in_array($status, ['overdue', 'due'], true)
            ? $status
            : (in_array('incomplete', $states, true) ? 'incomplete' : 'not_due');
        $reason = null;
        foreach ($triggers as $trigger) {
            if ($trigger['state'] === $primaryState) {
                $reason = $trigger['message'];
                break;
            }
        }

        return [
            'status' => $status,
            'label' => match ($status) {
                'overdue' => 'Overdue',
                'due' => 'Due',
                'incomplete' => 'Incomplete',
                'inactive' => 'Inactive',
                default => 'Not due',
            },
            'due' => in_array($status, ['due', 'overdue'], true),
            'overdue' => $status === 'overdue',
            'reason' => $reason,
            'warnings' => array_values(array_unique($warnings)),
            'triggers' => $triggers,
            'next_due_at' => $this->usesCalendar() && $this->last_done_at !== null
                ? $this->calendarDueDate()?->toDateString()
                : null,
            'meter_threshold' => $meterThreshold,
        ];
    }

    public function isDue(): bool
    {
        return $this->dueState()['due'];
    }

    public function isOverdue(): bool
    {
        return $this->dueState()['overdue'];
    }

    public function scopeDue($query)
    {
        $today = Carbon::now(config('app.timezone', 'Asia/Kuala_Lumpur'))->toDateString();

        return $query->where('is_active', true)
            ->where(function ($q) use ($today) {
                $q->where(function ($calendar) use ($today) {
                    $calendar->whereIn('frequency_type', ['calendar', 'dual'])
                        ->whereNotNull('last_done_at')
                        ->whereDate('next_due_at', '<=', $today);
                })->orWhere(function ($meter) {
                    $meter->whereIn('frequency_type', ['meter', 'dual'])
                        ->whereNotNull('last_meter')
                        ->whereHas('asset', function ($asset) {
                            $asset->whereNotNull('current_meter')
                                ->whereRaw(
                                    'assets.current_meter >= maintenance_plans.last_meter + CASE WHEN maintenance_plans.frequency_type = ? THEN maintenance_plans.interval_value ELSE COALESCE(maintenance_plans.meter_interval_hours, maintenance_plans.interval_value) END',
                                    ['meter'],
                                );
                        });
                });
            });
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
