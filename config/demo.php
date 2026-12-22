<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Synthetic Demo Account Passwords
    |--------------------------------------------------------------------------
    |
    | Demo account passwords are supplied through the untracked .env file
    | (or the host's secret/configuration store) and are never committed.
    | Use DEMO_*_PASSWORD placeholders from .env.example or
    | .env.production.example as a starting point. Rotate these synthetic
    | demonstration credentials before any public marking period.
    |
    */

    'passwords' => [
        'chief' => env('DEMO_CHIEF_PASSWORD'),
        'technician' => env('DEMO_TECHNICIAN_PASSWORD'),
        'viewer' => env('DEMO_VIEWER_PASSWORD'),
    ],
];
