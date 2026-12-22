<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Activitylog\Models\Activity;
use Tests\TestCase;

class AuditLogTest extends TestCase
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

    public function test_login_and_asset_changes_are_recorded_in_the_audit_log(): void
    {
        $this->post('/login', [
            'email' => 'admin@aab.test',
            'password' => $this->demoPassword('chief'),
        ]);

        $this->assertDatabaseHas('activity_log', [
            'description' => 'Logged in',
        ]);

        $admin = $this->admin();

        $this->actingAs($admin)->post('/assets', [
            'code' => 'AST-AUDIT-01',
            'name' => 'Audited Asset',
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $asset = Asset::where('code', 'AST-AUDIT-01')->firstOrFail();

        $activity = Activity::where('subject_type', Asset::class)
            ->where('subject_id', $asset->id)
            ->where('event', 'created')
            ->first();

        $this->assertNotNull($activity);
        $this->assertSame($admin->id, $activity->causer_id);
    }

    public function test_audit_page_is_available_to_chief_engineer_only(): void
    {
        $admin = $this->admin();
        $viewer = User::where('email', 'viewer@aab.test')->firstOrFail();
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($admin)->get('/settings/audit')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Settings/Audit/Index'));

        $this->actingAs($viewer)->get('/settings/audit')->assertForbidden();
        $this->actingAs($technician)->get('/settings/audit')->assertForbidden();
    }
}
