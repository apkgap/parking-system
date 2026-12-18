<?php
/**
 * Plugin Name: OK Parking Page Meta (Accordion per Page)
 * Description: Registers per-page post meta fields on WordPress Pages using collapsible accordions that start closed and auto-open only the section matching the current page.
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Schema of per-page post meta sections aligned with the Figma pages (01-14).
 *
 * @return array<string, array<string, mixed>>
 */
function okp_get_page_meta_sections(): array {
	return [
		'home' => [
			'title'      => '01 · หน้าแรก (Home)',
			'slug_match' => [ 'home', 'front-page', 'index', 'หน้าแรก' ],
			'fields'     => [
				'_okp_page_home_tab_parking'       => [ 'label' => 'แท็บบริการ 1', 'type' => 'text', 'placeholder' => 'จองที่จอดรถ' ],
				'_okp_page_home_tab_carrent'       => [ 'label' => 'แท็บบริการ 2', 'type' => 'text', 'placeholder' => 'รถพร้อมคนขับ' ],
				'_okp_page_home_hero_title'        => [ 'label' => 'Hero หัวข้อหลักบรรทัด 1', 'type' => 'text', 'placeholder' => 'ที่จอดรถ' ],
				'_okp_page_home_hero_title_accent' => [ 'label' => 'Hero หัวข้อหลักบรรทัด 2', 'type' => 'text', 'placeholder' => 'ใกล้สนามบิน' ],
				'_okp_page_home_hero_subtitle'     => [ 'label' => 'Hero คำอธิบาย', 'type' => 'textarea', 'placeholder' => 'เลือกช่องจอดใกล้สุวรรณภูมิ พร้อมกำหนดวันและเวลาจอดล่วงหน้า' ],
				'_okp_page_home_cta_primary_text'  => [ 'label' => 'ปุ่มหลัก (CTA)', 'type' => 'text', 'placeholder' => 'เริ่มจองที่จอด' ],
				'_okp_page_home_cta_primary_url'   => [ 'label' => 'ลิงก์ปุ่มหลัก', 'type' => 'url', 'placeholder' => '/carpark' ],
				'_okp_page_home_cta_secondary'     => [ 'label' => 'ปุ่มรอง', 'type' => 'text', 'placeholder' => 'ดูวิธีจอง' ],
				'_okp_page_home_airport_code'      => [ 'label' => 'รหัสสนามบินในภาพ Hero', 'type' => 'text', 'placeholder' => 'BKK' ],
				'_okp_page_home_airport_name'      => [ 'label' => 'ชื่อสนามบินในภาพ Hero', 'type' => 'text', 'placeholder' => 'สุวรรณภูมิ' ],
				'_okp_page_home_steps_title'       => [ 'label' => 'หัวข้อวิธีจอง 4 ขั้นตอน', 'type' => 'text', 'placeholder' => 'วิธีจองที่จอดรถ' ],
				'_okp_page_home_step1_title'       => [ 'label' => 'ขั้นตอน 01 หัวข้อ', 'type' => 'text', 'placeholder' => 'กำหนดเวลา' ],
				'_okp_page_home_step1_desc'        => [ 'label' => 'ขั้นตอน 01 คำอธิบาย', 'type' => 'textarea', 'placeholder' => 'เลือกสนามบิน เวลาเข้าและออก พร้อมจำนวนรถ' ],
				'_okp_page_home_step2_title'       => [ 'label' => 'ขั้นตอน 02 หัวข้อ', 'type' => 'text', 'placeholder' => 'เลือกช่องจอด' ],
				'_okp_page_home_step2_desc'        => [ 'label' => 'ขั้นตอน 02 คำอธิบาย', 'type' => 'textarea', 'placeholder' => 'ดูผังหรือรายการช่องว่าง แล้วกรอกทะเบียนรถแต่ละคัน' ],
				'_okp_page_home_step3_title'       => [ 'label' => 'ขั้นตอน 03 หัวข้อ', 'type' => 'text', 'placeholder' => 'ระบุข้อมูลผู้จอง' ],
				'_okp_page_home_step3_desc'        => [ 'label' => 'ขั้นตอน 03 คำอธิบาย', 'type' => 'textarea', 'placeholder' => 'เลือกบริการเสริมและกรอกข้อมูลติดต่อ' ],
				'_okp_page_home_step4_title'       => [ 'label' => 'ขั้นตอน 04 หัวข้อ', 'type' => 'text', 'placeholder' => 'ตรวจสอบการจอง' ],
				'_okp_page_home_step4_desc'        => [ 'label' => 'ขั้นตอน 04 คำอธิบาย', 'type' => 'textarea', 'placeholder' => 'ตรวจช่องจอด ทะเบียน และยอดชำระก่อนยืนยัน' ],
				'_okp_page_home_shuttle_eyebrow'   => [ 'label' => 'Eyebrow ส่วนรถรับส่ง', 'type' => 'text', 'placeholder' => 'AIRPORT TRANSFER' ],
				'_okp_page_home_shuttle_title'     => [ 'label' => 'หัวข้อส่วนรถรับส่ง', 'type' => 'text', 'placeholder' => 'ลงเครื่องแล้วไปต่อ' ],
				'_okp_page_home_shuttle_desc'      => [ 'label' => 'คำอธิบายส่วนรถรับส่ง', 'type' => 'textarea', 'placeholder' => 'นัดรถพร้อมคนขับให้มารับที่สนามบิน แล้วเดินทางต่อไปยังจุดหมายของคุณ' ],
				'_okp_page_home_shuttle_cta_text'  => [ 'label' => 'ข้อความปุ่มรถรับส่ง', 'type' => 'text', 'placeholder' => 'ค้นหารถพร้อมคนขับ' ],
				'_okp_page_home_shuttle_cta_url'   => [ 'label' => 'ลิงก์ปุ่มรถรับส่ง', 'type' => 'url', 'placeholder' => '/carrent' ],
			],
		],
		'carpark' => [
			'title'      => '02–05 · จองที่จอดรถ (Carpark 4 Steps)',
			'slug_match' => [ 'carpark', 'parking', 'booking-parking', 'carpark-spaces', 'carpark-customer', 'carpark-review' ],
			'fields'     => [
				'_okp_page_carpark_title'          => [ 'label' => 'หัวข้อหน้าจองที่จอด', 'type' => 'text', 'placeholder' => 'จองที่จอดรถสนามบิน' ],
				'_okp_page_carpark_subtitle'       => [ 'label' => 'คำอธิบายใต้หัวข้อ', 'type' => 'textarea', 'placeholder' => 'เลือกวันเวลา ประเภทรถ ช่องจอด และกรอกข้อมูลผู้จอง' ],
				'_okp_page_carpark_notice_24h'     => [ 'label' => 'ข้อความแจ้งเตือนจองล่วงหน้า < 24 ชม.', 'type' => 'textarea', 'placeholder' => 'สำหรับการจองล่วงหน้าน้อยกว่า 24 ชม. กรุณาติดต่อผ่าน Line OA' ],
				'_okp_page_carpark_notice_full'    => [ 'label' => 'ข้อความเมื่อลานเต็ม', 'type' => 'text', 'placeholder' => 'ช่องจอดเต็มทั้งหมดในช่วงเวลาที่เลือก' ],
				'_okp_page_carpark_step2_title'    => [ 'label' => 'หัวข้อขั้นตอนที่ 2 (เลือกช่องจอด)', 'type' => 'text', 'placeholder' => 'เลือกช่องจอดรถ' ],
				'_okp_page_carpark_step3_title'    => [ 'label' => 'หัวข้อขั้นตอนที่ 3 (ข้อมูลผู้จอง)', 'type' => 'text', 'placeholder' => 'บริการเสริมและข้อมูลผู้จอง' ],
				'_okp_page_carpark_step4_title'    => [ 'label' => 'หัวข้อขั้นตอนที่ 4 (ตรวจสอบรายการ)', 'type' => 'text', 'placeholder' => 'ตรวจสอบและยืนยันการจอง' ],
			],
		],
		'carrent' => [
			'title'      => '06–08 · เช่ารถพร้อมคนขับ (Car Rental)',
			'slug_match' => [ 'carrent', 'rentcar', 'booking-rentcar', 'carrent-results', 'carrent-booking' ],
			'fields'     => [
				'_okp_page_carrent_title'          => [ 'label' => 'หัวข้อหน้าเช่ารถ', 'type' => 'text', 'placeholder' => 'เช่ารถพร้อมคนขับ' ],
				'_okp_page_carrent_subtitle'       => [ 'label' => 'คำอธิบายใต้หัวข้อ', 'type' => 'textarea', 'placeholder' => 'เลือกต้นทาง ปลายทาง และแพ็กเกจรถเช่าที่ต้องการ' ],
				'_okp_page_carrent_search_btn'     => [ 'label' => 'ข้อความปุ่มค้นหาเส้นทาง', 'type' => 'text', 'placeholder' => 'ค้นหาแพ็กเกจ' ],
				'_okp_page_carrent_empty_text'     => [ 'label' => 'ข้อความเมื่อไม่พบแพ็กเกจ', 'type' => 'text', 'placeholder' => 'ไม่พบแพ็กเกจสำหรับเส้นทางที่เลือก' ],
			],
		],
		'checkout' => [
			'title'      => '09 · ชำระเงิน (Checkout)',
			'slug_match' => [ 'checkout', 'payment' ],
			'fields'     => [
				'_okp_page_checkout_title'         => [ 'label' => 'หัวข้อหน้าชำระเงิน', 'type' => 'text', 'placeholder' => 'ชำระเงิน' ],
				'_okp_page_checkout_instruction'   => [ 'label' => 'คำแนะนำการชำระเงิน', 'type' => 'textarea', 'placeholder' => 'กรุณาตรวจสอบยอดชำระและเลือกช่องทางชำระเงิน' ],
				'_okp_page_checkout_support_note'  => [ 'label' => 'ข้อความช่วยเหลือ', 'type' => 'text', 'placeholder' => 'หากพบปัญหาการชำระเงิน กรุณาติดต่อ Line OA' ],
			],
		],
		'thank_you' => [
			'title'      => '10 · ขอบคุณ (Thank You)',
			'slug_match' => [ 'thank-you', 'thank', 'page-thank' ],
			'fields'     => [
				'_okp_page_thank_title'            => [ 'label' => 'หัวข้อหน้าขอบคุณ', 'type' => 'text', 'placeholder' => 'จองและชำระเงินสำเร็จ' ],
				'_okp_page_thank_subtitle'         => [ 'label' => 'คำอธิบายใต้หัวข้อ', 'type' => 'textarea', 'placeholder' => 'ระบบได้ส่งรายละเอียดการจองและ QR Code ไปยังอีเมลของท่านแล้ว' ],
				'_okp_page_thank_next_note'        => [ 'label' => 'คำแนะนำขั้นตอนถัดไป', 'type' => 'textarea', 'placeholder' => 'กรุณาแสดง QR Code ต่อเจ้าหน้าที่เมื่อถึงจุดจอด' ],
			],
		],
		'auth' => [
			'title'      => '11–13 · สมาชิก (เข้าสู่ระบบ / สมัครสมาชิก / ลืมรหัสผ่าน)',
			'slug_match' => [ 'login', 'register', 'forgot-password' ],
			'fields'     => [
				'_okp_page_auth_login_title'       => [ 'label' => 'หัวข้อหน้าเข้าสู่ระบบ', 'type' => 'text', 'placeholder' => 'เข้าสู่ระบบ' ],
				'_okp_page_auth_register_title'    => [ 'label' => 'หัวข้อหน้าสมัครสมาชิก', 'type' => 'text', 'placeholder' => 'สมัครสมาชิก' ],
				'_okp_page_auth_forgot_title'      => [ 'label' => 'หัวข้อหน้าลืมรหัสผ่าน', 'type' => 'text', 'placeholder' => 'ลืมรหัสผ่าน' ],
				'_okp_page_auth_side_note'         => [ 'label' => 'ข้อความแนะนำด้านข้าง', 'type' => 'textarea', 'placeholder' => 'จัดการประวัติการจองและทะเบียนรถของคุณได้สะดวกยิ่งขึ้น' ],
			],
		],
		'profile' => [
			'title'      => '14 · บัญชีของฉัน (Profile)',
			'slug_match' => [ 'profile', 'account', 'my-account' ],
			'fields'     => [
				'_okp_page_profile_title'          => [ 'label' => 'หัวข้อหน้าบัญชีของฉัน', 'type' => 'text', 'placeholder' => 'บัญชีของฉัน' ],
				'_okp_page_profile_empty_bookings' => [ 'label' => 'ข้อความเมื่อยังไม่มีประวัติจอง', 'type' => 'text', 'placeholder' => 'ยังไม่มีรายการจอง' ],
				'_okp_page_profile_empty_plates'   => [ 'label' => 'ข้อความเมื่อยังไม่มีทะเบียนที่บันทึก', 'type' => 'text', 'placeholder' => 'ยังไม่มีทะเบียนรถที่บันทึกไว้' ],
			],
		],
	];
}

