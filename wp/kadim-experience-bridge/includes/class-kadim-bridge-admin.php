<?php
/**
 * Tools → Kadim Experience — read-only health (no settings).
 */

if (!defined('ABSPATH')) {
    exit;
}

class Kadim_Bridge_Admin {

    public static function register_menu() {

        add_management_page(
            __('Kadim Experience', 'kadim-experience-bridge'),
            __('Kadim Experience', 'kadim-experience-bridge'),
            'manage_options',
            'kadim-experience-bridge',
            array(__CLASS__, 'render_page')
        );

    }

    public static function render_page() {

        if (!current_user_can('manage_options')) {
            return;
        }

        $summary = Kadim_Bridge_Health::summary();
        $status_class = $summary['ready'] ? 'notice-success' : 'notice-warning';
        ?>
        <div class="wrap">
            <h1><?php echo esc_html__('Kadim Experience Bridge', 'kadim-experience-bridge'); ?></h1>
            <p><?php echo esc_html__('WordPress ↔ Experience Engine bridge. Runtime is owned by /kadim-engine/. No settings.', 'kadim-experience-bridge'); ?></p>

            <div class="notice <?php echo esc_attr($status_class); ?>" style="padding:12px;">
                <p>
                    <strong><?php echo esc_html__('Status', 'kadim-experience-bridge'); ?>:</strong>
                    <?php echo esc_html($summary['status']); ?>
                    &nbsp;|&nbsp;
                    <strong><?php echo esc_html__('Engine Version', 'kadim-experience-bridge'); ?>:</strong>
                    <?php echo esc_html($summary['version'] !== '' ? $summary['version'] : '—'); ?>
                    &nbsp;|&nbsp;
                    <strong><?php echo esc_html__('Bridge', 'kadim-experience-bridge'); ?>:</strong>
                    <?php echo esc_html(KADIM_BRIDGE_VERSION); ?>
                </p>
                <p>
                    <strong><?php echo esc_html__('Base URI', 'kadim-experience-bridge'); ?>:</strong>
                    <code><?php echo esc_html($summary['base_uri']); ?></code><br>
                    <strong><?php echo esc_html__('Path', 'kadim-experience-bridge'); ?>:</strong>
                    <code><?php echo esc_html($summary['path']); ?></code>
                </p>
            </div>

            <h2><?php echo esc_html__('Health Check', 'kadim-experience-bridge'); ?></h2>
            <table class="widefat striped" style="max-width:720px;">
                <thead>
                    <tr>
                        <th><?php echo esc_html__('Check', 'kadim-experience-bridge'); ?></th>
                        <th><?php echo esc_html__('Result', 'kadim-experience-bridge'); ?></th>
                        <th><?php echo esc_html__('Detail', 'kadim-experience-bridge'); ?></th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($summary['checks'] as $check) : ?>
                    <tr>
                        <td><?php echo esc_html($check['label']); ?></td>
                        <td><?php echo !empty($check['ok']) ? '✔' : '✖'; ?></td>
                        <td><code><?php echo esc_html($check['detail']); ?></code></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>

            <h2><?php echo esc_html__('Mount', 'kadim-experience-bridge'); ?></h2>
            <p><?php echo esc_html__('Add this shortcode on the Experience page (Elementor Shortcode widget or classic editor). Place normal page content after it.', 'kadim-experience-bridge'); ?></p>
            <p><code>[kadim_experience]</code></p>
        </div>
        <?php

    }

}
