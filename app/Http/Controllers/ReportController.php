<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\WorkOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $from = $request->date('from') ?? now()->startOfMonth();
        $to = $request->date('to') ?? now();

        $base = WorkOrder::query()->whereBetween('created_at', [$from->startOfDay(), $to->endOfDay()]);

        $total = (clone $base)->count();
        $completed = (clone $base)->whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))->count();
        $overdue = (clone $base)->overdue()->count();
        $downtime = (int) (clone $base)->sum('downtime_minutes');
        $cost = (float) (clone $base)->sum('total_cost');

        $mttr = (clone $base)
            ->whereNotNull('actual_start')
            ->whereNotNull('actual_end')
            ->get(['actual_start', 'actual_end'])
            ->avg(fn (WorkOrder $wo) => $wo->actual_start->diffInMinutes($wo->actual_end)) / 60;

        $preventiveTotal = (clone $base)->whereHas('type', fn ($q) => $q->where('code', 'PREVENTIVE'))->count();
        $preventiveCompleted = (clone $base)->whereHas('type', fn ($q) => $q->where('code', 'PREVENTIVE'))
            ->whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))->count();

        $byStatus = (clone $base)->selectRaw('status_id, count(*) as total, sum(total_cost) as cost')
            ->groupBy('status_id')->with('status:id,name,code')->get()
            ->map(fn ($row) => ['label' => $row->status?->name, 'code' => $row->status?->code, 'total' => (int) $row->total, 'cost' => (float) $row->cost]);

        $byType = (clone $base)->selectRaw('type_id, count(*) as total, sum(total_cost) as cost')
            ->groupBy('type_id')->with('type:id,name,code')->get()
            ->map(fn ($row) => ['label' => $row->type?->name, 'code' => $row->type?->code, 'total' => (int) $row->total, 'cost' => (float) $row->cost]);

        $costByAsset = (clone $base)->selectRaw('asset_id, count(*) as total, sum(total_cost) as cost')
            ->whereNotNull('asset_id')->groupBy('asset_id')->with('asset:id,code,name')->orderByDesc('cost')->limit(10)->get()
            ->map(fn ($row) => ['asset' => $row->asset?->name, 'code' => $row->asset?->code, 'total' => (int) $row->total, 'cost' => (float) $row->cost]);

        $overdueWorkOrders = (clone $base)->overdue()->with(['asset:id,name', 'status:id,name,code', 'priority:id,name,code'])->limit(10)->get()
            ->map(fn (WorkOrder $wo) => [
                'id' => $wo->id,
                'number' => $wo->number,
                'title' => $wo->title,
                'asset' => $wo->asset?->name,
                'status' => $wo->status?->name,
                'priority' => $wo->priority?->name,
                'scheduled_end' => $wo->scheduled_end?->toDateString(),
            ]);

        $inventoryValue = (float) InventoryItem::active()->sum(DB::raw('current_stock * unit_cost'));
        $lowStockCount = InventoryItem::active()->lowStock()->count();

        return Inertia::render('Reports/Index', [
            'filters' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
            ],
            'summary' => [
                'total_work_orders' => $total,
                'completed_work_orders' => $completed,
                'overdue_work_orders' => $overdue,
                'mttr_hours' => round((float) $mttr, 2),
                'downtime_hours' => round($downtime / 60, 2),
                'total_cost' => $cost,
                'pm_compliance' => $preventiveTotal > 0 ? round(($preventiveCompleted / $preventiveTotal) * 100, 1) : 0,
                'inventory_value' => $inventoryValue,
                'low_stock_count' => $lowStockCount,
            ],
            'byStatus' => $byStatus,
            'byType' => $byType,
            'costByAsset' => $costByAsset,
            'overdueWorkOrders' => $overdueWorkOrders,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        abort_unless($request->user()->can('reports.export'), 403);

        $type = $request->input('type', 'work_orders');
        $from = $request->date('from') ?? now()->startOfMonth();
        $to = $request->date('to') ?? now();

        if ($type === 'inventory') {
            $rows = InventoryItem::with(['category:id,name', 'uom:id,name', 'warehouse:id,name'])->orderBy('name')->get();
            $filename = 'inventory-'.now()->format('Ymd-His').'.csv';
            $headers = ['SKU', 'Name', 'Category', 'UoM', 'Warehouse', 'Current Stock', 'Reorder Level', 'Unit Cost', 'Stock Value'];
            $callback = function () use ($rows, $headers) {
                $handle = fopen('php://output', 'w');
                fputcsv($handle, $headers);
                foreach ($rows as $item) {
                    fputcsv($handle, [
                        $item->sku, $item->name, $item->category?->name, $item->uom?->name, $item->warehouse?->name,
                        $item->current_stock, $item->reorder_level, $item->unit_cost,
                        (float) $item->current_stock * (float) $item->unit_cost,
                    ]);
                }
                fclose($handle);
            };

            return response()->streamDownload($callback, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        $rows = WorkOrder::with(['asset:id,code,name', 'status:id,name', 'priority:id,name', 'type:id,name', 'assignee:id,name'])
            ->whereBetween('created_at', [$from->startOfDay(), $to->endOfDay()])
            ->latest()
            ->get();
        $filename = 'work-orders-'.now()->format('Ymd-His').'.csv';
        $headers = ['Number', 'Title', 'Asset', 'Type', 'Status', 'Priority', 'Assignee', 'Scheduled End', 'Actual End', 'Actual Hours', 'Total Cost', 'Created At'];
        $callback = function () use ($rows, $headers) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, $headers);
            foreach ($rows as $wo) {
                fputcsv($handle, [
                    $wo->number, $wo->title, $wo->asset?->name, $wo->type?->name, $wo->status?->name,
                    $wo->priority?->name, $wo->assignee?->name, $wo->scheduled_end?->toDateString(),
                    $wo->actual_end?->toDateString(), $wo->actual_hours, $wo->total_cost, $wo->created_at?->toDateTimeString(),
                ]);
            }
            fclose($handle);
        };

        return response()->streamDownload($callback, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
