# Prompt ส่งต่อให้ AI พัฒนาระบบ OK Parking

คุณรับช่วงโปรเจกต์ OK Parking ที่ `C:\Users\akega\Local Sites\parking-system` เป้าหมายคือทยอยทำ Headless WordPress โดยใช้ Astro กับ React สำหรับ Frontend ใช้ WPGraphQL สำหรับข้อมูลที่เหมาะกับ GraphQL และนำระบบจองเดิมมาใช้ต่อ ให้ตรวจโค้ดจริงก่อนแก้ แล้วลงมือทำทีละส่วนจนตรวจสอบได้

## 1. เปิดไฟล์เหล่านี้ก่อนทำงาน

- อ่านคำสั่ง AGENTS.md ที่ได้รับใน workspace, `C:\Users\akega\.gemini\GEMINI.md`, กฎของโมดูลเป้าหมาย และ README ที่เกี่ยวข้อง
- `docs/OK-Parking-Architecture-Handoff.pptx` คือสไลด์ส่งต่อล่าสุด สไลด์ 7 เป็น flowchart แบบกล่องและลูกศร
- `docs/OK-Parking-Flowchart.png` ดูแผนภาพแยกได้
- `docs/post-meta-inventory.csv` คือบัญชี Post Meta จาก LocalWP มี 662 คู่ Post Type กับ Meta Key ใน 27 Post Type พร้อมจำนวนแถว ไม่มีค่าของแต่ละรายการ
- `app/public/wp-content/mu-plugins/fluffy-graphql.php` เป็นโค้ด GraphQL ของโปรเจกต์ที่ทำไปแล้ว
- `app/public/wp-content/themes/fluffy-dev/` เป็นธีมปัจจุบัน เริ่มจาก `src/react/booking/`, `src/react/shared/api.js`, `inc/react-app.php`, `customize/customize.php`, `customize/control/carrent.php` และ `dashboard/`
- ตรวจ `git status --short` ก่อนแก้ ตอนส่งต่องานอยู่ branch `dev` และมีงานค้างใน working tree อย่าทับไฟล์ที่แก้ไว้หรือ commit รวมโดยไม่ตรวจ อย่า push main หรือ deploy production เอง

## 2. สถานะงานจริง

### เว็บไซต์และหน้าจองปัจจุบัน

- LocalWP อยู่ที่ http://parking-system.local ส่วน WordPress docroot คือ `app/public`
- Frontend ปัจจุบันมาจากธีม WordPress `fluffy-dev` และมี React อยู่แล้ว โดยใช้ Zustand ในระบบจองที่จอด
- `ParkingStep2.js` แสดงแผนผังบนเดสก์ท็อปและรายการบนมือถือ `useCarparkStore.js` จัดการการเลือกช่องจอดแยกตามรถ ข้อมูลทะเบียน และการตรวจสถานะก่อนเข้าสู่ขั้นถัดไป
- `RentcarBooking.js` ใช้ข้อมูลจุดรับส่งและแพ็กเกจรถเช่า เมื่อส่งข้อมูลแล้วจะพาไปที่ Checkout URL ตามผลตอบกลับ
- `src/react/shared/api.js` อ่าน `window.fluffyReactConfig` การย้าย React ไป Astro ต้องแทนที่ส่วนที่ WordPress เคยส่งเข้าหน้าให้ เช่น URL, nonce, ภาษา, session และปลายทาง checkout อย่าสมมติว่า cookie และ nonce จะใช้ข้าม origin ได้เอง
- API เดิมที่พบมี `parking_space`, `vehicle_type`, `parking_booking_blackouts`, `tabien_rod` และ `car_rental_packages` ให้ตรวจ route, arguments และ permission จากโค้ดและ Network ก่อนเปลี่ยน caller

### WPGraphQL ที่ทำเสร็จแล้ว

- ติดตั้งและเปิดใช้ WPGraphQL 2.31.0 ใน LocalWP แล้ว Endpoint คือ http://parking-system.local/graphql
- มี MU Plugin `fluffy-graphql.php` อ่าน Post Meta ผ่าน `get_post_meta()` โดยไม่ต้องเรียก ACF ใน resolver ชุดนี้ โค้ดระบบเก่าบางส่วนยังเรียก `get_field()` จึงยังถอด ACF เดิมไม่ได้จนกว่าจะย้ายและตรวจความเข้ากันได้ครบ
- GraphQL ใช้ URL เดียว แยก field และ type ตามเจ้าของข้อมูลดังตาราง

