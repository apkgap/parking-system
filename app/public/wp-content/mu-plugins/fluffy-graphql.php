<?php
/**
 * Plugin Name: Fluffy GraphQL
 * Description: Exposes approved catalog post meta on its owning WPGraphQL types.
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function fluffy_graphql_catalog_schema(): array {
	return [
		'parking_space' => [
			'ParkingSpace', 'ParkingSpaces', [
				'parkingCode' => [ 'parking_id', 'String' ],
				'positionX'   => [ 'position_position_x', 'Float' ],
				'positionY'   => [ 'position_position_y', 'Float' ],
			],
		],
		'vehicle_type' => [
			'VehicleType', 'VehicleTypes', [
				'maxSeats'    => [ 'max_seats', 'Int' ],
				'pricingRate' => [ 'pricing_rate', 'Float' ],
			],
		],
		'car_location' => [ 'CarLocation', 'CarLocations', [] ],
		'package_rent' => [
			'RentalPackage', 'RentalPackages', [
				'price'       => [ 'price', 'Float' ],
				'origin'      => [ 'origin', 'String' ],
				'destination' => [ 'destination', 'String' ],
				'carType'     => [ 'car_type', 'String' ],
			],
		],
	];
}

add_filter( 'register_post_type_args', static function ( array $args, string $post_type ): array {
	$schema = fluffy_graphql_catalog_schema();
	if ( isset( $schema[ $post_type ] ) && ! empty( $args['public'] ) ) {
		$args['show_in_graphql']     = true;
		$args['graphql_single_name'] = $schema[ $post_type ][0];
		$args['graphql_plural_name'] = $schema[ $post_type ][1];
	}
	return $args;
}, 98, 2 );

add_action( 'graphql_register_types', static function (): void {
	foreach ( fluffy_graphql_catalog_schema() as $post_type => [ $single, $plural, $fields ] ) {
		$type = get_post_type_object( $post_type );
		if ( ! $type || empty( $type->show_in_graphql ) ) {
			continue;
		}

		foreach ( $fields as $field => [ $key, $scalar ] ) {
			register_graphql_field( $single, $field, [
				'type'    => $scalar,
				'resolve' => static function ( $source ) use ( $key, $scalar ) {
					$value = get_post_meta( $source->databaseId, $key, true );
					if ( ! is_scalar( $value ) || '' === $value ) {
						return null;
					}
					if ( 'String' === $scalar ) {
						return (string) $value;
					}
					if ( 'price' === $key && is_string( $value ) ) {
						$value = str_replace( ',', '', $value );
					}
					if ( ! is_numeric( $value ) ) {
						return null;
					}
					return 'Int' === $scalar ? (int) $value : (float) $value;
				},
			] );
		}
	}
} );

/**
 * Operational records are available by ID to administrators.
 */
