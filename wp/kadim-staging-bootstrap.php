<?php
/**
 * Legacy theme bootstrap — prefer Kadim Experience Bridge plugin instead.
 *
 * Recommended:
 *   wp-content/plugins/kadim-experience-bridge/
 *
 * This file remains for theme-based requires during migration.
 *
 * Optional:
 *   define('KADIM_ENGINE_URI', home_url('/kadim-engine'));
 *   define('KADIM_DEBUG', true); // staging only
 */

if (!defined('ABSPATH')) {
    exit;
}

if (!defined('KADIM_ENGINE_PATH')) {
    define('KADIM_ENGINE_PATH', trailingslashit(ABSPATH . 'kadim-engine'));
}

if (!defined('KADIM_ENGINE_URI')) {
    define('KADIM_ENGINE_URI', trailingslashit(home_url('/kadim-engine')));
}

$kadim_loader = trailingslashit(KADIM_ENGINE_PATH) . 'kadim-engine-loader.php';

if (is_readable($kadim_loader)) {
    require_once $kadim_loader;
} else {
    error_log('[KADIM] kadim-engine-loader.php not found at ' . $kadim_loader);
}