| Post Type | GraphQL root field | สิทธิ์และข้อมูล |
|---|---|---|
| parking_space | parkingSpaces | สาธารณะ รหัสและพิกัด X/Y |
| vehicle_type | vehicleTypes | สาธารณะ ที่นั่งและอัตราค่าบริการ |
| car_location | carLocations | สาธารณะ ข้อมูลพื้นฐานสถานที่ |
| package_rent | rentalPackages | สาธารณะ ราคา ต้นทาง ปลายทาง ประเภทรถ |
| parking_booking | parkingBookingRecord | ผู้ดูแล ค้นทีละ databaseId เช่น วันที่ สถานะ และ order ID |
| car_rentals | carRentalRecord | ผู้ดูแล ค้นทีละ databaseId เช่น วันเดินทางและสถานะ |
| ride_assignment | rideAssignmentRecord | ผู้ดูแล ค้นทีละ databaseId เช่น รหัสงานและสถานะ |
| parking_check_list | parkingChecklistRecord | ผู้ดูแล ค้นทีละ databaseId เช่น สถานะเข้าออก |
| booking_status | bookingStatusRecord | ผู้ดูแล ค้นทีละ databaseId เช่น สีสถานะ |
| taxi-driver | taxiDriverRecord | ผู้ดูแล ค้นทีละ databaseId เช่น รหัสคนขับและสถานะงาน |
| tabien-rod | registeredVehicleRecord | ผู้ดูแล ค้นทีละ databaseId เช่น ทะเบียนรถ |
| WooCommerce order | parkingWooOrder | ต้องมีสิทธิ์ WooCommerce อ่านทีละ databaseId ผ่าน wc_get_order() |

- รอบก่อนทดสอบ public Query แล้ว รวมถึงราคาแพ็กเกจที่ถูกแปลงจากข้อความมี comma เป็นตัวเลข พิกัดช่องจอดอ่านได้ แต่ parkingCode ของตัวอย่างบางรายการเป็น null ให้ตรวจ record และรูปแบบ meta ก่อนแก้ fallback
- เคยทดสอบ Admin Query กับข้อมูลจริงครบ 7 Post Type และทดสอบ anonymous แล้วได้ null สำหรับ field ที่จำกัดสิทธิ์ การตรวจล่าสุดยืนยันว่า vehicleTypes ยังคืนข้อมูลจริง
- พบ `shop_order` แบบเดิม 414 รายการในฐานข้อมูล ณ รอบสำรวจ WooCommerce ยังไม่ active ใน LocalWP ตอนนั้น ยังไม่ได้ยืนยันการอ่านออเดอร์จริงผ่าน GraphQL ไม่มี Query รายการออเดอร์หลายรายการ
- GraphQL ปัจจุบันเป็นชั้นอ่านข้อมูลบางฟิลด์ ยังไม่มี Mutation ระบบจองหรือระบบสมาชิก ไม่มี owner-scoped Query สำหรับลูกค้า และยังไม่ได้ย้าย API เดิม
- ณ จุดส่งต่อยังไม่พบโฟลเดอร์ `frontend/` จึงถือว่า Astro, การตั้งค่า reverse proxy, webhook, deployment และ Codegen เป็นแผน

## 3. โครงสร้างเป้าหมาย

```text
parking-system/
├── frontend/
│   └── src/
│       ├── pages/              # Astro routes
│       ├── layouts/            # โครงหน้าและ SEO
│       ├── components/         # UI ที่ใช้ซ้ำ
│       ├── features/
│       │   ├── booking/        # React + Zustand
│       │   ├── rentcar/
│       │   └── account/
│       ├── lib/graphql/        # ตัวส่งคำขอและคอนฟิก
│       └── graphql/            # Queries, fragments และ generated types ถ้าเปิด Codegen
└── app/public/wp-content/
    ├── themes/fluffy-dev/       # ระบบปัจจุบัน
    └── mu-plugins/fluffy-graphql.php
```

ใช้ `@astrojs/react` สำหรับ React ใน Astro ใช้ `client:only="react"` เมื่อคอมโพเนนต์ต้องอาศัย browser APIs หรือเลือก `client:load` เมื่อคอมโพเนนต์รองรับการ render และ hydrate ได้ ตั้งชื่อ route จาก permalink และ flow เดิมที่ตรวจได้ เส้นทางต่อไปนี้เป็นข้อเสนอจนกว่าจะยืนยันกับระบบจริง

| หน้า / route เป้าหมาย | Rendering | ข้อมูลและช่วงเวลาที่โหลด |
|---|---|---|
| / และหน้าบริการ | SSG | WordPress Posts / Pages ตอน Build ส่วนฟอร์มค้นหาโหลดแบบ CSR |
| /blog และ /blog/[slug] | SSG | Posts, categories และรูปตอน Build |
| /parking/[slug] | SSG + CSR | รายละเอียดสถานที่ตอน Build ช่องว่างและราคาตอนค้นหา |
| หน้ารวมรถเช่า | SSG + CSR | หน้าและข้อมูลแคตตาล็อกตอน Build ราคาและผลค้นหาตามเงื่อนไขตอนใช้งาน |
| /booking/parking | CSR ในหน้า Astro | ช่องจอด ราคา blackout และการยืนยันผ่าน API ตอนใช้งาน |
| /booking/rentcar | CSR ในหน้า Astro | สถานที่ แพ็กเกจ ราคา และการส่งจองตอนใช้งาน |
| Login, Account, ประวัติจอง | CSR | อ่านข้อมูลหลังยืนยันตัวตนและตรวจเจ้าของรายการ |
| Dashboard ปฏิบัติการ | CSR | โหลดข้อมูลพนักงานตามสิทธิ์ |
| Checkout และ Payment Callback | WooCommerce และ WordPress | session, checkout, payment และออเดอร์ตาม flow เดิม |

