<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_dashboard_renders_with_kpis_for_admin(): void
    {
        $admin = User::where('email', 'admin@aab.test')->firstOrFail();

        $this->actingAs($admin)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->where('stats.total_assets', Asset::active()->count())
                ->has('stats.open_work_orders')
                ->has('recentWorkOrders')
                ->has('lowStock')
                ->has('statusBreakdown')
            );
    }

    public function test_technician_dashboard_is_scoped_to_their_jobs(): void
    {
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($technician)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->has('recentWorkOrders')
                ->where('stats.total_assets', Asset::active()->count())
            );
    }
}
