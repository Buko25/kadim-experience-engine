<?php
/**
 * [kadim_experience] — mounts sealed Experience Root + gallery shell.
 * Production boot mirrors lab bootHero (init → ready → start → scroll).
 * Host layout quarantine for Elementor wrappers (Decision 033).
 * Does not alter engine Story/timeline/SM/Hero/Gallery algorithms.
 */

if (!defined('ABSPATH')) {
    exit;
}

class Kadim_Bridge_Shortcode {

    /** @var bool */
    private static $boot_queued = false;

    /** @var bool */
    private static $layout_queued = false;

    public static function register() {

        add_shortcode('kadim_experience', array(__CLASS__, 'render'));

    }

    /**
     * @param array|string $atts
     * @return string
     */
    public static function render($atts = array()) {

        unset($atts);

        if (!kadim_bridge_engine_present()) {
            if (current_user_can('edit_posts')) {
                return '<p class="kadim-bridge-missing">[kadim_experience] Engine package missing at <code>' .
                    esc_html(KADIM_ENGINE_PATH) . '</code></p>';
            }
            return '';
        }

        static $rendered = false;
        if ($rendered) {
            return '<!-- kadim_experience: already mounted -->';
        }
        $rendered = true;

        $shell = '';
        $shell_file = trailingslashit(KADIM_ENGINE_PATH) . 'css/gallery-shell.html';
        if (is_readable($shell_file)) {
            $shell = (string) file_get_contents($shell_file);
        }

        self::queue_host_layout_quarantine();
        self::queue_hero_boot();

        add_filter('body_class', array(__CLASS__, 'body_class'));

        ob_start();
        ?>
<!-- World 1 — sealed Experience Root (Host Boundary Option B) -->
<div id="kadim-experience-root" class="kadim-experience-root" data-kadim-host="experience-root" data-kadim-bridge="<?php echo esc_attr(KADIM_BRIDGE_VERSION); ?>">

  <div class="kadim-scroll-track">
    <div id="hero-stage" class="kadim-sticky-hero">
      <canvas id="story-canvas" aria-label="Kadim Hero"></canvas>
    </div>
    <div id="scroll-track" aria-hidden="true"></div>
  </div>

  <div id="kadim-gallery-mount">
    <?php
    // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Freeze gallery-shell.html from engine package
    echo $shell;
    ?>
  </div>

</div>
<!-- /World 1 — place World 2 (normal WP/Elementor content) AFTER this shortcode -->
        <?php
        return (string) ob_get_clean();

    }

    /**
     * @param string[] $classes
     * @return string[]
     */
    public static function body_class($classes) {

        $classes[] = 'kadim-bridge-mounted';
        return $classes;

    }

