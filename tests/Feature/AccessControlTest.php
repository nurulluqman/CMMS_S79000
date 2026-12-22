<?php

namespace Tests\Feature;

use App\Models\MaintenanceRequest;
use App\Models\User;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccessControlTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    private function user(string $email): User
    {
        return User::where('email', $email)->firstOrFail();
    }

    public function test_technician_lands_on_work_orders_after_login(): void
    {
        $response = $this->post('/login', [
            'email' => 'user@aab.test',
            'password' => $this->demoPassword('technician'),
        ]);

        $response->assertRedirect(route('work-orders.index', absolute: false));
        $this->assertAuthenticatedAs($this->user('user@aab.test'));
    }

    public function test_viewer_lands_on_dashboard_and_can_open_reports(): void
    {
        $this->post('/login', [
            'email' => 'viewer@aab.test',
            'password' => $this->demoPassword('viewer'),
        ])->assertRedirect(route('dashboard', absolute: false));

        $viewer = $this->user('viewer@aab.test');
        $this->actingAs($viewer)->get('/reports')->assertOk();
        $this->actingAs($viewer)->get('/work-orders')->assertOk();
        $this->actingAs($viewer)->get('/inventory')->assertOk();
    }

    public function test_technician_only_sees_assigned_or_supervised_work_orders(): void
    {
        $technician = $this->user('user@aab.test');

        $visible = WorkOrder::where('assigned_to', $technician->id)->count();
        $this->assertGreaterThan(0, $visible);
        $this->assertLessThan(WorkOrder::count(), $visible);

        $response = $this->actingAs($technician)->get('/work-orders');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('WorkOrders/Index')
            ->has('workOrders.data', $visible)
        );
    }

    public function test_technician_only_sees_their_own_maintenance_requests(): void
    {
        $technician = $this->user('user@aab.test');
        $own = MaintenanceRequest::where('requested_by', $technician->id)->count();

        $this->actingAs($technician)->get('/maintenance-requests')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('MaintenanceRequests/Index')
                ->has('requests.data', $own)
            );
    }

    public function test_technician_cannot_access_admin_areas(): void
    {
        $technician = $this->user('user@aab.test');

        $this->actingAs($technician)->get('/settings/users')->assertForbidden();
        $this->actingAs($technician)->get('/settings/roles')->assertForbidden();
        $this->actingAs($technician)->get('/settings/audit')->assertForbidden();
        $this->actingAs($technician)->get('/reports')->assertForbidden();
        $this->actingAs($technician)->get('/assets/create')->assertForbidden();
    }

    public function test_technician_cannot_view_an_unassigned_work_order(): void
    {
        $technician = $this->user('user@aab.test');
        $other = WorkOrder::where('assigned_to', '!=', $technician->id)->firstOrFail();

        $this->actingAs($technician)->get("/work-orders/{$other->id}")->assertForbidden();
    }

    public function test_admin_can_access_all_management_areas(): void
    {
        $admin = $this->user('admin@aab.test');

        foreach ([
            '/dashboard',
            '/assets',
            '/work-orders',
            '/maintenance-requests',
            '/pm-plans',
            '/inventory',
            '/reports',
            '/settings/users',
            '/settings/roles',
            '/settings/master-data/yard',
            '/settings/audit',
            '/profile',
        ] as $route) {
            $this->actingAs($admin)->get($route)->assertOk();
        }
    }

    public function test_inactive_users_cannot_login(): void
    {
        $user = $this->user('user@aab.test');
        $user->update(['is_active' => false]);

        $this->post('/login', [
            'email' => 'user@aab.test',
            'password' => $this->demoPassword('technician'),
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }
}
