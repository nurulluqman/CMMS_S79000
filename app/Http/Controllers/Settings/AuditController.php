<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Activitylog\Models\Activity;

class AuditController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Activity::query()
            ->with(['causer:id,name', 'subject'])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('description', 'like', "%{$search}%")
                        ->orWhere('subject_type', 'like', "%{$search}%")
                        ->orWhereHasMorph('causer', [User::class], fn ($causer) => $causer->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->event, fn ($q, $event) => $q->where('event', $event))
            ->when($request->causer_id, fn ($q, $id) => $q->where('causer_id', $id))
            ->when($request->from, fn ($q, $from) => $q->whereDate('created_at', '>=', $from))
            ->when($request->to, fn ($q, $to) => $q->whereDate('created_at', '<=', $to))
            ->latest();

        return Inertia::render('Settings/Audit/Index', [
            'activities' => $query->paginate(25)->withQueryString()->through(fn (Activity $activity) => [
                'id' => $activity->id,
                'log_name' => $activity->log_name,
                'description' => $activity->description,
                'event' => $activity->event,
                'subject_type' => $activity->subject_type ? class_basename($activity->subject_type) : null,
                'subject_id' => $activity->subject_id,
                'causer' => $activity->causer?->name ?? 'System',
                'properties' => $activity->properties,
                'created_at' => $activity->created_at?->toDateTimeString(),
            ]),
            'filters' => $request->only(['search', 'event', 'causer_id', 'from', 'to']),
            'options' => [
                'events' => Activity::query()->whereNotNull('event')->distinct()->pluck('event'),
                'users' => User::orderBy('name')->get(['id', 'name']),
            ],
        ]);
    }
}