    /**
     * Neutralize Elementor boxed padding / content-width / flex gaps around the mount.
     * Engine CSS untouched — host wrappers only.
     */
    private static function queue_host_layout_quarantine() {

        if (self::$layout_queued) {
            return;
        }
        self::$layout_queued = true;

        $css = <<<'CSS'
/* Bridge host quarantine — Elementor must not shrink first Hero measure */
.e-con:has(#kadim-experience-root),
.e-con:has(#kadim-experience-root) > .e-con-inner {
	--padding-top: 0px;
	--padding-right: 0px;
	--padding-bottom: 0px;
	--padding-left: 0px;
	--content-width: 100%;
	--container-max-width: 100%;
	--gap: 0px;
	--row-gap: 0px;
	--column-gap: 0px;
	--overflow: visible;
	--height: auto;
	--min-height: 0;
	max-width: none !important;
	width: 100% !important;
	align-items: stretch !important;
	justify-content: flex-start !important;
	overflow: visible !important;
}
.elementor-widget-shortcode:has(#kadim-experience-root),
.elementor-widget-shortcode:has(#kadim-experience-root) > .elementor-widget-container,
.elementor-shortcode:has(#kadim-experience-root) {
	width: 100% !important;
	max-width: none !important;
	height: auto !important;
	margin: 0 !important;
	padding: 0 !important;
	overflow: visible !important;
}
body.kadim-bridge-mounted .elementor-widget-shortcode .elementor-widget-container {
	height: auto !important;
}
CSS;

        if (function_exists('wp_add_inline_style')) {
            wp_add_inline_style('kadim-engine', $css);
            return;
        }

        add_action('wp_head', function () use ($css) {
            echo '<style id="kadim-bridge-host-layout">' . $css . '</style>';
        }, 40);

    }

    /**
     * Lab parity: host must call KadimHero.init().
     * After init, remeasure once layout has applied kadim-hero-active (fixed 100vh).
     */
    private static function queue_hero_boot() {

        if (self::$boot_queued) {
            return;
        }
        self::$boot_queued = true;

        $js = <<<'JS'
(function () {
    if (window.__kadimBridgeHeroBooted) return;
    var hero = window.KadimHero;
    var events = window.KadimEvents;
    if (!hero || !events) {
        console.error("[KADIM][BRIDGE] Hero boot skipped — KadimHero/KadimEvents missing");
        return;
    }
    if (!document.getElementById("story-canvas")) {
        console.error("[KADIM][BRIDGE] Hero boot skipped — #story-canvas missing");
        return;
    }
    window.__kadimBridgeHeroBooted = true;

    function canDriveTimeline() {
        if (!hero || !hero.getState) return false;
        var state = hero.getState();
        return (
            state === "READY" ||
            state === "PLAYING" ||
            state === "PAUSED"
        );
    }

    function onScroll() {
        if (hero.isReverseScrubActive && hero.isReverseScrubActive()) return;
        if (document.body && document.body.classList.contains("kadim-hero-reverse-active")) return;
        if (
            (window.KadimPhase && window.KadimPhase.isStacked()) ||
            (hero.isStackedLifecycle && hero.isStackedLifecycle())
        ) {
            return;
        }
        if (hero.getState && hero.getState() === "FINISHED") return;
        if (!canDriveTimeline()) return;
        if (typeof hero.progressFromHeroScroll === "function") {
            hero.updateTimeline(hero.progressFromHeroScroll());
        }
    }

    function settleLayout(reason) {
        if (!hero.initialized || hero._destroyed) return;
        if (typeof hero.resize === "function") {
            hero.resize();
        }
        if (window.KadimResponsive && typeof window.KadimResponsive.sync === "function") {
            window.KadimResponsive.sync(reason || "bridge-layout-settle");
        }
    }

    function restoreAfterBfCache() {
        if (!hero.initialized || hero._destroyed) {
            window.location.reload();
            return;
        }

        var state = hero.getState ? hero.getState() : null;
        var firstPass = !window.KadimPhase || window.KadimPhase.isFirstPass();

        if (
            firstPass &&
            typeof hero.setHeroViewportState === "function" &&
            (
                state === "LOADING" ||
                state === "READY" ||
                state === "PLAYING" ||
                state === "PAUSED" ||
                state === "FINISHED"
            )
        ) {
            hero.setHeroViewportState(true, state === "FINISHED");
        }

        if (typeof history !== "undefined" && history.scrollRestoration) {
            history.scrollRestoration = "manual";
        }

        settleLayout("bfcache-pageshow");
        onScroll();
        console.log("[KADIM][STATUS] Bridge BFCache restore", state);
    }

    events.on("kadim:hero:ready", function () {
        hero.start();
        onScroll();
        settleLayout("bridge-hero-ready");
    });

    window.addEventListener("scroll", onScroll, { passive: true });

    if (typeof history !== "undefined" && history.scrollRestoration) {
        history.scrollRestoration = "manual";
    }

    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            restoreAfterBfCache();
        }
    });

    hero.init();

    /*
      init() measures #hero-stage BEFORE kadim-hero-active (fixed 100vw/100vh).
      Inside Elementor boxed flex that first measure is content-width × (100vh − menu).
      One rAF settle after active CSS applies — no Hero algorithm change.
    */
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            settleLayout("bridge-raf");
        });
    });

    window.addEventListener("load", function () {
        settleLayout("bridge-load");
    }, { once: true });
})();
JS;

        if (function_exists('wp_add_inline_script')) {
            wp_add_inline_script('kadim-hero', $js, 'after');
            return;
        }

        add_action('wp_footer', function () use ($js) {
            echo '<script id="kadim-bridge-hero-boot">' . $js . '</script>';
        }, 25);

    }

}
