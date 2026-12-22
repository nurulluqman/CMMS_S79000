<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SettingsTest extends TestCase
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

    public function test_admin_can_create_and_update_a_user_with_roles(): void
    {
        $admin = $this->admin();
        $password = Str::password(24);

        $this->actingAs($admin)->post('/settings/users', [
            'name' => 'Test Technician',
            'email' => 'test.tech@aab.test',
            'employee_no' => 'AAB-9001',
            'password' => $password,
            'password_confirmation' => $password,
            'roles' => ['Technician'],
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $user = User::where('email', 'test.tech@aab.test')->firstOrFail();
        $this->assertTrue($user->hasRole('Technician'));

        $this->actingAs($admin)->put("/settings/users/{$user->id}", [
            'name' => 'Updated Technician',
            'email' => 'test.tech@aab.test',
            'employee_no' => 'AAB-9001',
            'roles' => ['Technician', 'Viewer'],
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertSame('Updated Technician', $user->name);
        $this->assertTrue($user->hasAllRoles(['Technician', 'Viewer']));
    }

    public function test_admin_can_deactivate_another_user_but_not_self(): void
    {
        $admin = $this->admin();
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($admin)->delete("/settings/users/{$technician->id}")
            ->assertSessionHasNoErrors();

        $this->assertFalse($technician->fresh()->is_active);

        $this->actingAs($admin)->delete("/settings/users/{$admin->id}")
            ->assertSessionHas('error');

        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_admin_can_create_a_role_and_update_its_permissions(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/roles', [
            'name' => 'Test Planner',
        ])->assertSessionHasNoErrors();

        $role = Role::where('name', 'Test Planner')->firstOrFail();
        $this->assertSame(0, $role->permissions()->count());

        $this->actingAs($admin)->put("/settings/roles/{$role->id}", [
            'permissions' => ['assets.view', 'work_orders.view'],
        ])->assertSessionHasNoErrors();

        $this->assertTrue($role->fresh()->hasPermissionTo('assets.view'));
        $this->assertTrue($role->fresh()->hasPermissionTo('work_orders.view'));
    }

    public function test_chief_engineer_keeps_all_permissions(): void
    {
        $admin = $this->admin();
        $role = Role::where('name', 'Chief Engineer')->firstOrFail();
        $permissionCount = $role->permissions()->count();

        $this->actingAs($admin)->put("/settings/roles/{$role->id}", [
            'permissions' => ['assets.view'],
        ])->assertSessionHasNoErrors();

        $this->assertSame($permissionCount, $role->fresh()->permissions()->count());
    }

    public function test_non_admin_cannot_manage_users_or_roles(): void
    {
        $technician = User::where('email', 'user@aab.test')->firstOrFail();

        $this->actingAs($technician)->post('/settings/users', [
            'name' => 'Nope',
            'email' => 'nope@aab.test',
        ])->assertForbidden();

        $this->actingAs($technician)->post('/settings/roles', [
            'name' => 'Nope Role',
        ])->assertForbidden();
    }
}
