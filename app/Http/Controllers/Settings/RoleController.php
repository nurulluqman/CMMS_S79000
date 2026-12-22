<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index(): Response
    {
        $roles = Role::withCount(['users', 'permissions'])
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'users_count' => $role->users_count,
                'permissions_count' => $role->permissions_count,
                'is_super_admin' => $role->name === 'Chief Engineer',
            ]);

        return Inertia::render('Settings/Roles/Index', [
            'roles' => $roles,
        ]);
    }

    public function edit(Role $role): Response
    {
        $permissions = Permission::orderBy('name')->get(['id', 'name'])
            ->groupBy(fn (Permission $permission) => str_contains($permission->name, '.') ? explode('.', $permission->name)[0] : 'general')
            ->map(fn ($group, $key) => [
                'module' => $key,
                'permissions' => $group->map(fn (Permission $permission) => [
                    'id' => $permission->id,
                    'name' => $permission->name,
                ])->values(),
            ])
            ->values();

        return Inertia::render('Settings/Roles/Edit', [
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'permissions' => $role->permissions->pluck('name'),
                'is_super_admin' => $role->name === 'Chief Engineer',
            ],
            'permissionGroups' => $permissions,
        ]);
    }

    public function update(Request $request, Role $role): RedirectResponse
    {
        abort_unless($request->user()->can('settings.roles.manage'), 403);

        $validated = $request->validate([
            'permissions' => ['array'],
            'permissions.*' => ['exists:permissions,name'],
        ]);

        if ($role->name === 'Chief Engineer') {
            $role->syncPermissions(Permission::all());

            return redirect()->route('settings.roles.index')->with('success', 'Chief Engineer always keeps all permissions.');
        }

        $role->syncPermissions($validated['permissions'] ?? []);

        return redirect()->route('settings.roles.index')->with('success', 'Role permissions updated.');
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('settings.roles.manage'), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:roles,name'],
        ]);

        Role::create(['name' => $validated['name'], 'guard_name' => 'web']);

        return back()->with('success', 'Role created.');
    }
}
