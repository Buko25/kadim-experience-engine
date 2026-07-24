<?php
/*
====================================================

KADIM EXPERIENCE ENGINE
Module  : Loader
File    : kadim-engine-loader.php
Version : 1.0.0-alpha
Status  : Development

====================================================
*/

if (!defined('ABSPATH')) {
    exit;
}

function kadim_engine_enqueue() {

    $base = '/kadim-engine/';

    /*
    ====================================================
    CSS
    ====================================================
    */

    wp_enqueue_style(
        'kadim-engine',
        $base . 'css/kadim.engine.css',
        [],
        '1.0.0-alpha'
    );

    wp_enqueue_style(
        'kadim-gallery-transition',
        $base . 'css/kadim.gallery.transition.css',
        ['kadim-engine'],
        '1.0.0-alpha'
    );

    wp_enqueue_style(
        'kadim-hero-scenes',
        $base . 'css/kadim.hero.scenes.css',
        ['kadim-gallery-transition'],
        '1.0.0-alpha'
    );

    wp_enqueue_style(
        'kadim-responsive',
        $base . 'css/kadim.responsive.css',
        ['kadim-hero-scenes', 'kadim-gallery-transition', 'kadim-engine'],
        '7.2.0-phase-a'
    );

    /*
    ====================================================
    EVENTS
    ====================================================
    */

    wp_enqueue_script(
        'kadim-events',
        $base . 'js/events/kadim.events.js',
        ['kadim-constants'],
        '1.0.0-alpha',
        true
    );
	
	/*
	====================================================
	CONSTANTS
	====================================================
	*/

	wp_enqueue_script(
		'kadim-constants',
		$base . 'js/core/kadim.constants.js',
		[],
		'1.0.0-alpha',
		true
	);

    /*
    ====================================================
    CORE
    ====================================================
    */

    wp_enqueue_script(
        'kadim-core',
        $base . 'js/core/kadim.core.js',
        ['kadim-events', 'kadim-constants'],
        '1.0.0-alpha',
        true
    );

    wp_enqueue_script(
        'kadim-phase',
        $base . 'js/core/kadim.phase.js',
        ['kadim-core', 'kadim-constants', 'kadim-events'],
        '2.0.0',
        true
    );

    /*
    ====================================================
    BOOTSTRAP
    ====================================================
    */

    wp_enqueue_script(
        'kadim-bootstrap',
        $base . 'js/core/kadim.bootstrap.js',
        ['kadim-core', 'kadim-phase'],
        '1.0.0-alpha',
        true
    );

    /*
    ====================================================
    HERO
    ====================================================
    */

    wp_enqueue_script(
        'kadim-hero-controller',
        $base . 'js/controllers/kadim.hero.controller.js',
        ['kadim-bootstrap'],
        '1.0.0-alpha',
        true
    );

    wp_enqueue_script(
        'kadim-hero',
        $base . 'js/modules/kadim.hero.js',
        ['kadim-hero-controller'],
        '1.0.0-alpha',
        true
    );

    /*
    ====================================================
    TRANSITION
    ====================================================
    */

    wp_enqueue_script(
        'kadim-transition-controller',
        $base . 'js/controllers/kadim.transition.controller.js',
        ['kadim-hero'],
        '1.0.0-alpha',
        true
    );

    wp_enqueue_script(
        'kadim-transition',
        $base . 'js/modules/kadim.transition.js',
        ['kadim-transition-controller'],
        '1.0.0-alpha',
        true
    );

    /*
    ====================================================
    GALLERY
    ====================================================
    */

    wp_enqueue_script(
        'kadim-gallery-controller',
        $base . 'js/controllers/kadim.gallery.controller.js',
        ['kadim-transition'],
        '1.0.0-alpha',
        true
    );

    wp_enqueue_script(
        'kadim-gallery',
        $base . 'js/modules/kadim.gallery.js',
        ['kadim-gallery-controller'],
        '1.0.0-alpha',
        true
    );

    /*
    ====================================================
    AUDIO
    ====================================================
    */

    wp_enqueue_script(
        'kadim-ses-yonetici',
        $base . 'js/utils/SesYonetici.js',
        ['kadim-gallery'],
        '1.0.0-alpha',
        true
    );

    /*
    ====================================================
    RESPONSIVE (Experience Root — Host Boundary)
    ====================================================
    */

    wp_enqueue_script(
        'kadim-responsive',
        $base . 'js/modules/kadim.responsive.js',
        ['kadim-core', 'kadim-constants'],
        '7.2.0-phase-a',
        true
    );

}

add_action(
    'wp_enqueue_scripts',
    'kadim_engine_enqueue'
);
