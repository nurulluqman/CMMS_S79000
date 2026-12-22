<?php

namespace App\Http\Controllers;

use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\StockMovement;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $query = InventoryItem::query()
            ->with(['category:id,name', 'uom:id,name', 'warehouse:id,name'])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('sku', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('location_code', 'like', "%{$search}%");
                });
            })
            ->when($request->category_id, fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->warehouse_id, fn ($q, $id) => $q->where('warehouse_id', $id))
            ->when($request->low_stock, fn ($q) => $q->lowStock())
            ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->orderBy('name');

        return Inertia::render('Inventory/Index', [
            'items' => $query->paginate(15)->withQueryString()->through(fn (InventoryItem $item) => [
                'id' => $item->id,
                'sku' => $item->sku,
                'name' => $item->name,
                'category' => $item->category?->name,
                'uom' => $item->uom?->name,
                'warehouse' => $item->warehouse?->name,
                'current_stock' => (float) $item->current_stock,
                'reorder_level' => (float) $item->reorder_level,
                'unit_cost' => (float) $item->unit_cost,
                'stock_value' => (float) $item->current_stock * (float) $item->unit_cost,
                'location_code' => $item->location_code,
                'is_low_stock' => $item->isLowStock(),
                'is_active' => $item->is_active,
            ]),
            'stats' => [
                'total_items' => InventoryItem::active()->count(),
                'total_value' => (float) InventoryItem::active()->sum(DB::raw('current_stock * unit_cost')),
                'low_stock' => InventoryItem::active()->lowStock()->count(),
            ],
            'filters' => $request->only(['search', 'category_id', 'warehouse_id', 'low_stock', 'active']),
            'options' => $this->options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Inventory/Create', [
            'options' => $this->options(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('inventory.create'), 403);

        $validated = $this->validated($request);
        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;
        $validated['current_stock'] = 0;

        $item = InventoryItem::create($validated);

        return redirect()->route('inventory.show', $item)->with('success', 'Inventory item created. Record a receipt to add stock.');
    }

    public function show(InventoryItem $inventory): Response
    {
        $inventory->load(['category', 'uom', 'warehouse', 'movements.user', 'movements.warehouse']);

        return Inertia::render('Inventory/Show', [
            'item' => $inventory,
            'stats' => [
                'stock_value' => (float) $inventory->current_stock * (float) $inventory->unit_cost,
                'total_movements' => $inventory->movements()->count(),
            ],
        ]);
    }

    public function edit(InventoryItem $inventory): Response
    {
        return Inertia::render('Inventory/Edit', [
            'item' => $inventory,
            'options' => $this->options(),
        ]);
    }

    public function update(Request $request, InventoryItem $inventory): RedirectResponse
    {
        abort_unless($request->user()->can('inventory.update'), 403);

        $validated = $this->validated($request, $inventory);
        $validated['updated_by'] = $request->user()->id;
        unset($validated['current_stock']);
        $inventory->update($validated);

        return redirect()->route('inventory.show', $inventory)->with('success', 'Inventory item updated.');
    }

    public function destroy(Request $request, InventoryItem $inventory): RedirectResponse
    {
        abort_unless($request->user()->can('inventory.delete'), 403);

        if ($inventory->movements()->exists()) {
            return back()->with('error', 'Cannot delete an item with stock movements. Deactivate it instead.');
        }

        $inventory->delete();

        return redirect()->route('inventory.index')->with('success', 'Inventory item deleted.');
    }

    public function movement(Request $request, InventoryItem $inventory): RedirectResponse
    {
        abort_unless($request->user()->can('inventory.adjust'), 403);

        $validated = $request->validate([
            'type' => ['required', 'in:receipt,issue,return,adjustment'],
            'quantity' => ['required', 'numeric', 'not_in:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $quantity = (float) $validated['quantity'];

        if (in_array($validated['type'], ['receipt', 'return', 'issue'], true) && $quantity <= 0) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'quantity' => 'Quantity must be greater than zero for receipt, return and issue movements.',
            ]);
        }

        $recorded = DB::transaction(function () use ($request, $inventory, $validated, $quantity) {
            $locked = InventoryItem::whereKey($inventory->id)->lockForUpdate()->firstOrFail();

            $signed = match ($validated['type']) {
                'receipt', 'return' => abs($quantity),
                'issue' => -abs($quantity),
                'adjustment' => $quantity,
            };

            if ((float) $locked->current_stock + $signed < 0) {
                return false;
            }

            $locked->increment('current_stock', $signed);

            StockMovement::create([
                'inventory_item_id' => $locked->id,
                'warehouse_id' => $locked->warehouse_id,
                'type' => $validated['type'],
                'quantity' => $signed,
                'unit_cost' => $validated['unit_cost'] ?? $locked->unit_cost,
                'notes' => $validated['notes'] ?? null,
                'moved_by' => $request->user()->id,
                'moved_at' => now(),
            ]);

            return true;
        });

        if (! $recorded) {
            return back()->with('error', 'Insufficient stock for this issue or negative adjustment.');
        }

        return back()->with('success', 'Stock movement recorded.');
    }

    private function validated(Request $request, ?InventoryItem $item = null): array
    {
        return $request->validate([
            'sku' => ['required', 'string', 'max:50', Rule::unique('inventory_items', 'sku')->ignore($item?->id)],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'warehouse_id' => ['nullable', 'exists:lookups,id'],
            'category_id' => ['nullable', 'exists:lookups,id'],
            'uom_id' => ['nullable', 'exists:lookups,id'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'max_stock' => ['nullable', 'numeric', 'min:0'],
            'reorder_level' => ['nullable', 'numeric', 'min:0'],
            'current_stock' => ['nullable', 'numeric', 'min:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'location_code' => ['nullable', 'string', 'max:50'],
            'is_active' => ['boolean'],
        ]);
    }

    private function options(): array
    {
        return [
            'categories' => Lookup::options('inventory_category'),
            'uoms' => Lookup::options('uom'),
            'warehouses' => Lookup::options('warehouse'),
        ];
    }
}
