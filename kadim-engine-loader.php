<?php
/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Loader (WordPress host)
File    : kadim-engine-loader.php
Version : 7.3.0-rc1.4
Status  : Release Candidate / WP Staging

Host-only: resolves asset base URI + enqueues RC1 graph.
Does NOT own Experience runtime (Host Boundary Option B).

Optional wp-config / theme defines:
  define('KADIM_ENGINE_URI', 'https://staging.example/wp-content/themes/x/kadim-engine');
  define('KADIM_DEBUG', true); // STATUS + VERBOSE logs

Filter: kadim_engine_base_uri

====================================================
*/

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Public base URI for the engine package (trailing slash).
 * Default: /kadim-engine/ (web root package) — RC1 Hostinger convention.
 */
function kadim_engine_base_uri() {

    if (defined('KADIM_ENGINE_URI') && KADIM_ENGINE_URI) {
        return trailingslashit(KADIM_ENGINE_URI);
    }

    $detected = '';

    /* public_html/kadim-engine/ — prefer home URL, never plugins_url */
    if (defined('ABSPATH')) {
        $root_engine = wp_normalize_path(ABSPATH . 'kadim-engine');
        $loader_dir = wp_normalize_path(dirname(__FILE__));
        if ($loader_dir === $root_engine || strpos($loader_dir, $root_engine . '/') === 0) {
            $detected = trailingslashit(home_url('/kadim-engine'));
        }
    }

    /* Theme: .../themes/{theme}/kadim-engine/kadim-engine-loader.php */
    if (!$detected && function_exists('get_theme_file_uri')) {
        $theme_candidate = get_theme_file_uri('kadim-engine/kadim-engine-loader.php');
        if ($theme_candidate) {
            $detected = trailingslashit(dirname($theme_candidate));
        }
    }

    /* Only if this loader file actually lives under wp-content/plugins */
    if (!$detected && defined('WP_PLUGIN_DIR') && defined('WPINC')) {
        $plugin_root = wp_normalize_path(WP_PLUGIN_DIR);
        $loader_dir = wp_normalize_path(dirname(__FILE__));
        if (strpos($loader_dir, $plugin_root) === 0) {
            $detected = trailingslashit(plugins_url('', __FILE__));
        }
    }

    $base = $detected ? $detected : trailingslashit(home_url('/kadim-engine'));

    /**
     * @param string $base Trailing-slash engine root URI
     */
    return apply_filters('kadim_engine_base_uri', $base);

}

function kadim_engine_enqueue() {

    $base = kadim_engine_base_uri();
    $ver = '7.3.0-rc1.4';
    $debug = defined('KADIM_DEBUG') && KADIM_DEBUG;

    /*
    ====================================================
    FEATURE FLAGS + LOG GATE (v7.3) — must load first
    ====================================================
    */

    wp_enqueue_script(
        'kadim-flags',
        $base . 'js/core/kadim.flags.js',
        [],
        $ver,
        true
    );

    /* Host bridge — config/asset base for non-lab pages (RC1 paths unchanged when default) */
    $host_bridge = sprintf(
        'window.KadimHost=Object.assign(window.KadimHost||{},%s);',
        wp_json_encode(array(
            'baseUri' => $base,
            'configUrl' => $base . 'gallery.config.json',
            'version' => $ver,
        ))
    );
    wp_add_inline_script('kadim-flags', $host_bridge, 'before');

    if ($debug) {
        wp_add_inline_script(
            'kadim-flags',
            'window.KadimFlags=Object.assign(window.KadimFlags||{},{LOG_STATUS:true,LOG_VERBOSE:true,LOG_EMIT:false,LOG_ERRORS:true});',
            'before'
        );
    }

    wp_enqueue_script(
        'kadim-log-gate',
        $base . 'js/core/kadim.log-gate.js',
        ['kadim-flags'],
        $ver,
        true
    );

    /*
    ====================================================
    CSS
    ====================================================
    */

    wp_enqueue_style(
        'kadim-engine',
        $base . 'css/kadim.engine.css',
        [],
        $ver
    );

    wp_enqueue_style(
        'kadim-gallery-transition',
        $base . 'css/kadim.gallery.transition.css',
        ['kadim-engine'],
        $ver
    );

    wp_enqueue_style(
        'kadim-hero-scenes',
        $base . 'css/kadim.hero.scenes.css',
        ['kadim-gallery-transition'],
        $ver
    );

    wp_enqueue_style(
        'kadim-responsive',
        $base . 'css/kadim.responsive.css',
        ['kadim-hero-scenes', 'kadim-gallery-transition', 'kadim-engine'],
        $ver
    );

    /*
    ====================================================
    EVENTS / CONSTANTS / CORE
    ====================================================
    */

    wp_enqueue_script(
        'kadim-events',
        $base . 'js/events/kadim.events.js',
        ['kadim-constants', 'kadim-log-gate'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-constants',
        $base . 'js/core/kadim.constants.js',
        ['kadim-log-gate'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-core',
        $base . 'js/core/kadim.core.js',
        ['kadim-events', 'kadim-constants'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-phase',
        $base . 'js/core/kadim.phase.js',
        ['kadim-core', 'kadim-constants', 'kadim-events'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-bootstrap',
        $base . 'js/core/kadim.bootstrap.js',
        ['kadim-core', 'kadim-phase'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-hero-controller',
        $base . 'js/controllers/kadim.hero.controller.js',
        ['kadim-bootstrap'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-hero',
        $base . 'js/modules/kadim.hero.js',
        ['kadim-hero-controller'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-transition-controller',
        $base . 'js/controllers/kadim.transition.controller.js',
        ['kadim-hero'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-transition',
        $base . 'js/modules/kadim.transition.js',
        ['kadim-transition-controller'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-gallery-controller',
        $base . 'js/controllers/kadim.gallery.controller.js',
        ['kadim-transition'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-gallery',
        $base . 'js/modules/kadim.gallery.js',
        ['kadim-gallery-controller'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-ses-yonetici',
        $base . 'js/utils/SesYonetici.js',
        ['kadim-gallery'],
        $ver,
        true
    );

    wp_enqueue_script(
        'kadim-responsive',
        $base . 'js/modules/kadim.responsive.js',
        ['kadim-core', 'kadim-constants'],
        $ver,
        true
    );

}

add_action(
    'wp_enqueue_scripts',
    'kadim_engine_enqueue'
);
