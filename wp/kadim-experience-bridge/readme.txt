=== Kadim Experience Bridge ===
Contributors: burakkotan
Tags: kadim, experience, host-boundary, elementor
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 1.0.4
License: GPLv2 or later

Bridges WordPress to the Kadim Experience Engine at /kadim-engine/. Does not own runtime.

== Description ==

Architecture:

  WordPress → Kadim Experience Bridge → Experience Engine (/kadim-engine/)

* Requires the Experience Engine package extracted to `public_html/kadim-engine/`
* Loads `kadim-engine-loader.php` (enqueue + KadimHost)
* Shortcode `[kadim_experience]` mounts the sealed Experience Root + gallery shell
* After mount, boots Hero (init → ready → start) — same as lab host
* Quarantines Elementor boxed padding/width around the mount; settles canvas after first layout
* Tools → Kadim Experience: read-only health (no settings)

This plugin is NOT the Experience Engine. Do not put Story/Hero/Gallery logic here.

== Installation ==

1. Upload `kadim-experience-bridge` to `wp-content/plugins/`
2. Ensure `public_html/kadim-engine/` exists (deploy ZIP)
3. Activate the plugin
4. Add `[kadim_experience]` on the Experience page
5. Place World 2 content after the shortcode

== Changelog ==

= 1.0.0 =
* Initial bridge: boot loader, shortcode mount, Tools health page
