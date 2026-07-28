<?php
/**
 * Read-only health checks against /kadim-engine/ (no runtime mutation).
 */

if (!defined('ABSPATH')) {
    exit;
}

class Kadim_Bridge_Health {

    /**
     * @return array<string,array{ok:bool,label:string,detail:string}>
     */
    public static function run() {

        $path = trailingslashit(KADIM_ENGINE_PATH);
        $uri = trailingslashit(KADIM_ENGINE_URI);
        $checks = array();

        $checks['loader'] = self::file_check(
            'Loader',
            $path . 'kadim-engine-loader.php',
            'kadim-engine-loader.php'
        );

        $checks['config'] = self::file_check(
            'gallery.config.json',
            $path . 'gallery.config.json',
            'gallery.config.json'
        );

        $frame_glob = glob($path . 'assets/img/Kedim_Frame_*.webp');
        $frame_count = is_array($frame_glob) ? count($frame_glob) : 0;
        $checks['frames'] = array(
            'ok' => $frame_count >= 407,
            'label' => 'Frames',
            'detail' => $frame_count . ' WebP (expected 407)',
        );

        $checks['css'] = self::file_check(
            'CSS',
            $path . 'css/kadim.engine.css',
            'css/kadim.engine.css'
        );

        $checks['js'] = self::file_check(
            'JS',
            $path . 'js/core/kadim.flags.js',
            'js/core/kadim.flags.js'
        );

        $checks['shell'] = self::file_check(
            'Gallery shell',
            $path . 'css/gallery-shell.html',
            'css/gallery-shell.html'
        );

        $video = $path . 'assets/video/Logo_hareketli.mp4';
        $checks['video'] = self::file_check(
            'Transition video',
            $video,
            'assets/video/Logo_hareketli.mp4'
        );

        $version = self::read_engine_version($path);
        $checks['version'] = array(
            'ok' => ($version !== ''),
            'label' => 'Engine Version',
            'detail' => $version !== '' ? $version : 'VERSION.md missing',
        );

        $runtime_ready = function_exists('kadim_engine_enqueue') && kadim_bridge_engine_present();
        $checks['runtime'] = array(
            'ok' => $runtime_ready,
            'label' => 'Runtime hook',
            'detail' => $runtime_ready ? 'kadim_engine_enqueue available' : 'Loader not required',
        );

        $host_ok = defined('KADIM_ENGINE_URI') && KADIM_ENGINE_URI;
        $checks['host_bridge'] = array(
            'ok' => (bool) $host_ok,
            'label' => 'Host Bridge',
            'detail' => 'Base URI ' . $uri,
        );

        return $checks;

    }

    /**
     * @return array{status:string,ready:bool,version:string,base_uri:string,path:string}
     */
    public static function summary() {

        $checks = self::run();
        $all_ok = true;
        foreach ($checks as $row) {
            if (empty($row['ok'])) {
                $all_ok = false;
                break;
            }
        }

        return array(
            'status' => $all_ok ? 'READY' : 'DEGRADED',
            'ready' => $all_ok,
            'version' => self::read_engine_version(KADIM_ENGINE_PATH),
            'base_uri' => trailingslashit(KADIM_ENGINE_URI),
            'path' => trailingslashit(KADIM_ENGINE_PATH),
            'checks' => $checks,
        );

    }

    private static function file_check($label, $abs, $rel) {

        $ok = is_readable($abs);
        return array(
            'ok' => $ok,
            'label' => $label,
            'detail' => $ok ? $rel : ('Missing: ' . $rel),
        );

    }

    private static function read_engine_version($path) {

        $file = trailingslashit($path) . 'VERSION.md';
        if (!is_readable($file)) {
            return '';
        }
        $raw = trim((string) file_get_contents($file));
        return $raw !== '' ? $raw : '';

    }

}