/**
 * Determine which accordion section matches the current WordPress Page.
 */
function okp_detect_active_page_meta_section( \WP_Post $post ): string {
	$slug       = strtolower( (string) $post->post_name );
	$front_id   = (int) get_option( 'page_on_front' );
	$is_front   = ( $front_id > 0 && $front_id === (int) $post->ID );
	$template   = strtolower( (string) get_page_template_slug( $post->ID ) );

	if ( $is_front ) {
		return 'home';
	}

	foreach ( okp_get_page_meta_sections() as $section_key => $section ) {
		foreach ( $section['slug_match'] as $candidate ) {
			if ( $slug === $candidate || false !== strpos( $template, $candidate ) ) {
				return $section_key;
			}
		}
	}

	return '';
}

add_action( 'add_meta_boxes_page', static function (): void {
	add_meta_box(
		'okpark_page_meta_accordion',
		'OK Parking — ข้อมูลประจำหน้า (Page Meta)',
		'okp_render_page_meta_accordion_box',
		'page',
		'normal',
		'high'
	);
} );

function okp_vis_field_val( \WP_Post $post, array $fields, string $key ): string {
	$stored = get_post_meta( $post->ID, $key, true );
	if ( is_scalar( $stored ) && '' !== (string) $stored ) {
		return (string) $stored;
	}
	return (string) ( $fields[ $key ]['placeholder'] ?? '' );
}

