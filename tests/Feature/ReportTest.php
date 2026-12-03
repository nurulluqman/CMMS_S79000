<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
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

    public function test_reports_page_renders_for_authorised_roles(): void
    {
        $this->actingAs($this->admin())->get('/reports')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Reports/Index')
                ->has('summary')
                ->has('byStatus')
                ->has('overdueWorkOrders')
            );
    }

    public function test_technician_cannot_view_reports(): void
    {
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($technician)->get('/reports')->assertForbidden();
        $this->actingAs($technician)->get('/reports/export')->assertForbidden();
    }

    public function test_work_order_and_inventory_csv_exports_are_streamed(): void
    {
        $admin = $this->admin();

        $workOrders = $this->actingAs($admin)->get('/reports/export?type=work_orders');
        $workOrders->assertOk();
        $this->assertStringContainsString('text/csv', $workOrders->headers->get('content-type'));
        $this->assertStringContainsString('Number,Title', $workOrders->streamedContent());

        $inventory = $this->actingAs($admin)->get('/reports/export?type=inventory');
        $inventory->assertOk();
        $this->assertStringContainsString('SKU', $inventory->streamedContent());
    }
}
