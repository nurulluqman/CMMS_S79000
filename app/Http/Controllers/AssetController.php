<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\Lookup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AssetController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Asset::query()
            ->with(['category:id,name', 'status:id,name,code', 'criticality:id,name,code', 'location:id,name', 'department:id,name'])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('serial_no', 'like', "%{$search}%")
                        ->orWhere('manufacturer', 'like', "%{$search}%");
                });
            })
            ->when($request->category_id, fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->status_id, fn ($q, $id) => $q->where('status_id', $id))
            ->when($request->criticality_id, fn ($q, $id) => $q->where('criticality_id', $id))
            ->when($request->location_id, fn ($q, $id) => $q->where('location_id', $id))
            ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->latest();

        return Inertia::render('Assets/Index', [
            'assets' => $query->paginate(15)->withQueryString()->through(fn (Asset $asset) => [
                'id' => $asset->id,
                'code' => $asset->code,
                'name' => $asset->name,
                'category' => $asset->category?->name,
                'status' => $asset->status?->name,
                'status_code' => $asset->status?->code,
                'criticality' => $asset->criticality?->name,
                'criticality_code' => $asset->criticality?->code,
                'location' => $asset->location?->name,
                'department' => $asset->department?->name,
                'current_meter' => (float) $asset->current_meter,
                'is_active' => $asset->is_active,
            ]),
            'filters' => $request->only(['search', 'category_id', 'status_id', 'criticality_id', 'location_id', 'active']),
            'options' => $this->options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Assets/Create', [
            'options' => $this->options(),
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('assets.create'), 403);

        $validated = $this->validated($request);
        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;

        $asset = Asset::create($validated);

        return redirect()->route('assets.show', $asset)->with('success', 'Asset created successfully.');
    }

    public function show(Asset $asset): Response
    {
        $asset->load([
            'category', 'status', 'criticality', 'location', 'department', 'yard', 'meterType',
            'maintenancePlans.priority',
            'workOrders' => fn ($q) => $q->with(['status', 'priority', 'assignee'])->latest()->limit(10),
            'meters' => fn ($q) => $q->with('recorder:id,name')->limit(10),
            'documents.category',
        ]);

        return Inertia::render('Assets/Show', [
            'asset' => $asset,
            'stats' => [
                'open_work_orders' => $asset->workOrders()->open()->count(),
                'total_work_orders' => $asset->workOrders()->count(),
                'active_plans' => $asset->maintenancePlans()->where('is_active', true)->count(),
                'total_cost' => (float) $asset->workOrders()->sum('total_cost'),
            ],
        ]);
    }

    public function edit(Asset $asset): Response
    {
        return Inertia::render('Assets/Edit', [
            'asset' => $asset,
            'options' => $this->options(),
            'assets' => Asset::active()->whereKeyNot($asset->id)->orderBy('name')->get(['id', 'code', 'name']),
        ]);
    }

    public function update(Request $request, Asset $asset): RedirectResponse
    {
        abort_unless($request->user()->can('assets.update'), 403);

        $validated = $this->validated($request, $asset);
        $validated['updated_by'] = $request->user()->id;
        $asset->update($validated);

        return redirect()->route('assets.show', $asset)->with('success', 'Asset updated successfully.');
    }

    public function destroy(Request $request, Asset $asset): RedirectResponse
    {
        abort_unless($request->user()->can('assets.delete'), 403);

        if ($asset->workOrders()->open()->exists()) {
            return back()->with('error', 'Cannot delete an asset with open work orders.');
        }

        $asset->delete();

        return redirect()->route('assets.index')->with('success', 'Asset deleted successfully.');
    }

    public function addMeter(Request $request, Asset $asset): RedirectResponse
    {
        abort_unless($request->user()->can('assets.update'), 403);

        $validated = $request->validate([
            'reading' => ['required', 'numeric', 'min:0'],
            'reading_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $current = $asset->current_meter;
        if ($current !== null && (float) $validated['reading'] < (float) $current && ! $request->boolean('confirm_decrease')) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'reading' => 'Meter reading cannot decrease without an explicit correction flag.',
            ]);
        }

        $asset->meters()->create([
            ...$validated,
            'recorded_by' => $request->user()->id,
        ]);

        if ($current === null || (float) $validated['reading'] >= (float) $current) {
            $asset->update(['current_meter' => $validated['reading'], 'updated_by' => $request->user()->id]);
        }

        return back()->with('success', 'Meter reading recorded.');
    }

    private function validated(Request $request, ?Asset $asset = null): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:50', Rule::unique('assets', 'code')->ignore($asset?->id)],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'yard_id' => ['nullable', 'exists:lookups,id'],
            'department_id' => ['nullable', 'exists:lookups,id'],
            'location_id' => ['nullable', 'exists:lookups,id'],
            'parent_id' => ['nullable', 'exists:assets,id'],
            'category_id' => ['nullable', 'exists:lookups,id'],
            'status_id' => ['nullable', 'exists:lookups,id'],
            'criticality_id' => ['nullable', 'exists:lookups,id'],
            'meter_type_id' => ['nullable', 'exists:lookups,id'],
            'manufacturer' => ['nullable', 'string', 'max:255'],
            'model' => ['nullable', 'string', 'max:255'],
            'serial_no' => ['nullable', 'string', 'max:255'],
            'purchase_date' => ['nullable', 'date'],
            'warranty_expiry' => ['nullable', 'date'],
            'current_meter' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
        ]);
    }

    private function options(): array
    {
        return [
            'categories' => Lookup::options('asset_category'),
            'statuses' => Lookup::options('asset_status'),
            'criticalities' => Lookup::options('criticality'),
            'locations' => Lookup::options('location'),
            'departments' => Lookup::options('department'),
            'yards' => Lookup::options('yard'),
            'meterTypes' => Lookup::options('meter_type'),
        ];
    }
}
