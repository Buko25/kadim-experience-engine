<?php
/**
 * Kadim WP Staging bootstrap (theme functions.php snippet)
 *
 * require_once get_stylesheet_directory() . '/kadim-engine/wp/kadim-staging-bootstrap.php';
 *
 * Or copy the require of kadim-engine-loader.php into functions.php.
 *
 * Optional:
 *   define('KADIM_ENGINE_URI', get_stylesheet_directory_uri() . '/kadim-engine');
 *   define('KADIM_DEBUG', true); // staging only
 */

if (!defined('ABSPATH')) {
    exit;
}

$kadim_loader = dirname(__DIR__) . '/kadim-engine-loader.php';

if (is_readable($kadim_loader)) {
    require_once $kadim_loader;
} else {
    error_log('[KADIM] kadim-engine-loader.php not found at ' . $kadim_loader);
}
