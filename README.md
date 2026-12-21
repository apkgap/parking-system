# Parking System (`fluffy-dev`)

ระบบจองที่จอดรถสนามบิน, จองบริการเช่ารถพร้อมคนขับ และระบบสมาชิก/แอดมิน บน WordPress Theme (`fluffy-dev`) พัฒนาด้วย React (`@wordpress/scripts`)

![WordPress](https://img.shields.io/badge/WordPress-7.1.5-21759B?logo=wordpress&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.0%2B-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-18.3%20(%40wordpress%2Fscripts)-61DAFB?logo=react&logoColor=0F172A)
![Three.js](https://img.shields.io/badge/Three.js-Pure%20WebGL%20Adapter-000000?logo=threedotjs&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.1-443E38?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-UI-38B2AC?logo=tailwindcss&logoColor=white)
![WPGraphQL](https://img.shields.io/badge/WPGraphQL-Headless%20API-E10098?logo=graphql&logoColor=white)

---

## แผนผังระบบและ Flow Chart (Site Map & Architecture)

### ภาพรวมโครงสร้างและเส้นทางหน้าเว็บ (Site Map)
![Site Map & System Architecture](docs/images/system-sitemap.jpg)

### Flow Chart: ระบบจองที่จอดรถสนามบิน (`/carpark/`)
![Flow Chart ระบบจองที่จอดรถสนามบิน](docs/images/flowchart-carpark-classic.png)

### Flow Chart: ระบบจองบริการเช่ารถพร้อมคนขับ (`/carrent/`)
![Flow Chart ระบบจองบริการเช่ารถพร้อมคนขับ](docs/images/flowchart-carrent-classic.png)

---

## คู่มือการใช้งานแบบ Step-by-Step

### 1. ระบบจองที่จอดรถสนามบิน (`/carpark/` — 4-Step Wizard)

#### Step 1: เลือกวันเวลา สถานที่ และประเภทรถ
- กำหนด **วันเริ่มต้น–วันสิ้นสุด** และ **เวลาเริ่มต้น–เวลาสิ้นสุด**
- เลือก **สถานที่จอดรถ** (เช่น สนามบินสุวรรณภูมิ)
- เลือก **ประเภทรถและจำนวนคัน** (สามารถกด `+ เพิ่มประเภทรถ` ได้หลายประเภท) ระบบจะคำนวณราคาให้อัตโนมัติในแถบ **สรุปรายการจอง** ด้านขวา

![Step 1: วันเวลาและรถ](docs/images/carpark-step1-schedule.png)

---

#### Step 2: เลือกช่องจอด (3D / ผัง / รายการ) และกรอกทะเบียนรถ

- สลับระหว่าง **`3D`** (ค่าเริ่มต้น), **`ผัง`** และ **`รายการ`** หรือเลือกแท็บแถว (`ทุกแถว` / `A–B` / `C–D` / `E–F`) เพื่อสั่งกล้อง fly-to
- ในมุมมอง **3D Interactive Parking Map** (Pure Three.js adapter, lazy-loaded เฉพาะตอนเปิดแท็บ 3D):
  - ลากเพื่อหมุน · เลื่อนล้อเพื่อซูม · กดช่องสีเขียวเพื่อเลือก · กดรถคันอื่นของตัวเองเพื่อสลับคัน
  - รถคันที่เลือก (`#c81032`) ถอยเข้าซอง 2 จังหวะพร้อมล้อหมุน/เลี้ยว, เอียงตัว/หน้าทิ่ม, ไฟหน้า/ไฟเบรก, เส้นนำทาง GLSL chevron, กรอบเรืองแสง SDF และหมุดลอย
  - รถคันอื่นของตัวเอง (`#d46a7d`) แสดงป้าย `#1/#2/#3` ลอยเหนือรถ (`depthTest: false`)
  - องค์ประกอบสถาปัตยกรรมครบชุด: หลังคากันแดดโปร่งแสง (`raycast = noop`), เสาไฟถนน + light pool โหมดมืด, รั้วรอบลาน + ซุ้มทางเข้า, ต้นไม้ และป้ายชื่อแถว
  - Sync โหมด Light / Dark อัตโนมัติผ่าน `MutationObserver` บน `data-theme`
  - มีปุ่มควบคุม `+`, `-`, `ดูมุมกว้าง` และ **`Export .glb`** (lazy-loaded `GLTFExporter`)
- เปิดรายการ **รถของคุณ** เพื่อกรอกทะเบียนแต่ละคัน หรือเลือกทะเบียนที่บันทึกไว้ เมื่อกรอกครบจึงกด **ถัดไป**

![Step 2: ผังช่องจอดและช่องกรอกทะเบียน](docs/images/carpark-step2-parking-map.png)

##### ตัวอย่างระบบ 3D Smart Parking (Shared Engine — Animation & Screenshots)

> ภาพตัวอย่างด้านล่างบันทึกจากตัว engine 3D ชุดเดียวกัน (Pure Three.js adapter ใน `fluffy-dev` ใช้โมเดลรถ EV, พิกัด, shader และสีเดียวกับ Headless)

![3D Smart Parking Animation Demo](docs/preview/3d-smart-parking-demo.gif)

| มุมมอง | ตัวอย่าง |
| --- | --- |
| **3D Light Mode (Overview)** — หลังคากันแดดโปร่งแสง, เสาไฟถนน และรั้วรอบลาน | ![3D Light Mode](docs/preview/02-3d-light-overview.png) |
| **3D Dark Mode** — โคมไฟ LED พร้อม light pool บนพื้นและกรอบ SDF เรืองแสง | ![3D Dark Mode](docs/preview/03-3d-dark-mode.png) |
| **Rear-In EV Close-Up** — โมเดลรถ EV (`ExtrudeGeometry`) ล้อ/แม็ก/ใต้ท้องครบ | ![3D Rear-In Close-Up](docs/preview/04-3d-rear-in-closeup.png) |
| **Multi-Car Badges (`F2 #1`, `F3 #2`, `F4 #3`)** — ป้ายเลขคันลอยเหนือรถ | ![3D Multi-Car Badges](docs/preview/06-3d-multi-car-badges.png) |

![OK Parking Booking Steps Flow](docs/preview/booking-steps-flow.gif)

---

#### Step 3: เลือกบริการเสริมและกรอกข้อมูลผู้จอง

- เลือกบริการรถรับ–ส่งสนามบินหรือ Valet Parking ตามต้องการ
- กรอกชื่อ เบอร์โทร อีเมล และ LINE ID หากต้องการระบุ ใช้รหัสคูปองได้จากกล่องสรุปรายการจอง

![Step 3: บริการเสริมและข้อมูลผู้จอง](docs/images/carpark-step3.png)

---

#### Step 4: ตรวจสอบและยืนยันการจอง

- ตรวจสอบสนามบิน วันเวลา ช่องจอด ทะเบียน ข้อมูลติดต่อ และยอดสุทธิ ก่อนกด **ยืนยันการจอง**

![Step 4: ตรวจสอบและยืนยันการจอง](docs/images/carpark-step4.png)

---

### 2. ระบบจองบริการเช่ารถพร้อมคนขับ (`/carrent/`)

1. เลือกต้นทางและปลายทาง แล้วกด **ค้นหาราคา** เพื่อดูแพ็กเกจและราคารถแต่ละประเภท
2. เลือกแพ็กเกจ กรอกข้อมูลติดต่อ จุดรับ–ส่ง และวันเวลาเดินทาง เลือก **เที่ยวเดียว** หรือ **ไป–กลับ** ตามต้องการ
3. ตรวจยอดสุทธิใน **สรุปการเช่ารถ** กรอกรหัสส่วนลดถ้ามี แล้วกด **ดำเนินการชำระเงิน**

ภาพตัวอย่างจากหน้าจองรถที่ปรับดีไซน์ในเครื่อง

![หน้าจองรถพร้อมคนขับและรายการแพ็กเกจ](docs/images/rentcar-booking-redesign.png)

---

### 3. แดชบอร์ดจัดการระบบจอง (`/dashboard/`)

- เข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบหรือบัญชีบริการที่มีสิทธิ์เข้าถึง
- สลับดูรายการจองที่จอดรถ จองเช่ารถ พนักงานขับรถ และงานรับ–ส่ง
- ค้นหารายการในแท็บที่เปิดอยู่ รีเฟรชข้อมูล และส่งออกรายการที่แสดงเป็น CSV

ภาพตัวอย่างดีไซน์แดชบอร์ดโดยใช้ข้อมูลจำลอง

![แดชบอร์ดจัดการจองรถและแท็บรายการ](docs/images/booking-dashboard-preview.png)

---

## Tech Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| **CMS / Backend** | WordPress `7.1.5` + PHP `8.0+` | Theme `fluffy-dev`, custom REST endpoints `/wp-json/custom/v1/*` |
| **GraphQL (Headless Bridge)** | WPGraphQL + MU Plugins | `mu-plugins/okpark-page-meta.php`, `mu-plugins/fluffy-graphql.php` |
| **Interactive UI** | React `18.3.1` (`@wordpress/element`) | Build ด้วย `@wordpress/scripts ^30.15.0` |
| **State Management** | Zustand `^5.1.0` | `useCarparkStore.js` (Single Source of Truth สำหรับทุกมุมมอง) |
| **3D Parking Map** | Three.js `^0.187.0` (Pure WebGL Adapter) | **ไม่ใช้ `@react-three/fiber` v9** เพื่อเลี่ยงความขัดแย้งกับ React 18 ของ WordPress, โหลดแบบ lazy chunk |
| **Icons & Dates** | `@remixicon/react`, `date-fns`, `react-day-picker` | UI icons และตัวเลือกวันที่ |
| **Deploy** | GitHub Actions FTP | `.github/workflows/deploy.yml` (deploy เมื่อ push เข้า `main`) |

---

## โครงสร้างโปรเจกต์

```text
parking-system/
├── app/public/wp-content/
│   ├── mu-plugins/
│   │   ├── fluffy-graphql.php            # Custom WPGraphQL schema fields
│   │   └── okpark-page-meta.php          # ACF / page meta exposed to Headless frontends
│   └── themes/fluffy-dev/
│       ├── inc/react-app.php             # Enqueue React bundles & localize config
│       ├── src/react/
│       │   ├── booking/
│       │   │   ├── CarparkBooking.js     # Step 1–4 wizard (vehicleRows repeater)
│       │   │   ├── ParkingStep2.js       # 3D / Map / List views & car plate panel
│       │   │   ├── useCarparkStore.js    # Zustand booking store
│       │   │   ├── parkingMapUtils.js    # Shared layout & validation helpers
│       │   │   └── parking3d/            # Pure Three.js 3D adapter (3 files)
│       │   │       ├── mountParking3D.js     # WebGL viewer, animation, raycast, Export .glb
│       │   │       ├── parkingCoordinates.js # 2D→3D coordinates & rear-in curve math
│       │   │       └── parkingGeometry.js    # EV sedan ExtrudeGeometry & procedural textures
│       │   ├── auth/                     # Login, Register, Forgot Password
│       │   ├── profile/                  # Customer profile & saved plates
│       │   ├── operations/               # Check-in / Driver jobs
│       │   ├── dashboard/                # Admin booking dashboard
│       │   └── styles/booking-surfaces.css
│       └── build/react/                  # Production bundles + lazy 3D chunks
│           ├── booking.js                # Main booking entry (~175 KiB, no Three.js)
│           ├── 380.js                    # Lazy chunk: three + OrbitControls
│           ├── 595.js                    # Lazy chunk: mountParking3D + geometry + coords
│           └── 96.js                     # Lazy chunk: GLTFExporter (loaded on Export .glb)
├── docs/images/                          # Flowcharts & screenshots
└── .github/workflows/deploy.yml          # CI/CD build & FTP deploy on push to main
```

### Headless Frontends ที่เชื่อมกับหลังบ้านนี้
- **Next.js (App Router)**: [`parking-system-nextjs-headless`](https://github.com/apkgap/parking-system-nextjs-headless)
- **Astro**: [`parking-system-astro`](https://github.com/apkgap/parking-system-astro)

---

## การพัฒนา (Development)

```bash
cd app/public/wp-content/themes/fluffy-dev
npm install
npm run start   # Watch mode
npm run build   # Production build (outputs booking.js + lazy 3D chunks)
```

> **หมายเหตุ:** ระบบ 3D ใช้ Pure Three.js adapter แทน `@react-three/fiber` v9 เพราะ WordPress `7.1.5` ใช้ **React `18.3.1`** (ขณะที่ R3F v9 ต้องใช้ React 19) ทำให้ theme ทำงานได้ standalone หลัง build โดยไม่พึ่ง repo Headless และไม่ชนเวอร์ชัน React ของ WordPress Core

---

## Git Workflow

- งานพัฒนาหลักอยู่ที่ branch **`dev`**
- Deploy ขึ้นเซิร์ฟเวอร์อัตโนมัติผ่าน GitHub Actions เมื่อ merge เข้า **`main`** เท่านั้น