add_action( 'graphql_register_types', static function (): void {
	$records = [
		'ParkingBookingRecord' => [ 'parking_booking', [
			'bookingStatus' => 'booking_status', 'paymentStatus' => 'payment_status',
			'startDate' => 'start_date', 'endDate' => 'end_date', 'orderId' => 'woocommerce_order_id',
		] ],
		'CarRentalRecord' => [ 'car_rentals', [
			'rentalStatus' => 'rental_status', 'paymentStatus' => 'payment_status',
			'departureDate' => 'depart_date', 'orderId' => 'woocommerce_order_id',
		] ],
		'RideAssignmentRecord' => [ 'ride_assignment', [
			'jobCode' => 'job_code', 'jobStatus' => 'status_job', 'bookingOrder' => 'booking-order',
		] ],
		'ParkingChecklistRecord' => [ 'parking_check_list', [
			'bookingOrder' => 'booking_order', 'trackingStatus' => 'tracking_status',
		] ],
		'BookingStatusRecord' => [ 'booking_status', [ 'color' => 'status_color' ] ],
		'TaxiDriverRecord' => [ 'taxi-driver', [
			'driverCode' => 'driver_code', 'workStatus' => 'work_status',
		] ],
		'RegisteredVehicleRecord' => [ 'tabien-rod', [ 'licensePlate' => 'tabienrod_number' ] ],
	];

	foreach ( $records as $type => [ $post_type, $meta ] ) {
		$fields = [
			'databaseId' => [ 'type' => 'Int' ],
			'title'      => [ 'type' => 'String' ],
		];
		foreach ( $meta as $field => $key ) {
			$fields[ $field ] = [ 'type' => 'String' ];
		}
		register_graphql_object_type( $type, [ 'fields' => $fields ] );
		register_graphql_field( 'RootQuery', lcfirst( $type ), [
			'type' => $type,
			'args' => [ 'databaseId' => [ 'type' => [ 'non_null' => 'Int' ] ] ],
			'resolve' => static function ( $source, array $args ) use ( $post_type, $meta ): ?array {
				if ( ! current_user_can( 'manage_options' ) ) {
					return null;
				}
				$post = get_post( $args['databaseId'] );
				if ( ! $post || $post_type !== $post->post_type || ! current_user_can( 'read_post', $post->ID ) ) {
					return null;
				}

				$result = [ 'databaseId' => $post->ID, 'title' => $post->post_title ];
				foreach ( $meta as $field => $key ) {
					$value = get_post_meta( $post->ID, $key, true );
					$result[ $field ] = is_scalar( $value ) && '' !== $value ? (string) $value : null;
				}
				return $result;
			},
		] );
	}

	register_graphql_object_type( 'ParkingWooOrder', [
		'fields' => [
			'databaseId' => [ 'type' => 'Int' ],
			'status'     => [ 'type' => 'String' ],
			'total'      => [ 'type' => 'String' ],
			'currency'   => [ 'type' => 'String' ],
		],
	] );
	register_graphql_field( 'RootQuery', 'parkingWooOrder', [
		'type' => 'ParkingWooOrder',
		'args' => [ 'databaseId' => [ 'type' => [ 'non_null' => 'Int' ] ] ],
		'resolve' => static function ( $source, array $args ): ?array {
			if ( ! current_user_can( 'manage_woocommerce' ) || ! function_exists( 'wc_get_order' ) ) {
				return null;
			}
			$order = wc_get_order( $args['databaseId'] );
			if ( ! $order instanceof WC_Order || ! current_user_can( 'read_shop_order', $order->get_id() ) ) {
				return null;
			}
			return [
				'databaseId' => $order->get_id(),
				'status'     => $order->get_status(),
				'total'      => $order->get_total(),
				'currency'   => $order->get_currency(),
			];
		},
	] );
} );

