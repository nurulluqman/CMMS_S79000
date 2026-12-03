<?php

namespace Tests\Feature;

use App\Models\Lookup;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataTest extends TestCase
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

    public function test_admin_can_create_update_and_delete_master_data(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/master-data/trade', [
            'code' => 'TEST',
            'name' => 'Test Trade',
            'description' => 'Created by a feature test.',
            'sort_order' => 10,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $lookup = Lookup::where('type', 'trade')->where('code', 'TEST')->firstOrFail();

        $this->actingAs($admin)->put("/settings/master-data/trade/{$lookup->id}", [
            'code' => 'TEST',
            'name' => 'Updated Trade',
            'sort_order' => 5,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $this->assertSame('Updated Trade', $lookup->fresh()->name);

        $this->actingAs($admin)->delete("/settings/master-data/trade/{$lookup->id}")
            ->assertSessionHasNoErrors();

        $this->assertSoftDeleted($lookup);
    }

    public function test_parent_must_match_the_configured_type(): void
    {
        $admin = $this->admin();
        $assetCategory = Lookup::where('type', 'asset_category')->firstOrFail();

        $this->actingAs($admin)->post('/settings/master-data/department', [
            'code' => 'BADPARENT',
            'name' => 'Bad Parent Department',
            'parent_id' => $assetCategory->id,
            'is_active' => true,
        ])->assertSessionHasErrors('parent_id');
    }

    public function test_referenced_master_data_cannot_be_deleted(): void
    {
        $admin = $this->admin();
        $trade = Lookup::where('type', 'trade')->where('code', 'MECH')->firstOrFail();

        $this->actingAs($admin)->delete("/settings/master-data/trade/{$trade->id}")
            ->assertSessionHas('error');

        $this->assertDatabaseHas('lookups', ['id' => $trade->id]);
    }

    public function test_master_data_can_be_exported_as_csv(): void
    {
        $response = $this->actingAs($this->admin())
            ->get('/settings/master-data/trade/export');

        $response->assertOk();
        $this->assertStringContainsString(
            'text/csv',
            $response->headers->get('content-type'),
        );

        $content = $response->streamedContent();
        $this->assertStringContainsString('Code,Name,Description', $content);
        $this->assertStringContainsString('MECH', $content);
    }

    public function test_unknown_master_data_type_returns_404(): void
    {
        $this->actingAs($this->admin())->get('/settings/master-data/not-a-type')->assertNotFound();
    }

    public function test_technician_cannot_manage_master_data(): void
    {
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($technician)->post('/settings/master-data/trade', [
            'code' => 'NOPE',
            'name' => 'Nope',
        ])->assertForbidden();

        $this->actingAs($technician)
            ->get('/settings/master-data/trade/export')
            ->assertForbidden();
    }
}