## 4. ข้อตกลงด้านข้อมูลและเครื่องมือ

- WPGraphQL เป็นปลั๊กอินนำเสนอ GraphQL ฝั่ง WordPress และ Fluffy GraphQL เป็น MU Plugin ของโปรเจกต์ WooCommerce เป็นปลั๊กอินสำหรับขั้นตอนออเดอร์และชำระเงิน
- `graphql-request` เป็นตัวส่ง GraphQL request `TanStack Query` จัดการ server state เช่น cache, refetch, loading และ error ส่วน Zustand เก็บ state ของฟอร์ม เช่น ขั้นตอน รถและช่องจอดที่เลือก เครื่องมือทั้งสามทำงานร่วมกันได้
- GraphQL Code Generator เป็นทางเลือกตอน Frontend ใช้ TypeScript ช่วยสร้าง types จาก Schema และ Query ไม่มีบทบาทในการประมวลผลการจอง
- ระบบใหม่ให้อ่านและบันทึก custom meta ด้วย WordPress API ตามชนิดข้อมูลและ validation ของแต่ละฟิลด์ เลี่ยงเปลี่ยนชื่อ meta key เดิม กรณี ACF เก็บกลุ่มข้อมูลหรือ repeater ให้ตรวจ field mapping และ record เก่าก่อนย้าย
- ใช้ CSV เป็นบัญชีตรวจ coverage ให้ทำ mapping ระดับฟิลด์จากหน้าจริงก่อนเพิ่ม resolver สิทธิ์สาธารณะ สมาชิกตามเจ้าของรายการ และผู้ดูแลต้องแยกตาม use case อย่าเปิด raw meta ทั้งชุด โดยเฉพาะข้อมูลลูกค้า ทะเบียนรถ และข้อมูลชำระเงิน
- สำหรับออเดอร์ใช้ WooCommerce API เช่น `wc_get_order()` และ `wc_get_orders()` ตามการใช้งาน เพื่อรองรับวิธีจัดเก็บที่เปิดใช้จริง คง payment callback เดิม
- หน้า SSG ใช้ข้อมูลสาธารณะและ rebuild เมื่อเผยแพร่เนื้อหา ส่วนราคา ช่องว่าง และสถานะการจองโหลดตอนใช้งาน ฝั่ง WordPress ต้องตรวจราคาและช่องว่างซ้ำก่อนยืนยัน รวมถึงป้องกันการจองซ้ำหรือส่งคำขอซ้ำ

## 5. ลำดับลงมือทำต่อ

1. ตรวจ branch, working tree, GraphQL และ route เดิมก่อนเปลี่ยนอะไร อ่านไฟล์ข้างต้น พร้อมทำตาราง route → ข้อมูล → API → สิทธิ์ จากหน้าจริง
2. ตั้ง Astro ภายใน `frontend/` ตามรูปแบบ repo ทำหน้าเนื้อหาหนึ่งหน้าให้ build สำเร็จและแสดงข้อมูล WordPress จริง ทดสอบ npm build และเปิดหน้าในเบราว์เซอร์
3. แยก API adapter ออกจากการผูกกับ `window.fluffyReactConfig` วาง proxy หรือ routing ให้ทดสอบการใช้งานแบบ origin เดียวก่อน แล้วลอง React หน้าค้นหาที่จอดและหน้าจองเดิมทีละขั้น
4. ทดสอบ flow ตั้งแต่เลือกวันที่ ค้นหา เลือกช่องหลายคัน ตรวจสถานะเปลี่ยนระหว่างจอง และส่งไป checkout คง interaction เดิมบนเดสก์ท็อปและมือถือ
5. ตรวจ WooCommerce ใน LocalWP ก่อนเปิดใช้งาน ทดสอบออเดอร์เดิมกับหลังบ้านและ GraphQL ด้วยบัญชีที่มีสิทธิ์ ตรวจ log และ checkout ในสภาพแวดล้อมทดสอบ เพิ่มรายการออเดอร์หลายรายการเมื่อมี use case พร้อม pagination และ permission
6. ย้ายรถเช่า สมาชิก และ dashboard ทีละส่วน เพิ่ม GraphQL เฉพาะที่มี caller จริง สำหรับสมาชิกให้ทดสอบว่าบัญชีหนึ่งอ่านข้อมูลของอีกบัญชีไม่ได้
7. รายงานสิ่งที่แก้พร้อมไฟล์ URL คำสั่งตรวจ ผลหน้าเว็บจริง และข้อจำกัด ใช้ข้อมูลจริงจาก LocalWP หรือระบุชัดเจนเมื่อใช้ fixture อย่ารายงานสำเร็จจากแค่ build ผ่าน

เริ่มจากยืนยันสถานะปัจจุบัน แล้วลงมือทำข้อ 1–2 ให้ตรวจได้ก่อนขยายไป checkout หรือเปลี่ยนการจัดเก็บข้อมูล
