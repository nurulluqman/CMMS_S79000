<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Lookup;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $query = User::query()
            ->with(['roles:id,name', 'yard:id,name', 'department:id,name'])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('employee_no', 'like', "%{$search}%");
                });
            })
            ->when($request->role, fn ($q, $role) => $q->role($role))
            ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->orderBy('name');

        return Inertia::render('Settings/Users/Index', [
            'users' => $query->paginate(15)->withQueryString()->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'employee_no' => $user->employee_no,
                'phone' => $user->phone,
                'yard' => $user->yard?->name,
                'department' => $user->department?->name,
                'roles' => $user->roles->pluck('name'),
                'is_active' => $user->is_active,
                'last_login_at' => $user->last_login_at?->diffForHumans(),
            ]),
            'filters' => $request->only(['search', 'role', 'active']),
            'options' => $this->options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Settings/Users/Create', [
            'options' => $this->options(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('settings.users.manage'), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'employee_no' => ['nullable', 'string', 'max:50', 'unique:users,employee_no'],
            'phone' => ['nullable', 'string', 'max:50'],
            'yard_id' => ['nullable', 'exists:lookups,id'],
            'department_id' => ['nullable', 'exists:lookups,id'],
            'roles' => ['required', 'array', 'min:1'],
            'roles.*' => ['exists:roles,name'],
            'is_active' => ['boolean'],
        ]);

        $roles = $validated['roles'];
        unset($validated['roles']);

        $user = User::create([
            ...$validated,
            'email_verified_at' => now(),
        ]);
        $user->syncRoles($roles);

        return redirect()->route('settings.users.index')->with('success', 'User created successfully.');
    }

    public function edit(User $user): Response
    {
        return Inertia::render('Settings/Users/Edit', [
            'user' => $user->load('roles:id,name'),
            'options' => $this->options(),
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->can('settings.users.manage'), 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
            'employee_no' => ['nullable', 'string', 'max:50', Rule::unique('users', 'employee_no')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:50'],
            'yard_id' => ['nullable', 'exists:lookups,id'],
            'department_id' => ['nullable', 'exists:lookups,id'],
            'roles' => ['required', 'array', 'min:1'],
            'roles.*' => ['exists:roles,name'],
            'is_active' => ['boolean'],
        ]);

        if ($request->user()->is($user) && isset($validated['is_active']) && ! $validated['is_active']) {
            return back()->with('error', 'You cannot deactivate your own account.');
        }

        $roles = $validated['roles'];
        unset($validated['roles']);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $user->update($validated);
        $user->syncRoles($roles);

        return redirect()->route('settings.users.index')->with('success', 'User updated successfully.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->can('settings.users.manage'), 403);

        if ($request->user()->is($user)) {
            return back()->with('error', 'You cannot deactivate your own account.');
        }

        $user->update(['is_active' => false]);

        return back()->with('success', 'User deactivated.');
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->can('settings.users.manage'), 403);

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user->update(['password' => $validated['password']]);

        return back()->with('success', 'Password reset successfully.');
    }

    private function options(): array
    {
        return [
            'roles' => Role::orderBy('name')->get(['name'])->pluck('name'),
            'yards' => Lookup::options('yard'),
            'departments' => Lookup::options('department'),
        ];
    }
}
