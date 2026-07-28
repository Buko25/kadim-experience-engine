<?php
/**
 * Plugin Name: Kadim Experience Bridge
 * Plugin URI: https://kadimmuhabbetler.com.tr
 * Description: Bridges WordPress to the Kadim Experience Engine. Runtime is owned by /kadim-engine/ — this plugin does not redesign or control the experience.
 * Version: 1.0.2
 * Author: Burak KOTAN
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * License: GPL-2.0+
 * Text Domain: kadim-experience-bridge
 *
 * Architecture (Host Boundary Option B):
 *   WordPress → Kadim Experience Bridge → Experience Engine (/kadim-engine/)
 */

if (!defined('ABSPATH')) {
    exit;
}

define('KADIM_BRIDGE_VERSION', '1.0.2');
define('KADIM_BRIDGE_FILE', __FILE__);
define('KADIM_BRIDGE_DIR', plugin_dir_path(__FILE__));

/**
 * Absolute filesystem path to the Experience Engine package (trailing slash).
 * Default: {ABSPATH}kadim-engine/
 */
if (!defined('KADIM_ENGINE_PATH')) {
    define('KADIM_ENGINE_PATH', trailingslashit(ABSPATH . 'kadim-engine'));
}

/**
 * Public URI for the Experience Engine package (trailing slash).
 * Must be set before requiring kadim-engine-loader.php.
 */
if (!defined('KADIM_ENGINE_URI')) {
    define('KADIM_ENGINE_URI', trailingslashit(home_url('/kadim-engine')));
}

define('KADIM_ENGINE_LOADER', KADIM_ENGINE_PATH . 'kadim-engine-loader.php');

require_once KADIM_BRIDGE_DIR . 'includes/class-kadim-bridge-health.php';
require_once KADIM_BRIDGE_DIR . 'includes/class-kadim-bridge-shortcode.php';
require_once KADIM_BRIDGE_DIR . 'includes/class-kadim-bridge-admin.php';

/**
 * Whether the on-disk engine package is present.
 */
function kadim_bridge_engine_present() {
    return is_readable(KADIM_ENGINE_LOADER);
}

/**
 * Boot: require engine host loader only. Never owns Story/Hero/Gallery runtime.
 */
function kadim_bridge_boot_engine() {

    if (!kadim_bridge_engine_present()) {
        add_action('admin_notices', 'kadim_bridge_missing_engine_notice');
        return false;
    }

    if (!function_exists('kadim_engine_enqueue')) {
        require_once KADIM_ENGINE_LOADER;
    }

    return true;

}

function kadim_bridge_missing_engine_notice() {

    if (!current_user_can('activate_plugins')) {
        return;
    }

    echo '<div class="notice notice-error"><p><strong>Kadim Experience Bridge:</strong> ';
    echo esc_html__('Engine package not found. Expected folder:', 'kadim-experience-bridge');
    echo ' <code>' . esc_html(KADIM_ENGINE_PATH) . '</code></p></div>';

}

/** Front + admin health need the same presence check early. */
add_action('plugins_loaded', function () {
    kadim_bridge_boot_engine();
}, 5);

add_action('init', array('Kadim_Bridge_Shortcode', 'register'));
add_action('admin_menu', array('Kadim_Bridge_Admin', 'register_menu'));
