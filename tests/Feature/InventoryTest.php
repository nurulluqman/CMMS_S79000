<?php

namespace Tests\Feature;

use App\Models\InventoryItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InventoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    private function admin(): User
    {
        return User::where('email', 'admin@aab.test')->firstOrFail();
    }

    public function test_receipt_and_issue_movements_update_stock(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::firstOrFail();
        $startingStock = (float) $item->current_stock;
        $startingMovements = \App\Models\StockMovement::count();

        $this->actingAs($admin)->post("/inventory/{$item->id}/movement", [
            'type' => 'receipt',
            'quantity' => 10,
            'unit_cost' => 25,
            'notes' => 'Test receipt',
        ])->assertSessionHasNoErrors();

        $this->assertSame($startingStock + 10, (float) $item->fresh()->current_stock);

        $this->actingAs($admin)->post("/inventory/{$item->id}/movement", [
            'type' => 'issue',
            'quantity' => 4,
            'notes' => 'Test issue',
        ])->assertSessionHasNoErrors();

        $this->assertSame($startingStock + 6, (float) $item->fresh()->current_stock);
        $this->assertDatabaseCount('stock_movements', $startingMovements + 2);
    }

    public function test_issue_cannot_exceed_available_stock(): void
    {
        $admin = $this->admin();
        $item = InventoryItem::firstOrFail();
        $startingMovements = \App\Models\StockMovement::count();

        $this->actingAs($admin)->post("/inventory/{$item->id}/movement", [
            'type' => 'issue',
            'quantity' => (float) $item->current_stock + 100,
        ])->assertSessionHas('error');

        $this->assertSame((float) $item->current_stock, (float) $item->fresh()->current_stock);
        $this->assertDatabaseCount('stock_movements', $startingMovements);
    }

    public function test_low_stock_scope_and_page_render(): void
    {
        $admin = $this->admin();
        $lowStockCount = InventoryItem::active()->lowStock()->count();

        $this->assertGreaterThan(0, $lowStockCount);

        $this->actingAs($admin)->get('/inventory')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Inventory/Index')
                ->where('stats.low_stock', $lowStockCount)
            );
    }

    public function test_item_can_be_created_and_updated(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/inventory', [
            'sku' => 'SP-TEST-01',
            'name' => 'Test gasket',
            'unit_cost' => 12.5,
            'reorder_level' => 2,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $item = InventoryItem::where('sku', 'SP-TEST-01')->firstOrFail();
        $this->assertSame(0.0, (float) $item->current_stock);

        $this->actingAs($admin)->put("/inventory/{$item->id}", [
            'sku' => 'SP-TEST-01',
            'name' => 'Test gasket updated',
            'unit_cost' => 15,
            'reorder_level' => 3,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $this->assertSame('Test gasket updated', $item->fresh()->name);
    }
}
