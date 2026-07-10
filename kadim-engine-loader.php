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

    /*
    ====================================================
    BOOTSTRAP
    ====================================================
    */

    wp_enqueue_script(
        'kadim-bootstrap',
        $base . 'js/core/kadim.bootstrap.js',
        ['kadim-core'],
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

}

add_action(
    'wp_enqueue_scripts',
    'kadim_engine_enqueue'
);
