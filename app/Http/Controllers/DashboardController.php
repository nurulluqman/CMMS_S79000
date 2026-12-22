<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\InventoryItem;
use App\Models\MaintenancePlan;
use App\Models\WorkOrder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $workOrderQuery = WorkOrder::query();
        if (! $user->can('work_orders.assign') && ! $user->hasRole('Viewer')) {
            $workOrderQuery->where(function ($query) use ($user) {
                $query->where('assigned_to', $user->id)
                    ->orWhere('supervisor_id', $user->id);
            });
        }

        $activePlans = MaintenancePlan::active()
            ->with(['asset:id,code,name,current_meter', 'priority:id,name,code'])
            ->orderBy('next_due_at')
            ->get();

        $dueStates = $activePlans->mapWithKeys(fn (MaintenancePlan $plan) => [$plan->id => $plan->dueState()]);
        $duePlans = $activePlans->filter(fn (MaintenancePlan $plan) => $dueStates[$plan->id]['due']);
        $overduePlans = $activePlans->filter(fn (MaintenancePlan $plan) => $dueStates[$plan->id]['overdue']);
        $incompletePlans = $activePlans->filter(fn (MaintenancePlan $plan) => $dueStates[$plan->id]['status'] === 'incomplete');

        $stats = [
            'total_assets' => Asset::active()->count(),
            'operational_assets' => Asset::active()->whereHas('status', fn ($q) => $q->where('code', 'OPERATIONAL'))->count(),
            'open_work_orders' => (clone $workOrderQuery)->open()->count(),
            'overdue_work_orders' => (clone $workOrderQuery)->overdue()->count(),
            'due_pm' => $duePlans->count(),
            'overdue_pm' => $overduePlans->count(),
            'incomplete_pm' => $incompletePlans->count(),
            'low_stock' => InventoryItem::active()->lowStock()->count(),
            'downtime_minutes_month' => (clone $workOrderQuery)->whereMonth('created_at', now()->month)->sum('downtime_minutes'),
            'cost_month' => (float) (clone $workOrderQuery)->whereMonth('created_at', now()->month)->sum('total_cost'),
        ];

        $recentWorkOrders = (clone $workOrderQuery)
            ->with(['asset:id,code,name', 'status:id,name,code', 'priority:id,name,code', 'assignee:id,name'])
            ->latest()
            ->limit(6)
            ->get()
            ->map(fn (WorkOrder $wo) => [
                'id' => $wo->id,
                'number' => $wo->number,
                'title' => $wo->title,
                'asset' => $wo->asset?->name,
                'status' => $wo->status?->name,
                'status_code' => $wo->status?->code,
                'priority' => $wo->priority?->name,
                'priority_code' => $wo->priority?->code,
                'assignee' => $wo->assignee?->name,
                'scheduled_end' => $wo->scheduled_end?->toDateString(),
                'is_overdue' => $wo->isOverdue(),
            ]);

        $overduePm = $duePlans
            ->sortBy(fn (MaintenancePlan $plan) => $dueStates[$plan->id]['status'] === 'overdue' ? 0 : 1)
            ->take(6)
            ->map(function (MaintenancePlan $plan) use ($dueStates) {
                $state = $dueStates[$plan->id];

                return [
                    'id' => $plan->id,
                    'code' => $plan->code,
                    'name' => $plan->name,
                    'asset' => $plan->asset?->name,
                    'next_due_at' => $state['next_due_at'] ?? $plan->next_due_at?->toDateString(),
                    'priority' => $plan->priority?->name,
                    'due_status' => $state['status'],
                    'due_label' => $state['label'],
                    'due_reason' => $state['reason'],
                    'warnings' => $state['warnings'],
                ];
            })
            ->values();

        $lowStock = InventoryItem::with(['uom:id,name', 'warehouse:id,name'])
            ->active()
            ->lowStock()
            ->orderBy('current_stock')
            ->limit(6)
            ->get()
            ->map(fn (InventoryItem $item) => [
                'id' => $item->id,
                'sku' => $item->sku,
                'name' => $item->name,
                'current_stock' => (float) $item->current_stock,
                'reorder_level' => (float) $item->reorder_level,
                'uom' => $item->uom?->name,
                'warehouse' => $item->warehouse?->name,
            ]);

        $statusBreakdown = (clone $workOrderQuery)
            ->selectRaw('status_id, count(*) as total')
            ->whereNotNull('status_id')
            ->groupBy('status_id')
            ->with('status:id,name,code')
            ->get()
            ->map(fn ($row) => [
                'label' => $row->status?->name ?? 'Unknown',
                'code' => $row->status?->code,
                'total' => (int) $row->total,
            ]);

        $monthlyCost = (clone $workOrderQuery)
            ->where('created_at', '>=', now()->subMonths(6)->startOfMonth())
            ->get(['created_at', 'total_cost'])
            ->groupBy(fn (WorkOrder $wo) => $wo->created_at->format('Y-m'))
            ->map(fn ($rows, $month) => [
                'month' => $month,
                'total' => (float) $rows->sum('total_cost'),
            ])
            ->sortKeys()
            ->values();

        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'recentWorkOrders' => $recentWorkOrders,
            'overduePm' => $overduePm,
            'lowStock' => $lowStock,
            'statusBreakdown' => $statusBreakdown,
            'monthlyCost' => $monthlyCost,
        ]);
    }
}