function okp_vis_field_raw( \WP_Post $post, string $key ): string {
	$stored = get_post_meta( $post->ID, $key, true );
	return is_scalar( $stored ) ? (string) $stored : '';
}

function okp_vis_editable( \WP_Post $post, array $fields, string $key, string $tag = 'span', string $extra_class = '' ): string {
	$label       = (string) ( $fields[ $key ]['label'] ?? $key );
	$placeholder = (string) ( $fields[ $key ]['placeholder'] ?? '' );
	$value       = okp_vis_field_val( $post, $fields, $key );
	$target_id   = 'okp_hidden_' . sanitize_key( $key );
	$tag_safe    = in_array( $tag, [ 'span', 'p', 'h1', 'h2', 'h3', 'div', 'strong', 'small' ], true ) ? $tag : 'span';

	return sprintf(
		'<%1$s class="okp-vis-edit %2$s" contenteditable="true" role="textbox" aria-label="%3$s" data-target="%4$s" data-placeholder="%5$s">%6$s</%1$s>',
		$tag_safe,
		esc_attr( $extra_class ),
		esc_attr( $label ),
		esc_attr( $target_id ),
		esc_attr( $placeholder ),
		esc_html( $value )
	);
}

function okp_render_section_visual_editor( \WP_Post $post, string $section_key, array $section ): void {
	$fields       = $section['fields'];
	$upload_dir   = wp_upload_dir();
	$asset_base   = trailingslashit( (string) ( $upload_dir['baseurl'] ?? '' ) ) . 'okp-assets/';
	$hero_img     = $asset_base . 'home-hero-parking.png';
	$transfer_img = $asset_base . 'home-transfer.png';
	$site_id      = 'okp-vis-site-' . sanitize_key( $section_key );
	$status_id    = 'okp-vis-active-pill-' . sanitize_key( $section_key );

	$url_fields = [];
	$text_keys  = [];
	foreach ( $fields as $meta_key => $field ) {
		if ( 'url' === ( $field['type'] ?? 'text' ) ) {
			$url_fields[ $meta_key ] = $field;
		} else {
			$text_keys[] = $meta_key;
		}
	}
	?>
	<div id="okp-visual-<?php echo esc_attr( $section_key ); ?>" class="okp-vis-canvas" data-status-id="<?php echo esc_attr( $status_id ); ?>">
		<?php foreach ( $text_keys as $h_key ) : ?>
			<input
				type="hidden"
				id="okp_hidden_<?php echo esc_attr( sanitize_key( $h_key ) ); ?>"
				name="<?php echo esc_attr( $h_key ); ?>"
				value="<?php echo esc_attr( okp_vis_field_raw( $post, $h_key ) ); ?>"
			/>
		<?php endforeach; ?>

		<div class="okp-vis-bar">
			<div class="okp-vis-bar__left">
				<span class="okp-vis-bar__title">Visual Editor</span>
				<span id="<?php echo esc_attr( $status_id ); ?>" class="okp-vis-bar__status">คลิกที่ข้อความเพื่อแก้ไข</span>
			</div>
			<?php if ( ! empty( $url_fields ) ) : ?>
				<div class="okp-vis-url-group">
					<?php foreach ( $url_fields as $u_key => $u_field ) : ?>
						<?php $u_id = 'okp_field_' . sanitize_key( $u_key ); ?>
						<div class="okp-vis-url-inline">
							<label for="<?php echo esc_attr( $u_id ); ?>"><?php echo esc_html( (string) $u_field['label'] ); ?></label>
							<input
								id="<?php echo esc_attr( $u_id ); ?>"
								class="okp-vis-url-chip"
								name="<?php echo esc_attr( $u_key ); ?>"
								type="text"
								value="<?php echo esc_attr( okp_vis_field_raw( $post, $u_key ) ); ?>"
								placeholder="<?php echo esc_attr( (string) ( $u_field['placeholder'] ?? '' ) ); ?>"
							/>
						</div>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>
		</div>

		<div id="<?php echo esc_attr( $site_id ); ?>" class="okp-vis-site" data-theme="light">
			<div class="okp-vis-site-header">
				<div class="okp-vis-site-header__left">
					<span class="okp-vis-logo"><span class="okp-vis-logo__ok">OK</span><span class="okp-vis-logo__text">PARKING</span></span>
					<span class="okp-vis-nav-link">จองที่จอดรถ</span>
					<span class="okp-vis-nav-link">เช่ารถพร้อมคนขับ</span>
				</div>
				<div class="okp-vis-site-header__right">
					<button type="button" class="okp-vis-theme-pill" data-site="<?php echo esc_attr( $site_id ); ?>">Dark</button>
					<span class="okp-vis-nav-link">เข้าสู่ระบบ</span>
					<span class="okp-vis-reg-pill">สมัครสมาชิก</span>
				</div>
			</div>

			<div class="okp-vis-site-body">
				<?php if ( 'home' === $section_key ) : ?>
					<div class="okp-vis-hero">
						<div class="okp-vis-hero__copy">
							<div class="okp-vis-pills">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_tab_parking', 'span', 'okp-vis-pill is-active okp-vis-edit--on-dark' ); ?>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_tab_carrent', 'span', 'okp-vis-pill' ); ?>
							</div>
							<div class="okp-vis-hero-title">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_hero_title', 'span', 'okp-vis-hero-line1' ); ?>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_hero_title_accent', 'span', 'okp-vis-hero-line2' ); ?>
							</div>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_hero_subtitle', 'p', 'okp-vis-hero-sub' ); ?>
							<div class="okp-vis-cta-row">
								<span class="okp-vis-cta-pill">
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_cta_primary_text', 'span', 'okp-vis-edit--on-dark' ); ?>
									<span aria-hidden="true">→</span>
								</span>
								<span class="okp-vis-sec-link">
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_cta_secondary', 'span' ); ?>
									<span aria-hidden="true">↓</span>
								</span>
							</div>
						</div>
						<div class="okp-vis-hero__media">
							<img src="<?php echo esc_url( $hero_img ); ?>" alt="ภาพ Hero อาคารจอดรถ" class="okp-vis-hero-photo" />
							<div class="okp-vis-figcaption">
								<span aria-hidden="true">✈</span>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_airport_code', 'span', 'okp-vis-edit--on-dark okp-vis-fig-code' ); ?>
								<span class="okp-vis-fig-sep" aria-hidden="true"></span>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_airport_name', 'span', 'okp-vis-edit--on-dark okp-vis-fig-name' ); ?>
							</div>
						</div>
					</div>
					<div class="okp-vis-divider"></div>
					<div class="okp-vis-steps-wrap">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_steps_title', 'h2', 'okp-vis-section-heading' ); ?>
						<div class="okp-vis-steps-grid">
							<?php for ( $i = 1; $i <= 4; $i++ ) : ?>
								<div class="okp-vis-step-card">
									<span>0<?php echo esc_html( (string) $i ); ?></span>
									<?php echo okp_vis_editable( $post, $fields, "_okp_page_home_step{$i}_title", 'strong' ); ?>
									<?php echo okp_vis_editable( $post, $fields, "_okp_page_home_step{$i}_desc", 'small' ); ?>
								</div>
							<?php endfor; ?>
						</div>
					</div>
					<div class="okp-vis-transfer">
						<div class="okp-vis-transfer__media">
							<img src="<?php echo esc_url( $transfer_img ); ?>" alt="ภาพรถรับส่งสนามบิน" class="okp-vis-transfer-photo" />
						</div>
						<div class="okp-vis-transfer__body">
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_shuttle_eyebrow', 'div', 'okp-vis-eyebrow' ); ?>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_shuttle_title', 'h2', 'okp-vis-section-heading' ); ?>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_shuttle_desc', 'p', 'okp-vis-transfer__desc' ); ?>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_home_shuttle_cta_text', 'span', 'okp-vis-edit--on-dark okp-vis-dark-pill' ); ?>
						</div>
					</div>

				<?php elseif ( 'carpark' === $section_key ) : ?>
					<div class="okp-vis-page-head">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_title', 'h2', 'okp-vis-section-heading' ); ?>
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_subtitle', 'p', 'okp-vis-muted-p' ); ?>
					</div>
					<div class="okp-vis-wizard-bar" aria-hidden="true">
						<span class="is-active">1. วันเวลาและรถ</span>
						<span>2. เลือกช่องจอด</span>
						<span>3. ข้อมูลผู้จอง</span>
						<span>4. ตรวจสอบรายการ</span>
					</div>
					<div class="okp-vis-two-col">
						<div class="okp-vis-stack">
							<div class="okp-vis-card">
								<div class="okp-vis-notice-warn">
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_notice_24h', 'span' ); ?>
								</div>
								<div class="okp-vis-subhead">
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_step2_title', 'h3', 'okp-vis-card-title' ); ?>
								</div>
								<div class="okp-vis-slots-demo" aria-hidden="true">
									<span class="okp-vis-slot is-avail">A1</span>
									<span class="okp-vis-slot is-sel">✓ A2</span>
									<span class="okp-vis-slot is-avail">A3</span>
									<span class="okp-vis-slot is-occ">× A4</span>
								</div>
								<div class="okp-vis-notice-muted">
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_notice_full', 'span' ); ?>
								</div>
							</div>
							<div class="okp-vis-mini-grid">
								<div class="okp-vis-card">
									<span class="okp-vis-mini-tag">Step 3</span>
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_step3_title', 'h3', 'okp-vis-card-title' ); ?>
								</div>
								<div class="okp-vis-card">
									<span class="okp-vis-mini-tag">Step 4</span>
									<?php echo okp_vis_editable( $post, $fields, '_okp_page_carpark_step4_title', 'h3', 'okp-vis-card-title' ); ?>
								</div>
							</div>
						</div>
						<div class="okp-vis-card">
							<div class="okp-vis-card-title">สรุปรายการจอง</div>
							<div class="okp-vis-summary-line"><span>สถานที่</span><strong>สุวรรณภูมิ</strong></div>
							<div class="okp-vis-summary-line"><span>จำนวนรถ</span><strong>1 คัน</strong></div>
							<span class="okp-vis-cta-pill" style="margin-top:12px;">ถัดไป →</span>
						</div>
					</div>

				<?php elseif ( 'carrent' === $section_key ) : ?>
					<div class="okp-vis-page-head">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_carrent_title', 'h2', 'okp-vis-section-heading' ); ?>
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_carrent_subtitle', 'p', 'okp-vis-muted-p' ); ?>
					</div>
					<div class="okp-vis-card">
						<div class="okp-vis-form-row" aria-hidden="true">
							<div class="okp-vis-mock-input">ต้นทาง · สนามบินสุวรรณภูมิ</div>
							<div class="okp-vis-mock-input">ปลายทาง · กรุงเทพฯ / พัทยา</div>
							<span class="okp-vis-cta-pill">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_carrent_search_btn', 'span', 'okp-vis-edit--on-dark' ); ?>
							</span>
						</div>
					</div>
					<div class="okp-vis-card okp-vis-empty-preview">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_carrent_empty_text', 'p', 'okp-vis-muted-p' ); ?>
					</div>

				<?php elseif ( 'checkout' === $section_key ) : ?>
					<div class="okp-vis-page-head">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_checkout_title', 'h2', 'okp-vis-section-heading' ); ?>
					</div>
					<div class="okp-vis-two-col">
						<div class="okp-vis-card">
							<div class="okp-vis-card-title">วิธีการชำระเงิน</div>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_checkout_instruction', 'p', 'okp-vis-muted-p' ); ?>
							<div class="okp-vis-notice-muted">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_checkout_support_note', 'span' ); ?>
							</div>
						</div>
						<div class="okp-vis-card">
							<div class="okp-vis-card-title">ยอดชำระทั้งหมด</div>
							<div class="okp-vis-summary-line"><span>ค่าบริการ</span><strong>฿1,200</strong></div>
							<span class="okp-vis-cta-pill" style="margin-top:12px;">ชำระเงิน</span>
						</div>
					</div>

				<?php elseif ( 'thank_you' === $section_key ) : ?>
					<div class="okp-vis-card okp-vis-center-card">
						<span class="okp-vis-success-badge" aria-hidden="true">✓</span>
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_thank_title', 'h2', 'okp-vis-section-heading' ); ?>
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_thank_subtitle', 'p', 'okp-vis-muted-p' ); ?>
						<div class="okp-vis-qr-box" aria-hidden="true">QR CODE</div>
						<div class="okp-vis-notice-muted">
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_thank_next_note', 'span' ); ?>
						</div>
					</div>

				<?php elseif ( 'auth' === $section_key ) : ?>
					<div class="okp-vis-two-col">
						<div class="okp-vis-stack">
							<div class="okp-vis-card">
								<span class="okp-vis-mini-tag">11 · Login</span>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_auth_login_title', 'h3', 'okp-vis-section-heading' ); ?>
							</div>
							<div class="okp-vis-card">
								<span class="okp-vis-mini-tag">12 · Register</span>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_auth_register_title', 'h3', 'okp-vis-section-heading' ); ?>
							</div>
							<div class="okp-vis-card">
								<span class="okp-vis-mini-tag">13 · Forgot Password</span>
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_auth_forgot_title', 'h3', 'okp-vis-section-heading' ); ?>
							</div>
						</div>
						<div class="okp-vis-card okp-vis-auth-side">
							<span class="okp-vis-logo"><span class="okp-vis-logo__ok">OK</span><span class="okp-vis-logo__text">PARKING</span></span>
							<?php echo okp_vis_editable( $post, $fields, '_okp_page_auth_side_note', 'p', 'okp-vis-muted-p' ); ?>
						</div>
					</div>

				<?php elseif ( 'profile' === $section_key ) : ?>
					<div class="okp-vis-page-head">
						<?php echo okp_vis_editable( $post, $fields, '_okp_page_profile_title', 'h2', 'okp-vis-section-heading' ); ?>
					</div>
					<div class="okp-vis-mini-grid">
						<div class="okp-vis-card">
							<div class="okp-vis-card-title">ประวัติการจอง</div>
							<div class="okp-vis-empty-preview">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_profile_empty_bookings', 'p', 'okp-vis-muted-p' ); ?>
							</div>
						</div>
						<div class="okp-vis-card">
							<div class="okp-vis-card-title">ทะเบียนรถที่บันทึกไว้</div>
							<div class="okp-vis-empty-preview">
								<?php echo okp_vis_editable( $post, $fields, '_okp_page_profile_empty_plates', 'p', 'okp-vis-muted-p' ); ?>
							</div>
						</div>
					</div>
				<?php endif; ?>
			</div>

			<div class="okp-vis-site-footer">
				<div class="okp-vis-site-footer__top">
					<div>
						<span class="okp-vis-logo"><span class="okp-vis-logo__ok">OK</span><span class="okp-vis-logo__text" style="color:#fff;">PARKING</span></span>
						<p class="okp-vis-footer-sub">ที่จอดรถและรถรับส่งสนามบิน</p>
					</div>
					<div><strong>บริการ</strong><span>จองที่จอดรถ</span><span>เช่ารถพร้อมคนขับ</span><span>วิธีจองที่จอดรถ</span></div>
					<div><strong>บัญชีสมาชิก</strong><span>บัญชีของฉัน</span><span>เข้าสู่ระบบ</span><span>สมัครสมาชิก</span></div>
					<div class="okp-vis-footer-up">↑</div>
				</div>
				<div class="okp-vis-site-footer__bottom">
					<span>© OK Parking</span>
					<span>Design System</span>
				</div>
			</div>
		</div>
	</div>
	<?php
}

