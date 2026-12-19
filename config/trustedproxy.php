<?php

$proxies = env('TRUSTED_PROXIES');

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | Comma-separated proxy IPs/CIDRs, "*" to trust the direct caller, or null
    | when the application is served directly (for example by FrankenPHP).
    |
    */

    'proxies' => is_string($proxies) && trim($proxies) === '' ? null : $proxies,

];
