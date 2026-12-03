<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\Lookup;
use App\Models\MaintenanceRequest;
use App\Models\WorkOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MaintenanceRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = MaintenanceRequest::query()
            ->with(['asset:id,code,name', 'priority:id,name,code', 'requester:id,name', 'department:id,name', 'approver:id,name'])
            ->when(! $user->can('maintenance_requests.approve'), fn ($q) => $q->where('requested_by', $user->id))
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('number', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhereHas('asset', fn ($asset) => $asset->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->status, fn ($q, $status) => $q->where('status', $status))
            ->when($request->priority_id, fn ($q, $id) => $q->where('priority_id', $id))
            ->latest();

        return Inertia::render('MaintenanceRequests/Index', [
            'requests' => $query->paginate(15)->withQueryString()->through(fn (MaintenanceRequest $request) => [
                'id' => $request->id,
                'number' => $request->number,
                'asset' => $request->asset?->name,
                'description' => $request->description,
                'priority' => $request->priority?->name,
                'priority_code' => $request->priority?->code,
                'status' => $request->status,
                'requester' => $request->requester?->name,
                'department' => $request->department?->name,
                'work_order_id' => $request->work_order_id,
                'created_at' => $request->created_at?->toDateString(),
            ]),
            'filters' => $request->only(['search', 'status', 'priority_id']),
            'options' => [
                'priorities' => Lookup::options('priority'),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('MaintenanceRequests/Create', [
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            'options' => [
                'priorities' => Lookup::options('priority'),
                'departments' => Lookup::options('department'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('maintenance_requests.create'), 403);

        $validated = $request->validate([
            'asset_id' => ['nullable', 'exists:assets,id'],
            'description' => ['required', 'string', 'max:2000'],
            'priority_id' => ['nullable', 'exists:lookups,id'],
            'department_id' => ['nullable', 'exists:lookups,id'],
        ]);

        $validated['requested_by'] = $request->user()->id;
        $validated['status'] = 'pending';

        MaintenanceRequest::create($validated);

        return redirect()->route('maintenance-requests.index')->with('success', 'Maintenance request submitted.');
    }

    public function approve(Request $request, MaintenanceRequest $maintenanceRequest): RedirectResponse
    {
        abort_unless($request->user()->can('maintenance_requests.approve'), 403);

        if ($maintenanceRequest->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be approved.');
        }

        $approvedStatus = Lookup::where('type', 'work_order_status')->where('code', 'APPROVED')->first();
        $correctiveType = Lookup::where('type', 'work_order_type')->where('code', 'CORRECTIVE')->first();

        $workOrder = WorkOrder::create([
            'title' => 'Corrective work: '.str($maintenanceRequest->description)->limit(80),
            'description' => $maintenanceRequest->description,
            'asset_id' => $maintenanceRequest->asset_id,
            'request_id' => $maintenanceRequest->id,
            'requested_by' => $maintenanceRequest->requested_by,
            'type_id' => $correctiveType?->id,
            'status_id' => $approvedStatus?->id,
            'priority_id' => $maintenanceRequest->priority_id,
            'approval_status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'created_by' => $request->user()->id,
            'updated_by' => $request->user()->id,
        ]);

        $workOrder->statusHistory()->create([
            'to_status_id' => $workOrder->status_id,
            'changed_by' => $request->user()->id,
            'notes' => 'Created from maintenance request '.$maintenanceRequest->number,
        ]);

        $maintenanceRequest->update([
            'status' => 'converted',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'work_order_id' => $workOrder->id,
        ]);

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Request approved and work order created.');
    }

    public function reject(Request $request, MaintenanceRequest $maintenanceRequest): RedirectResponse
    {
        abort_unless($request->user()->can('maintenance_requests.approve'), 403);

        if ($maintenanceRequest->status !== 'pending') {
            return back()->with('error', 'Only pending requests can be rejected.');
        }

        $maintenanceRequest->update([
            'status' => 'rejected',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return back()->with('success', 'Request rejected.');
    }
}