function okp_render_home_visual_editor( \WP_Post $post, array $fields ): void {
	okp_render_section_visual_editor( $post, 'home', [ 'fields' => $fields ] );
}

function okp_render_page_meta_accordion_box( \WP_Post $post ): void {
	wp_nonce_field( 'okp_save_page_meta_nonce_action', 'okp_page_meta_nonce' );

	$sections       = okp_get_page_meta_sections();
	$active_section = okp_detect_active_page_meta_section( $post );
	?>
	<style>
		.okp-acc-wrap {
			display: flex;
			flex-direction: column;
			gap: 10px;
			margin-top: 8px;
			font-family: 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
		}
		.okp-acc-item {
			border: 1px solid #dedfe4;
			border-radius: 12px;
			background: #ffffff;
			overflow: hidden;
			transition: border-color 150ms ease;
		}
		.okp-acc-item[open] {
			border-color: #c81032;
			box-shadow: 0 1px 3px rgba(16, 16, 16, 0.06);
		}
		.okp-acc-summary {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			padding: 12px 16px;
			background: #f7f8fa;
			font-weight: 600;
			font-size: 13px;
			color: #19191d;
			cursor: pointer;
			user-select: none;
			list-style: none;
		}
		.okp-acc-summary::-webkit-details-marker {
			display: none;
		}
		.okp-acc-summary-left {
			display: flex;
			align-items: center;
			gap: 8px;
		}
		.okp-acc-chevron {
			display: inline-block;
			font-size: 12px;
			color: #55565f;
			transition: transform 150ms ease;
		}
		.okp-acc-item[open] .okp-acc-chevron {
			transform: rotate(180deg);
		}
		.okp-acc-item[open] > .okp-acc-summary {
			background: #ffffff;
			color: #19191d;
			border-bottom: 1px solid #dedfe4;
		}
		.okp-acc-badge {
			display: inline-flex;
			align-items: center;
			padding: 3px 10px;
			border-radius: 999px;
			background: #fce8ec;
			color: #be1230;
			font-size: 11px;
			font-weight: 600;
		}
		.okp-acc-grid {
			padding: 16px;
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 14px;
			background: #f7f8fa;
		}
		@media (max-width: 782px) {
			.okp-acc-grid {
				grid-template-columns: 1fr;
			}
		}
		.okp-acc-card {
			background: #ffffff;
			border: 1px solid #dedfe4;
			border-radius: 10px;
			padding: 12px 14px;
		}
		.okp-acc-card.is-full {
			grid-column: 1 / -1;
		}
		.okp-acc-card label {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			font-weight: 600;
			font-size: 12px;
			margin-bottom: 6px;
			color: #19191d;
		}
		.okp-acc-card code {
			font-weight: 400;
			font-size: 11px;
			color: #55565f;
			background: #f6f6f7;
			padding: 2px 6px;
			border-radius: 6px;
		}
		.okp-acc-card input,
		.okp-acc-card textarea {
			width: 100%;
			border: 1px solid #dedfe4;
			border-radius: 8px;
			padding: 8px 10px;
			font-size: 13px;
			color: #19191d;
			background: #ffffff;
		}
		.okp-acc-card input:focus,
		.okp-acc-card textarea:focus {
			border-color: #c81032;
			box-shadow: 0 0 0 2px rgba(200, 16, 50, 0.14);
			outline: none;
		}

		/* Locked Visual Page Editor (1:1 Frontend Look, zero WP form bleed) */
		.okp-vis-canvas {
			padding: 16px;
			background: #f7f8fa;
			display: flex;
			flex-direction: column;
			gap: 12px;
			font-family: 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
		}
		.okp-vis-bar {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			padding: 10px 14px;
			border-radius: 10px;
			background: #ffffff;
			border: 1px solid #dedfe4;
		}
		.okp-vis-bar__left {
			display: flex;
			align-items: center;
			gap: 10px;
			flex-wrap: wrap;
		}
		.okp-vis-bar__title {
			font-size: 12px;
			font-weight: 600;
			color: #19191d;
		}
		.okp-vis-bar__status {
			display: inline-flex;
			align-items: center;
			padding: 3px 10px;
			border-radius: 999px;
			background: #f6f6f7;
			color: #55565f;
			font-size: 11px;
			font-weight: 500;
			transition: background-color 150ms ease, color 150ms ease;
		}
		.okp-vis-bar__status.is-active {
			background: #fce8ec;
			color: #be1230;
			font-weight: 600;
		}
		.okp-vis-url-group {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 12px;
		}
		.okp-vis-url-inline {
			display: flex;
			align-items: center;
			gap: 6px;
			font-size: 12px;
			color: #55565f;
		}
		#okp-visual-home .okp-vis-url-chip {
			border: 1px solid #dedfe4;
			border-radius: 8px;
			padding: 4px 8px;
			font-family: 'Inter', monospace;
			font-size: 12px;
			width: 150px;
			min-height: 28px;
			box-shadow: none;
		}
		.okp-vis-site {
			--v-bg: #f7f8fa;
			--v-card: #ffffff;
			--v-fg: #19191d;
			--v-muted: #55565f;
			--v-border: #dedfe4;
			--v-red-text: #be1230;
			--v-accent: #fce8ec;
			background: var(--v-bg);
			color: var(--v-fg);
			border: 1px solid var(--v-border);
			border-radius: 16px;
			overflow: hidden;
			transition: background-color 180ms ease, color 180ms ease;
		}
		.okp-vis-site[data-theme='dark'] {
			--v-bg: #111114;
			--v-card: #1d1d22;
			--v-fg: #fafafa;
			--v-muted: #c8c6cd;
			--v-border: #403f46;
			--v-red-text: #ff8290;
			--v-accent: #48222d;
		}
		.okp-vis-site-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 14px 32px;
			background: var(--v-card);
			border-bottom: 1px solid var(--v-border);
		}
		.okp-vis-site-header__left,
		.okp-vis-site-header__right {
			display: flex;
			align-items: center;
			gap: 24px;
			font-size: 14px;
			font-weight: 500;
			color: var(--v-fg);
		}
		.okp-vis-logo {
			display: inline-flex;
			align-items: center;
			gap: 8px;
		}
		.okp-vis-logo__ok {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 32px;
			height: 34px;
			border-radius: 10px;
			background: #cf102d;
			color: #ffffff;
			font-family: 'Inter', sans-serif;
			font-weight: 700;
			font-size: 13px;
		}
		.okp-vis-logo__text {
			font-family: 'Inter', sans-serif;
			font-weight: 700;
			font-size: 14px;
			color: var(--v-fg);
		}
		.okp-vis-theme-pill {
			padding: 6px 14px;
			border-radius: 999px;
			border: none;
			background: var(--v-bg);
			color: var(--v-fg);
			font-family: 'Inter', sans-serif;
			font-size: 12px;
			font-weight: 500;
			cursor: pointer;
		}
		.okp-vis-reg-pill {
			padding: 9px 18px;
			border-radius: 999px;
			background: var(--v-fg);
			color: var(--v-bg);
			font-size: 14px;
			font-weight: 500;
		}
		.okp-vis-site-body {
			padding: 36px 32px;
			display: flex;
			flex-direction: column;
			gap: 36px;
		}
		.okp-vis-hero {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.28fr);
			gap: 32px;
			align-items: center;
		}
		@media (max-width: 900px) {
			.okp-vis-hero,
			.okp-vis-transfer {
				grid-template-columns: 1fr;
			}
		}
		.okp-vis-pills {
			display: inline-flex;
			gap: 4px;
			padding: 4px;
			border-radius: 999px;
			background: var(--v-card);
			border: 1px solid var(--v-border);
			margin-bottom: 18px;
		}
		.okp-vis-pill {
			padding: 7px 15px;
			border-radius: 999px;
			font-size: 13px;
			color: var(--v-fg);
		}
		.okp-vis-pill.is-active {
			background: var(--v-fg);
			color: var(--v-bg);
		}
		.okp-vis-edit {
			display: inline-block;
			min-width: 24px;
			min-height: 1em;
			border-radius: 6px;
			outline: 1.5px dashed transparent;
			outline-offset: 4px;
			cursor: text;
			transition: outline-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
		}
		.okp-vis-pill.okp-vis-edit,
		.okp-vis-dark-pill.okp-vis-edit {
			border-radius: 999px;
		}
		.okp-vis-edit:hover {
			outline-color: rgba(200, 16, 50, 0.5);
			background: rgba(200, 16, 50, 0.04);
		}
		.okp-vis-edit:focus,
		.okp-vis-edit.is-editing {
			outline: 2px solid #c81032;
			outline-offset: 4px;
			background: rgba(255, 255, 255, 0.92);
			color: #19191d;
			box-shadow: 0 0 0 5px rgba(200, 16, 50, 0.14);
		}
		.okp-vis-edit--on-dark:hover {
			outline-color: rgba(255, 255, 255, 0.7);
			background: rgba(255, 255, 255, 0.12);
		}
		.okp-vis-edit--on-dark:focus,
		.okp-vis-edit--on-dark.is-editing {
			outline: 2px solid #ffffff;
			outline-offset: 4px;
			background: rgba(255, 255, 255, 0.18);
			color: #ffffff;
			box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.24);
		}
		.okp-vis-pill.is-active.okp-vis-edit--on-dark:focus,
		.okp-vis-pill.is-active.okp-vis-edit--on-dark.is-editing,
		.okp-vis-dark-pill.okp-vis-edit--on-dark:focus,
		.okp-vis-dark-pill.okp-vis-edit--on-dark.is-editing {
			background: #101010;
			outline-color: #c81032;
			box-shadow: 0 0 0 5px rgba(200, 16, 50, 0.22);
		}
		.okp-vis-hero-title {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			font-size: 46px;
			font-weight: 500;
			line-height: 1.18;
			margin-bottom: 14px;
		}
		.okp-vis-hero-line1 {
			color: var(--v-fg);
		}
		.okp-vis-hero-line2 {
			color: var(--v-red-text);
		}
		.okp-vis-hero-sub {
			display: block;
			margin: 0 0 24px;
			max-width: 380px;
			font-size: 15px;
			line-height: 1.65;
			color: var(--v-muted);
		}
		.okp-vis-section-heading {
			display: inline-block;
			margin: 0;
			font-size: 28px;
			font-weight: 500;
			line-height: 1.35;
			color: var(--v-fg);
		}
		.okp-vis-cta-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 18px;
		}
		.okp-vis-cta-pill {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			height: 46px;
			background: #c81032;
			color: #ffffff;
			border-radius: 999px;
			padding: 0 22px;
			font-size: 14px;
			font-weight: 500;
		}
		.okp-vis-sec-link {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			font-size: 14px;
			color: var(--v-fg);
		}
		.okp-vis-hero__media {
			position: relative;
			height: 360px;
			border-radius: 24px;
			overflow: hidden;
		}
		.okp-vis-hero-photo {
			width: 100%;
			height: 100%;
			object-fit: cover;
			display: block;
		}
		.okp-vis-figcaption {
			position: absolute;
			left: 18px;
			bottom: 18px;
			display: inline-flex;
			align-items: center;
			gap: 10px;
			height: 44px;
			padding: 0 16px;
			border-radius: 12px;
			background: rgba(16, 16, 16, 0.9);
			color: #ffffff;
			font-size: 13px;
			font-weight: 500;
		}
		.okp-vis-fig-code {
			font-weight: 600;
		}
		.okp-vis-fig-sep {
			width: 1px;
			height: 18px;
			background: #777777;
		}
		.okp-vis-divider {
			height: 1px;
			background: var(--v-border);
		}
		.okp-vis-steps-grid {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 20px;
			margin-top: 22px;
		}
		@media (max-width: 782px) {
			.okp-vis-steps-grid {
				grid-template-columns: repeat(2, minmax(0, 1fr));
			}
		}
		.okp-vis-step-card {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.okp-vis-step-card span {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 28px;
			height: 28px;
			border-radius: 999px;
			background: var(--v-accent);
			color: var(--v-red-text);
			font-family: 'Inter', sans-serif;
			font-size: 12px;
			font-weight: 500;
		}
		.okp-vis-step-card strong {
			font-size: 15px;
			font-weight: 500;
			color: var(--v-fg);
		}
		.okp-vis-step-card small {
			font-size: 13px;
			line-height: 1.55;
			color: var(--v-muted);
		}
		.okp-vis-transfer {
			display: grid;
			grid-template-columns: 320px minmax(0, 1fr);
			border-radius: 20px;
			border: 1px solid var(--v-border);
			background: var(--v-card);
			overflow: hidden;
			align-items: center;
		}
		.okp-vis-transfer__media {
			height: 240px;
		}
		.okp-vis-transfer-photo {
			width: 100%;
			height: 100%;
			object-fit: cover;
			display: block;
		}
		.okp-vis-transfer__body {
			padding: 28px 34px;
		}
		.okp-vis-eyebrow {
			font-family: 'Inter', sans-serif;
			font-size: 11px;
			font-weight: 500;
			letter-spacing: 1.5px;
			color: var(--v-red-text);
			margin-bottom: 8px;
		}
		.okp-vis-transfer__desc {
			margin: 10px 0 20px;
			font-size: 14px;
			line-height: 1.6;
			color: var(--v-muted);
		}
		.okp-vis-dark-pill {
			display: inline-flex;
			align-items: center;
			height: 42px;
			padding: 0 20px;
			border-radius: 999px;
			background: var(--v-fg);
			color: var(--v-bg);
			font-size: 14px;
			font-weight: 500;
		}
		.okp-vis-site-footer {
			background: #17171b;
			color: #cccccc;
			padding: 32px 32px 20px;
			font-size: 13px;
		}
		.okp-vis-site-footer__top {
			display: grid;
			grid-template-columns: 1.6fr 1fr 1fr auto;
			gap: 24px;
			align-items: start;
		}
		.okp-vis-site-footer__top strong {
			display: block;
			color: #ffffff;
			font-weight: 500;
			margin-bottom: 8px;
		}
		.okp-vis-site-footer__top div span {
			display: block;
			margin-bottom: 6px;
		}
		.okp-vis-footer-sub {
			margin: 10px 0 0;
			color: #cccccc;
		}
		.okp-vis-footer-up {
			width: 38px;
			height: 38px;
			border: 1px solid #666666;
			display: flex;
			align-items: center;
			justify-content: center;
			color: #ffffff;
			font-size: 16px;
		}
		.okp-vis-site-footer__bottom {
			margin-top: 24px;
			padding-top: 14px;
			border-top: 1px solid #414141;
			display: flex;
			justify-content: space-between;
			font-family: 'Inter', sans-serif;
		}
		.okp-vis-page-head {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.okp-vis-muted-p {
			margin: 0;
			font-size: 14px;
			color: var(--v-muted);
			line-height: 1.6;
		}
		.okp-vis-wizard-bar {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 8px;
			padding: 8px;
			border-radius: 12px;
			background: var(--v-card);
			border: 1px solid var(--v-border);
			font-size: 12px;
			font-weight: 600;
			color: var(--v-muted);
		}
		.okp-vis-wizard-bar span {
			padding: 8px 12px;
			border-radius: 8px;
			text-align: center;
		}
		.okp-vis-wizard-bar span.is-active {
			background: #c81032;
			color: #ffffff;
		}
		.okp-vis-two-col {
			display: grid;
			grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
			gap: 20px;
			align-items: start;
		}
		@media (max-width: 840px) {
			.okp-vis-two-col,
			.okp-vis-mini-grid,
			.okp-vis-wizard-bar {
				grid-template-columns: 1fr;
			}
		}
		.okp-vis-stack {
			display: flex;
			flex-direction: column;
			gap: 14px;
		}
		.okp-vis-card {
			background: var(--v-card);
			border: 1px solid var(--v-border);
			border-radius: 16px;
			padding: 18px 20px;
		}
		.okp-vis-card-title {
			margin: 0 0 8px;
			font-size: 16px;
			font-weight: 600;
			color: var(--v-fg);
		}
		.okp-vis-mini-grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 14px;
		}
		.okp-vis-mini-tag {
			display: inline-block;
			margin-bottom: 6px;
			padding: 2px 8px;
			border-radius: 999px;
			background: var(--v-accent);
			color: var(--v-red-text);
			font-size: 11px;
			font-weight: 600;
		}
		.okp-vis-notice-warn {
			padding: 10px 12px;
			border-radius: 10px;
			background: #fffbeb;
			border: 1px solid #fcd34d;
			color: #92400e;
			font-size: 13px;
			margin-bottom: 14px;
		}
		.okp-vis-notice-muted {
			padding: 10px 12px;
			border-radius: 10px;
			background: var(--v-bg);
			border: 1px dashed var(--v-border);
			color: var(--v-muted);
			font-size: 13px;
			margin-top: 12px;
		}
		.okp-vis-slots-demo {
			display: flex;
			gap: 8px;
			margin-top: 10px;
		}
		.okp-vis-slot {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 48px;
			height: 64px;
			border-radius: 8px;
			font-size: 12px;
			font-weight: 700;
		}
		.okp-vis-slot.is-avail {
			background: #dcfce7;
			color: #14532d;
			border: 1px solid #86efac;
		}
		.okp-vis-slot.is-sel {
			background: #2563eb;
			color: #ffffff;
		}
		.okp-vis-slot.is-occ {
			background: #e2e8f0;
			color: #64748b;
		}
		.okp-vis-summary-line {
			display: flex;
			justify-content: space-between;
			padding: 6px 0;
			font-size: 13px;
			border-bottom: 1px solid var(--v-border);
		}
		.okp-vis-form-row {
			display: flex;
			flex-wrap: wrap;
			gap: 10px;
			align-items: center;
		}
		.okp-vis-mock-input {
			flex: 1 1 180px;
			padding: 10px 14px;
			border-radius: 10px;
			border: 1px solid var(--v-border);
			background: var(--v-bg);
			font-size: 13px;
			color: var(--v-muted);
		}
		.okp-vis-empty-preview {
			text-align: center;
			padding: 24px 16px;
			border-style: dashed;
		}
		.okp-vis-center-card {
			text-align: center;
			max-width: 560px;
			margin: 0 auto;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 10px;
		}
		.okp-vis-success-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 44px;
			height: 44px;
			border-radius: 999px;
			background: #dcfce7;
			color: #15803d;
			font-size: 20px;
			font-weight: 700;
		}
		.okp-vis-qr-box {
			width: 96px;
			height: 96px;
			border-radius: 12px;
			border: 2px dashed var(--v-border);
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 11px;
			font-weight: 700;
			color: var(--v-muted);
			margin: 6px 0;
		}
		.okp-vis-auth-side {
			display: flex;
			flex-direction: column;
			gap: 14px;
			min-height: 220px;
			justify-content: center;
		}
	</style>
	<div id="okp-page-meta-accordions" class="okp-acc-wrap">
		<?php foreach ( $sections as $section_key => $section ) : ?>
			<?php $is_open = ( $section_key === $active_section ); ?>
			<details
				id="okp-acc-<?php echo esc_attr( $section_key ); ?>"
				class="okp-acc-item"
				<?php echo $is_open ? 'open' : ''; ?>
			>
				<summary class="okp-acc-summary">
					<span class="okp-acc-summary-left">
						<span class="okp-acc-chevron" aria-hidden="true">▾</span>
						<span><?php echo esc_html( (string) $section['title'] ); ?></span>
					</span>
					<?php if ( $is_open ) : ?>
						<span class="okp-acc-badge">หน้าปัจจุบัน</span>
					<?php endif; ?>
				</summary>
				<?php okp_render_section_visual_editor( $post, (string) $section_key, $section ); ?>
			</details>
		<?php endforeach; ?>
	</div>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
	<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet" />
	<script>
		(() => {
			const wrap = document.getElementById('okp-page-meta-accordions');
			if (!wrap) return;

			wrap.querySelectorAll('.okp-vis-canvas').forEach((canvas) => {
				const statusId = canvas.getAttribute('data-status-id');
				const activePill = statusId ? document.getElementById(statusId) : null;

				canvas.querySelectorAll('.okp-vis-edit[data-target]').forEach((el) => {
					const targetId = el.getAttribute('data-target');
					const hidden = targetId ? document.getElementById(targetId) : null;
					if (!hidden) return;

					const sync = () => {
						hidden.value = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
					};

					el.addEventListener('focus', () => {
						el.classList.add('is-editing');
						if (activePill) {
							activePill.textContent = 'กำลังแก้ไข: ' + (el.getAttribute('aria-label') || '');
							activePill.classList.add('is-active');
						}
					});
					el.addEventListener('input', sync);
					el.addEventListener('blur', () => {
						el.classList.remove('is-editing');
						sync();
						if (!hidden.value) {
							el.textContent = el.getAttribute('data-placeholder') || '';
						}
						if (activePill) {
							activePill.textContent = 'คลิกที่ข้อความเพื่อแก้ไข';
							activePill.classList.remove('is-active');
						}
					});
					el.addEventListener('keydown', (e) => {
						if (e.key === 'Enter' && el.tagName !== 'P') {
							e.preventDefault();
							el.blur();
						}
					});
				});
			});

			wrap.querySelectorAll('.okp-vis-theme-pill[data-site]').forEach((btn) => {
				const siteId = btn.getAttribute('data-site');
				const site = siteId ? document.getElementById(siteId) : null;
				if (!site) return;
				btn.addEventListener('click', () => {
					const next = site.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
					site.setAttribute('data-theme', next);
					btn.textContent = next === 'dark' ? 'Light' : 'Dark';
				});
			});
		})();
	</script>
	<?php
}

