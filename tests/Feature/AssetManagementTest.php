<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Lookup;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AssetManagementTest extends TestCase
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

    public function test_admin_can_create_an_asset(): void
    {
        $response = $this->actingAs($this->admin())->post('/assets', [
            'code' => 'AST-TEST-01',
            'name' => 'Test Crane',
            'category_id' => Lookup::where('type', 'asset_category')->where('code', 'CRANE')->value('id'),
            'status_id' => Lookup::where('type', 'asset_status')->where('code', 'OPERATIONAL')->value('id'),
            'criticality_id' => Lookup::where('type', 'criticality')->where('code', 'HIGH')->value('id'),
            'current_meter' => 100,
            'is_active' => true,
        ]);

        $asset = Asset::where('code', 'AST-TEST-01')->firstOrFail();

        $response->assertRedirect(route('assets.show', $asset, absolute: false));
        $this->assertSame('Test Crane', $asset->name);
        $this->assertSame(100.0, (float) $asset->current_meter);
    }

    public function test_asset_can_be_updated_and_a_meter_reading_recorded(): void
    {
        $admin = $this->admin();
        $asset = Asset::firstOrFail();

        $this->actingAs($admin)->put("/assets/{$asset->id}", [
            'code' => $asset->code,
            'name' => 'Renamed Asset',
            'current_meter' => 150,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $this->assertSame('Renamed Asset', $asset->fresh()->name);

        $this->actingAs($admin)->post("/assets/{$asset->id}/meters", [
            'reading' => 200,
            'reading_date' => now()->toDateString(),
            'notes' => 'Test reading',
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('asset_meters', [
            'asset_id' => $asset->id,
            'reading' => 200,
        ]);
        $this->assertSame(200.0, (float) $asset->fresh()->current_meter);
    }

    public function test_technician_cannot_create_assets(): void
    {
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($technician)->post('/assets', [
            'code' => 'AST-NOPE',
            'name' => 'Nope',
        ])->assertForbidden();
    }

    public function test_asset_with_open_work_orders_cannot_be_deleted(): void
    {
        $admin = $this->admin();
        $asset = Asset::whereHas('workOrders', fn ($query) => $query->open())->firstOrFail();

        $this->actingAs($admin)->delete("/assets/{$asset->id}")
            ->assertSessionHas('error');

        $this->assertNotSoftDeleted($asset);
    }
}