add_action( 'rest_api_init', static function (): void {
	register_rest_route( 'custom/v1', '/parking_availability', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$start    = sanitize_text_field( (string) $request->get_param( 'startDateTime' ) );
			$end      = sanitize_text_field( (string) $request->get_param( 'endDateTime' ) );
			$location = sanitize_text_field( (string) $request->get_param( 'locationChoose' ) );

			if ( '' === $start || '' === $end ) {
				return new WP_REST_Response( [
					'success' => false,
					'message' => 'กรุณาระบุวันที่และเวลาให้ครบถ้วน',
				], 400 );
			}

			if ( function_exists( 'okpark_check_parking_booking_blackout' ) ) {
				$blocked = okpark_check_parking_booking_blackout( $start, $end );
				if ( ! empty( $blocked['blocked'] ) ) {
					return new WP_REST_Response( [
						'success' => false,
						'message' => $blocked['message'] ?? 'ช่วงวันที่เลือกไม่สามารถจองได้',
					], 409 );
				}
			}

			if ( ! function_exists( 'get_occupied_parking_spaces' ) ) {
				return new WP_REST_Response( [ 'success' => true, 'data' => [] ], 200 );
			}

			$result = get_occupied_parking_spaces( $start, $end, $location );
			if ( isset( $result['error'] ) ) {
				return new WP_REST_Response( [
					'success' => false,
					'message' => (string) $result['error'],
				], 400 );
			}

			return new WP_REST_Response( [
				'success' => true,
				'data'    => array_values( is_array( $result ) ? $result : [] ),
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/parking_price', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$params            = $request->get_json_params() ?: $request->get_params();
			$start_date        = sanitize_text_field( (string) ( $params['startDate'] ?? '' ) );
			$end_date          = sanitize_text_field( (string) ( $params['endDate'] ?? '' ) );
			$start_time        = sanitize_text_field( (string) ( $params['startTime'] ?? '09:00' ) );
			$end_time          = sanitize_text_field( (string) ( $params['endTime'] ?? '18:00' ) );
			$vehicle_quantities = is_array( $params['vehicleQuantities'] ?? null ) ? $params['vehicleQuantities'] : [];

			if ( '' === $start_date || '' === $end_date || ! function_exists( 'calculate_parking_price' ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'ข้อมูลไม่ครบถ้วน' ], 400 );
			}

			$result = calculate_parking_price( [
				'startDate'         => $start_date,
				'endDate'           => $end_date,
				'startTime'         => $start_time,
				'endTime'           => $end_time,
				'vehicleQuantities' => $vehicle_quantities,
			] );

			if ( isset( $result['error'] ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => (string) $result['error'] ], 400 );
			}

			return new WP_REST_Response( [ 'success' => true, 'data' => $result ], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/validate_coupon', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$params      = $request->get_json_params() ?: $request->get_params();
			$coupon_code = sanitize_text_field( (string) ( $params['coupon_code'] ?? '' ) );
			$total_price = (float) ( $params['total_price'] ?? 0 );
			$scope       = sanitize_key( (string) ( $params['scope'] ?? 'parking' ) );

			if ( '' === $coupon_code ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'กรุณากรอกรหัสคูปอง' ], 400 );
			}
			if ( ! class_exists( 'WC_Coupon' ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'WooCommerce ไม่ได้เปิดใช้งาน' ], 400 );
			}

			try {
				$coupon = new WC_Coupon( $coupon_code );
				$product_coupon_type = get_post_meta( $coupon->get_id(), '_product_coupon', true );
				if ( '' !== $product_coupon_type && $product_coupon_type !== $scope ) {
					return new WP_REST_Response( [ 'success' => false, 'message' => 'คูปองนี้ไม่สามารถใช้ได้กับบริการนี้' ], 400 );
				}
				if ( ! $coupon->is_valid() ) {
					return new WP_REST_Response( [ 'success' => false, 'message' => 'รหัสคูปองไม่ถูกต้องหรือหมดอายุ' ], 400 );
				}
				if ( $coupon->get_minimum_amount() > 0 && $total_price < (float) $coupon->get_minimum_amount() ) {
					return new WP_REST_Response( [ 'success' => false, 'message' => 'ยอดขั้นต่ำสำหรับใช้คูปองนี้คือ ' . number_format( (float) $coupon->get_minimum_amount() ) . ' บาท' ], 400 );
				}

				$discount_amount = 0.0;
				if ( 'fixed_cart' === $coupon->get_discount_type() ) {
					$discount_amount = (float) $coupon->get_amount();
				} elseif ( 'percent' === $coupon->get_discount_type() ) {
					$discount_amount = ( $total_price * (float) $coupon->get_amount() ) / 100.0;
				}
				$discount_amount = min( $discount_amount, $total_price );

				return new WP_REST_Response( [
					'success' => true,
					'data'    => [
						'coupon_code'     => $coupon_code,
						'discount_type'   => $coupon->get_discount_type(),
						'discount_amount' => $discount_amount,
					],
				], 200 );
			} catch ( Exception $e ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => $e->getMessage() ], 400 );
			}
		},
	] );

	register_rest_route( 'custom/v1', '/parking_booking', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$data = $request->get_json_params() ?: [];
			$start_date = sanitize_text_field( (string) ( $data['startDate'] ?? '' ) );
			$end_date   = sanitize_text_field( (string) ( $data['endDate'] ?? '' ) );
			$start_time = sanitize_text_field( (string) ( $data['startTime'] ?? '09:00' ) );
			$end_time   = sanitize_text_field( (string) ( $data['endTime'] ?? '18:00' ) );
			$location   = sanitize_text_field( (string) ( $data['location'] ?? 'SuvarnabhumiAirport' ) );
			$profile    = is_array( $data['profile'] ?? null ) ? $data['profile'] : [];
			$slots      = is_array( $data['selectedParkingSpaces'] ?? null ) ? $data['selectedParkingSpaces'] : [];

			if ( '' === $start_date || '' === $end_date || empty( $slots ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'ข้อมูลการจองไม่ครบถ้วน' ], 400 );
			}

			if ( function_exists( 'okpark_check_parking_booking_blackout' ) ) {
				$blocked = okpark_check_parking_booking_blackout( "$start_date $start_time", "$end_date $end_time" );
				if ( ! empty( $blocked['blocked'] ) ) {
					return new WP_REST_Response( [ 'success' => false, 'message' => (string) ( $blocked['message'] ?? 'ช่วงวันที่เลือกไม่สามารถจองได้' ) ], 409 );
				}
			}

			$quantities = [];
			foreach ( $slots as $slot ) {
				$vt = sanitize_text_field( (string) ( $slot['assignedVehicleType'] ?? '' ) );
				if ( '' !== $vt ) {
					$quantities[ $vt ] = ( $quantities[ $vt ] ?? 0 ) + 1;
				}
			}

			$pricing = function_exists( 'calculate_parking_price' )
				? calculate_parking_price( [
					'startDate'         => $start_date,
					'endDate'           => $end_date,
					'startTime'         => $start_time,
					'endTime'           => $end_time,
					'vehicleQuantities' => $quantities,
				] )
				: [ 'price_per_car' => 0, 'total_price' => 0 ];

			if ( isset( $pricing['error'] ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => (string) $pricing['error'] ], 400 );
			}

			$discount    = max( 0.0, (float) ( $data['discount'] ?? 0 ) );
			$total_price = max( 0.0, (float) ( $pricing['total_price'] ?? 0 ) - $discount );
			$order_code  = (string) wp_rand( 100000, 999999 );
			$fullname    = sanitize_text_field( (string) ( $profile['fullname'] ?? '' ) );

			$post_id = wp_insert_post( [
				'post_type'   => 'parking_booking',
				'post_status' => 'publish',
				'post_title'  => "Booking $start_date - $end_date - $fullname #$order_code",
			] );

			if ( is_wp_error( $post_id ) || ! $post_id ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'ไม่สามารถสร้างรายการจองได้' ], 500 );
			}

			$qr = function_exists( 'generate_booking_qr_code_png' )
				? generate_booking_qr_code_png( $post_id, $order_code )
				: '';

			if ( function_exists( 'update_field' ) ) {
				update_field( 'order_code', $order_code, $post_id );
				if ( '' !== $qr ) {
					update_field( 'qr_code_url', esc_url_raw( $qr ), $post_id );
				}
				update_field( 'start_date', $start_date, $post_id );
				update_field( 'end_date', $end_date, $post_id );
				update_field( 'start_time', $start_time, $post_id );
				update_field( 'end_time', $end_time, $post_id );
				update_field( 'location_park', $location, $post_id );
				update_field( 'tracking_check_status', 'pending', $post_id );
				update_field( 'fullname_park', $fullname, $post_id );
				update_field( 'email_park', sanitize_email( (string) ( $profile['email'] ?? '' ) ), $post_id );
				update_field( 'phone_park', sanitize_text_field( (string) ( $profile['phone'] ?? '' ) ), $post_id );
				update_field( 'line_id_park', sanitize_text_field( (string) ( $profile['lineid'] ?? '' ) ), $post_id );
				update_field( 'price_percar', (float) ( $pricing['price_per_car'] ?? 0 ), $post_id );
				update_field( 'cp_price', $total_price, $post_id );
				if ( is_user_logged_in() ) {
					update_field( 'customer_user', get_current_user_id(), $post_id );
				}
				$vehicle_info = [];
				foreach ( $slots as $slot ) {
					$vehicle_info[] = [
						'vehicle_type_relation' => sanitize_text_field( (string) ( $slot['assignedVehicleType'] ?? '' ) ),
						'license_plate'         => sanitize_text_field( (string) ( $slot['licensePlate'] ?? '' ) ),
						'booked_parking_space'  => absint( $slot['parking_post_id'] ?? 0 ),
						'parking_slot'          => absint( $slot['id'] ?? 0 ),
						'parking_slot_id'       => sanitize_text_field( (string) ( $slot['parking_id'] ?? $slot['title'] ?? '' ) ),
					];
				}
				update_field( 'vehicle_info', $vehicle_info, $post_id );
			}

			return new WP_REST_Response( [
				'success' => true,
				'data'    => [
					'post_id'     => $post_id,
					'order_code'  => $order_code,
					'qr_code_url' => $qr,
					'total_price' => $total_price,
					'price_per_car' => (float) ( $pricing['price_per_car'] ?? 0 ),
				],
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/carrent_booking', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$data       = $request->get_json_params() ?: [];
			$package_id = absint( $data['packageId'] ?? 0 );
			$fullname   = sanitize_text_field( (string) ( $data['fullname'] ?? '' ) );
			$email      = sanitize_email( (string) ( $data['email'] ?? '' ) );
			$phone      = sanitize_text_field( (string) ( $data['phone'] ?? '' ) );
			$line_id    = sanitize_text_field( (string) ( $data['lineId'] ?? '' ) );
			$depart     = sanitize_text_field( (string) ( $data['departDate'] ?? '' ) );
			$ret_date   = sanitize_text_field( (string) ( $data['returnDate'] ?? '' ) );
			$pickup     = sanitize_text_field( (string) ( $data['pickupLocation'] ?? '' ) );
			$dropoff    = sanitize_text_field( (string) ( $data['dropoffLocation'] ?? '' ) );
			$total      = (float) ( $data['totalPrice'] ?? 0 );

			if ( '' === $fullname || '' === $phone || ! $package_id ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'กรุณากรอกข้อมูลผู้เช่าให้ครบถ้วน' ], 400 );
			}

			$order_code = 'CR' . wp_rand( 100000, 999999 );
			$post_id    = wp_insert_post( [
				'post_type'   => 'car_rentals',
				'post_status' => 'publish',
				'post_title'  => "Car Rental $order_code - $fullname",
			] );

			if ( is_wp_error( $post_id ) || ! $post_id ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'ไม่สามารถสร้างรายการเช่ารถได้' ], 500 );
			}

			if ( function_exists( 'update_field' ) ) {
				update_field( 'order_code', $order_code, $post_id );
				update_field( 'depart_date', $depart, $post_id );
				update_field( 'return_date', $ret_date, $post_id );
				update_field( 'pickup_location', $pickup, $post_id );
				update_field( 'dropoff_location', $dropoff, $post_id );
				update_field( 'package_id', $package_id, $post_id );
				update_field( 'fullname', $fullname, $post_id );
				update_field( 'email', $email, $post_id );
				update_field( 'phone', $phone, $post_id );
				update_field( 'line_id', $line_id, $post_id );
				update_field( 'total_price', $total, $post_id );
				update_field( 'rental_status', 'pending', $post_id );
				if ( is_user_logged_in() ) {
					update_field( 'customer_user', get_current_user_id(), $post_id );
				}
			}

			return new WP_REST_Response( [
				'success' => true,
				'data'    => [
					'post_id'     => $post_id,
					'order_code'  => $order_code,
					'total_price' => $total,
				],
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/login', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$params   = $request->get_json_params() ?: [];
			$username = sanitize_text_field( (string) ( $params['username'] ?? '' ) );
			$password = (string) ( $params['password'] ?? '' );
			$remember = ! empty( $params['remember'] );

			if ( '' === $username || '' === $password ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' ], 400 );
			}

			$user = wp_signon( [
				'user_login'    => $username,
				'user_password' => $password,
				'remember'      => $remember,
			], is_ssl() );

			if ( is_wp_error( $user ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' ], 401 );
			}

			wp_set_current_user( $user->ID );
			wp_set_auth_cookie( $user->ID, $remember );

			return new WP_REST_Response( [
				'success' => true,
				'data'    => [
					'id'          => $user->ID,
					'displayName' => $user->display_name,
					'email'       => $user->user_email,
				],
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/register', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$params     = $request->get_json_params() ?: [];
			$email      = sanitize_email( (string) ( $params['email'] ?? '' ) );
			$password   = (string) ( $params['password'] ?? '' );
			$first_name = sanitize_text_field( (string) ( $params['firstName'] ?? '' ) );
			$last_name  = sanitize_text_field( (string) ( $params['lastName'] ?? '' ) );
			$phone      = sanitize_text_field( (string) ( $params['phone'] ?? '' ) );

			if ( ! is_email( $email ) || strlen( $password ) < 6 ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'กรุณากรอกอีเมลที่ถูกต้องและรหัสผ่านอย่างน้อย 6 ตัวอักษร' ], 400 );
			}
			if ( email_exists( $email ) || username_exists( $email ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'อีเมลนี้ถูกใช้งานแล้ว' ], 409 );
			}

			$user_id = wp_create_user( $email, $password, $email );
			if ( is_wp_error( $user_id ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => $user_id->get_error_message() ], 400 );
			}

			$display = trim( "$first_name $last_name" ) ?: $email;
			wp_update_user( [
				'ID'           => $user_id,
				'first_name'   => $first_name,
				'last_name'    => $last_name,
				'display_name' => $display,
			] );
			if ( '' !== $phone ) {
				update_user_meta( $user_id, 'phone', $phone );
			}

			wp_set_current_user( $user_id );
			wp_set_auth_cookie( $user_id, true );

			return new WP_REST_Response( [
				'success' => true,
				'data'    => [ 'id' => $user_id, 'displayName' => $display, 'email' => $email ],
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/forgot-password', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function ( WP_REST_Request $request ) {
			$params = $request->get_json_params() ?: [];
			$login  = sanitize_text_field( (string) ( $params['userLogin'] ?? '' ) );
			if ( '' === $login ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => 'กรุณากรอกอีเมลหรือชื่อผู้ใช้' ], 400 );
			}
			$result = retrieve_password( $login );
			if ( is_wp_error( $result ) ) {
				return new WP_REST_Response( [ 'success' => false, 'message' => $result->get_error_message() ], 400 );
			}
			return new WP_REST_Response( [ 'success' => true, 'message' => 'ส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณแล้ว' ], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/logout', [
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => static function () {
			wp_logout();
			return new WP_REST_Response( [ 'success' => true ], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/me', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => static function () {
			if ( ! is_user_logged_in() ) {
				return new WP_REST_Response( [ 'success' => true, 'data' => [ 'loggedIn' => false ] ], 200 );
			}
			$user = wp_get_current_user();
			$bookings = get_posts( [
				'post_type'      => [ 'parking_booking', 'car_rentals' ],
				'post_status'    => 'publish',
				'posts_per_page' => 20,
				'meta_query'     => [ [ 'key' => 'customer_user', 'value' => $user->ID ] ],
			] );
			$booking_items = array_map( static function ( $p ) {
				return [
					'id'         => $p->ID,
					'type'       => $p->post_type,
					'title'      => $p->post_title,
					'orderCode'  => (string) get_post_meta( $p->ID, 'order_code', true ),
					'startDate'  => (string) ( get_post_meta( $p->ID, 'start_date', true ) ?: get_post_meta( $p->ID, 'depart_date', true ) ),
					'endDate'    => (string) ( get_post_meta( $p->ID, 'end_date', true ) ?: get_post_meta( $p->ID, 'return_date', true ) ),
					'totalPrice' => (string) ( get_post_meta( $p->ID, 'cp_price', true ) ?: get_post_meta( $p->ID, 'total_price', true ) ),
					'status'     => (string) ( get_post_meta( $p->ID, 'tracking_check_status', true ) ?: get_post_meta( $p->ID, 'rental_status', true ) ?: 'pending' ),
				];
			}, $bookings );

			$plates = get_posts( [
				'post_type'      => 'tabien-rod',
				'post_status'    => 'publish',
				'posts_per_page' => 20,
				'author'         => $user->ID,
			] );
			$plate_items = array_map( static function ( $p ) {
				return [
					'id'     => $p->ID,
					'number' => (string) ( get_post_meta( $p->ID, 'tabienrod_number', true ) ?: $p->post_title ),
				];
			}, $plates );

			return new WP_REST_Response( [
				'success' => true,
				'data'    => [
					'loggedIn'    => true,
					'id'          => $user->ID,
					'firstName'   => $user->first_name,
					'lastName'    => $user->last_name,
					'displayName' => $user->display_name,
					'email'       => $user->user_email,
					'phone'       => (string) get_user_meta( $user->ID, 'phone', true ),
					'bookings'    => $booking_items,
					'plates'      => $plate_items,
				],
			], 200 );
		},
	] );

	register_rest_route( 'custom/v1', '/auth/profile', [
		'methods'             => 'POST',
		'permission_callback' => static function (): bool {
			return is_user_logged_in();
		},
		'callback'            => static function ( WP_REST_Request $request ) {
			$user_id    = get_current_user_id();
			$params     = $request->get_json_params() ?: [];
			$first_name = sanitize_text_field( (string) ( $params['firstName'] ?? '' ) );
			$last_name  = sanitize_text_field( (string) ( $params['lastName'] ?? '' ) );
			$phone      = sanitize_text_field( (string) ( $params['phone'] ?? '' ) );

			wp_update_user( [
				'ID'           => $user_id,
				'first_name'   => $first_name,
				'last_name'    => $last_name,
				'display_name' => trim( "$first_name $last_name" ) ?: wp_get_current_user()->display_name,
			] );
			update_user_meta( $user_id, 'phone', $phone );

			return new WP_REST_Response( [ 'success' => true ], 200 );
		},
	] );
} );