add_action( 'save_post_page', static function ( int $post_id ): void {
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( wp_is_post_revision( $post_id ) ) {
		return;
	}
	if ( ! isset( $_POST['okp_page_meta_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['okp_page_meta_nonce'] ) ), 'okp_save_page_meta_nonce_action' ) ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}

	foreach ( okp_get_page_meta_sections() as $section ) {
		foreach ( $section['fields'] as $meta_key => $field ) {
			if ( ! array_key_exists( $meta_key, $_POST ) ) {
				continue;
			}
			$raw_val    = wp_unslash( $_POST[ $meta_key ] );
			$field_type = $field['type'] ?? 'text';

			if ( 'textarea' === $field_type ) {
				$clean = sanitize_textarea_field( (string) $raw_val );
			} elseif ( 'url' === $field_type ) {
				$clean = esc_url_raw( (string) $raw_val );
			} else {
				$clean = sanitize_text_field( (string) $raw_val );
			}

			if ( '' === $clean ) {
				delete_post_meta( $post_id, $meta_key );
			} else {
				update_post_meta( $post_id, $meta_key, $clean );
			}
		}
	}
} );

/**
 * Expose all _okp_page_* post meta on WPGraphQL Page type as a JSON-encoded map or typed fields.
 */
add_action( 'graphql_register_types', static function (): void {
	if ( ! function_exists( 'register_graphql_object_type' ) || ! function_exists( 'register_graphql_field' ) ) {
		return;
	}

	$graphql_fields = [];
	foreach ( okp_get_page_meta_sections() as $section ) {
		foreach ( $section['fields'] as $meta_key => $field ) {
			$camel = lcfirst( str_replace( ' ', '', ucwords( str_replace( '_', ' ', str_replace( '_okp_page_', '', $meta_key ) ) ) ) );
			$graphql_fields[ $camel ] = [
				'type'        => 'String',
				'description' => (string) $field['label'],
				'resolve'     => static function ( $source ) use ( $meta_key ): ?string {
					$post_id = is_object( $source ) ? (int) ( $source->databaseId ?? 0 ) : (int) ( $source['databaseId'] ?? 0 );
					if ( $post_id <= 0 ) {
						return null;
					}
					$val = get_post_meta( $post_id, $meta_key, true );
					return is_scalar( $val ) && '' !== $val ? (string) $val : null;
				},
			];
		}
	}

	register_graphql_object_type( 'OkpPageMeta', [
		'description' => 'OK Parking per-page custom meta fields',
		'fields'      => $graphql_fields,
	] );

	register_graphql_field( 'Page', 'okpPageMeta', [
		'type'    => 'OkpPageMeta',
		'resolve' => static function ( $source ): array {
			return [ 'databaseId' => $source->databaseId ];
		},
	] );
} );
