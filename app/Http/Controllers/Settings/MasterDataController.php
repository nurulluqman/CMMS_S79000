<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Lookup;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MasterDataController extends Controller
{
    public function index(Request $request, string $type): Response
    {
        $config = $this->config($type);

        $query = Lookup::query()
            ->ofType($type)
            ->with('parent:id,name')
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->orderBy('sort_order')
            ->orderBy('name');

        return Inertia::render('Settings/MasterData/Index', [
            'type' => $type,
            'config' => $config,
            'types' => $this->typeList(),
            'items' => $query->paginate(20)->withQueryString()->through(fn (Lookup $lookup) => [
                'id' => $lookup->id,
                'code' => $lookup->code,
                'name' => $lookup->name,
                'description' => $lookup->description,
                'parent' => $lookup->parent?->name,
                'parent_id' => $lookup->parent_id,
                'sort_order' => $lookup->sort_order,
                'is_active' => $lookup->is_active,
                'is_system' => $lookup->is_system,
                'meta' => $lookup->meta ?? [],
            ]),
            'parentOptions' => $config['parent'] ? Lookup::options($config['parent']) : [],
            'filters' => $request->only(['search', 'active']),
        ]);
    }

    public function export(string $type): StreamedResponse
    {
        $config = $this->config($type);
        $metaFields = $config['meta'];
        $filename = 'aab-'.$type.'-master-data-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($type, $metaFields) {
            $handle = fopen('php://output', 'w');

            // UTF-8 BOM so Excel opens the file with the correct encoding.
            fwrite($handle, "\xEF\xBB\xBF");

            $headers = ['Code', 'Name', 'Description', 'Parent', 'Sort order', 'Active'];
            foreach ($metaFields as $field) {
                $headers[] = ucwords(str_replace('_', ' ', $field));
            }
            fputcsv($handle, $headers, ',', '"', '');

            Lookup::query()
                ->ofType($type)
                ->with('parent:id,name')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->chunk(500, function ($items) use ($handle, $metaFields) {
                    foreach ($items as $lookup) {
                        $row = [
                            $lookup->code,
                            $lookup->name,
                            $lookup->description,
                            $lookup->parent?->name,
                            $lookup->sort_order,
                            $lookup->is_active ? 'Yes' : 'No',
                        ];

                        foreach ($metaFields as $field) {
                            $row[] = $lookup->meta[$field] ?? '';
                        }

                        fputcsv($handle, $row, ',', '"', '');
                    }
                });

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function store(Request $request, string $type): RedirectResponse
    {
        abort_unless($request->user()->can('settings.master_data.manage'), 403);
        $config = $this->config($type);

        $validated = $this->validated($request, $type, $config);
        $validated['type'] = $type;
        $validated['is_system'] = false;

        Lookup::create($validated);

        return back()->with('success', $config['singular'].' created.');
    }

    public function update(Request $request, string $type, Lookup $lookup): RedirectResponse
    {
        abort_unless($request->user()->can('settings.master_data.manage'), 403);
        $config = $this->config($type);
        abort_unless($lookup->type === $type, 404);

        $validated = $this->validated($request, $type, $config, $lookup);
        unset($validated['is_system']);

        $lookup->update($validated);

        return back()->with('success', $config['singular'].' updated.');
    }

    public function destroy(Request $request, string $type, Lookup $lookup): RedirectResponse
    {
        abort_unless($request->user()->can('settings.master_data.manage'), 403);
        $config = $this->config($type);
        abort_unless($lookup->type === $type, 404);

        if ($lookup->is_system) {
            return back()->with('error', 'System records cannot be deleted.');
        }

        if (Lookup::where('parent_id', $lookup->id)->exists()) {
            return back()->with('error', 'This record has child records and cannot be deleted.');
        }

        foreach (config("master_data.references.{$type}", []) as $reference) {
            if (DB::table($reference['table'])->where($reference['column'], $lookup->id)->exists()) {
                return back()->with('error', 'This record is in use and cannot be deleted. Deactivate it instead.');
            }
        }

        $lookup->delete();

        return back()->with('success', $config['singular'].' deleted.');
    }

    private function config(string $type): array
    {
        $config = config("master_data.types.{$type}");
        abort_unless($config, 404);

        return $config + ['parent' => null, 'meta' => []];
    }

    private function typeList(): array
    {
        return collect(config('master_data.types'))
            ->map(fn ($config, $type) => [
                'type' => $type,
                'label' => $config['label'],
            ])
            ->values()
            ->all();
    }

    private function validated(Request $request, string $type, array $config, ?Lookup $lookup = null): array
    {
        $rules = [
            'code' => [
                'required', 'string', 'max:50',
                Rule::unique('lookups', 'code')->where('type', $type)->ignore($lookup?->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'parent_id' => ['nullable', 'exists:lookups,id'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'meta' => ['nullable', 'array'],
        ];

        foreach ($config['meta'] as $field) {
            $rules["meta.{$field}"] = ['nullable', 'string', 'max:255'];
        }

        $validated = $request->validate($rules);

        if ($config['parent'] && ! empty($validated['parent_id'])) {
            $parent = Lookup::where('type', $config['parent'])->find($validated['parent_id']);
            if (! $parent) {
                throw ValidationException::withMessages([
                    'parent_id' => 'The selected parent is invalid for this type.',
                ]);
            }
        }

        if (! $config['parent']) {
            $validated['parent_id'] = null;
        }

        $validated['sort_order'] = $validated['sort_order'] ?? 0;
        $validated['is_active'] = $validated['is_active'] ?? true;

        return $validated;
    }
}
