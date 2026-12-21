from pathlib import Path
from html import escape

root = Path(__file__).parent
pages = {}

def link(path, text, primary=False):
    return f'<a class="button{" primary" if primary else ""}" href="{path}.html">{text}</a>'

def field(label, kind="text", options=()):
    if options:
        control = '<select>' + ''.join(f'<option>{escape(item)}</option>' for item in options) + '</select>'
    else:
        control = f'<input type="{kind}">'
    return f'<label>{label}{control}</label>'

def fields(*items):
    return '<div class="fields grid">' + ''.join(items) + '</div>'

def card(title, body):
    return f'<section class="card"><h2>{title}</h2>{body}</section>'

def section_name(slug):
    if slug.startswith("parking") or slug == "carpark":
        return "Airport parking"
    if slug.startswith("rental") or slug == "carrent":
        return "Airport transfer"
    return {"checkout":"Payment", "profile":"My account", "thank-you":"Booking", "design-system":"OK Parking / UI"}.get(slug, "")

def page(slug, title, body, intro=""):
    description = f'<p class="subtle">{intro}</p>' if intro else ''
    pages[slug] = (title, f'<main class="wrap page"><header class="heading"><span class="kicker">{section_name(slug)}</span><h1>{title}</h1>{description}</header>{body}</main>')

def photo(file, alt):
    return f'<img class="photo" src="assets/{file}" alt="{alt}">'

parking = photo("parking.png", "รถสีขาวในอาคารจอดรถ")
van = photo("transfer.png", "รถตู้สีดำหน้าทางเข้าอาคารผู้โดยสาร")
traveler = photo("traveler.png", "ผู้เดินทางกับรถที่สนามบิน")
pages["index"] = ("หน้าแรก", f"""
<main>
<section class="intro wrap"><div class="intro-copy">
<div class="switch" role="group" aria-label="เลือกบริการ">
<button type="button" aria-pressed="true" data-service="parking">จองที่จอดรถ</button>
<button type="button" aria-pressed="false" data-service="transfer">รถพร้อมคนขับ</button>
</div>
<div aria-live="polite">
<h1>ที่จอดรถ<br><em>ใกล้สนามบิน</em></h1>
<p>เลือกช่องจอดใกล้สุวรรณภูมิ พร้อมกำหนดวันและเวลาจอดล่วงหน้า</p>
</div>
<div class="actions"><a class="button primary" data-book href="carpark.html">เริ่มจองที่จอด →</a>
<a class="more" href="#guide">ดูวิธีจอง ↓</a></div></div>
<figure class="reel">{parking}{van}<figcaption><span>✈</span> BKK <small>สุวรรณภูมิ</small></figcaption></figure></section>
<section id="guide" class="wrap guide">
<h2>จองที่จอดรถใน 4 ขั้นตอน</h2>
<ol><li><h3>กำหนดเวลา</h3><p>เลือกสนามบิน เวลาเข้าและออก พร้อมจำนวนรถ</p></li>
<li><h3>เลือกช่องจอด</h3><p>ดูผังหรือรายการช่องว่าง แล้วกรอกทะเบียนรถแต่ละคัน</p></li>
<li><h3>ระบุข้อมูลผู้จอง</h3><p>เลือกบริการเสริมและกรอกข้อมูลติดต่อ</p></li><li><h3>ตรวจสอบการจอง</h3><p>ตรวจช่องจอด ทะเบียน และยอดชำระก่อนยืนยัน</p></li></ol>
</section>
<section class="feature wrap">{traveler}<div><span class="kicker">Airport transfer</span><h2>ลงเครื่องแล้วไปต่อ</h2><p>นัดรถพร้อมคนขับให้มารับที่สนามบิน แล้วเดินทางต่อไปยังจุดหมายของคุณ</p>
{link("carrent","ค้นหารถพร้อมคนขับ")}</div></section></main>""")

summary = card("สรุปรายการจอง", parking + '<p class="subtle">ยอดจะแสดงเมื่อเลือกรายการครบ</p><hr class="divider"><div class="total"><strong>ยอดสุทธิ</strong><strong>—</strong></div>')
steps = [("carpark","วันเวลาและรถ"),("parking-space","ช่องจอดและทะเบียน"),("parking-details","บริการและผู้จอง"),("parking-review","ตรวจสอบ")]
def parking_page(number, description, content, next_slug, next_text):
    slug, heading = steps[number]
    tabs = ''.join(f'<a href="{route}.html" {"class=active aria-current=step" if i == number else ""}><span>0{i+1}</span>{title}</a>' for i,(route,title) in enumerate(steps))
    previous = link(steps[number - 1][0], "ย้อนกลับ") if number else ''
    main = card(heading, content + f'<div class="actions">{previous}{link(next_slug,next_text,True)}</div>')
    page(slug,"จองที่จอดรถ",f'<nav class="steps" aria-label="ขั้นตอนการจอง">{tabs}</nav><div class="booking">{main}{summary}</div>',description)

parking_page(0,"ระบุเวลานำรถเข้าและออกเพื่อค้นหาช่องจอด",fields(
    field("วันและเวลาเข้า","datetime-local"),field("วันและเวลาออก","datetime-local"),
    field("สนามบิน",options=("เลือกสถานที่","สนามบินสุวรรณภูมิ")),
    field("ประเภทรถ",options=("เลือกประเภทรถ","รถยนต์","รถตู้")),field("จำนวนรถ","number")),"parking-space","เลือกช่องจอด →")
page("parking-space","เลือกช่องจอดรถ",
    '<p class="notice">วันเวลาและสถานะช่องจอดเป็นข้อมูลตัวอย่าง</p>'
    '<div id="fluffy-carpark-app" class="fluffy-carpark fluffy-saas-shell is-step2 parking-preview" data-parking-preview></div>')
parking_page(2,"เลือกบริการเสริมและระบุช่องทางติดต่อ",fields(
    field("บริการเสริม",options=("ไม่เพิ่มบริการ","รถรับ–ส่งสนามบิน","Valet Parking")),field("ชื่อผู้จอง"),field("เบอร์โทร","tel"),field("อีเมล","email"),field("LINE ID")),"parking-review","ตรวจสอบรายการ →")
parking_page(3,"ตรวจข้อมูลก่อนยืนยันรายการ",
    '<dl><dt>สนามบินและวันเวลา</dt><dd>—</dd><dt>ช่องจอดและทะเบียน</dt><dd>—</dd><dt>ข้อมูลติดต่อและบริการเสริม</dt><dd>—</dd></dl>',"checkout","ดูตัวอย่างหน้าชำระเงิน →")

travel_summary = card("สรุปการเดินทาง",van+'<dl class="receipt"><dt>จุดรับ</dt><dd>—</dd><dt>จุดส่ง</dt><dd>—</dd><dt>วันเดินทาง</dt><dd>—</dd></dl><hr class="divider"><div class="total"><strong>ยอดสุทธิ</strong><strong>—</strong></div>')
search = fields(field("ต้นทาง"),field("ปลายทาง")) + link("rental-results","ค้นหาเส้นทาง →",True)
page("carrent","เช่ารถพร้อมคนขับ",f'<div class="booking">{card("ค้นหาเส้นทาง",search)}{card("บริการรับ–ส่ง",van)}</div>',"ค้นหารถตามจุดรับและจุดส่ง")
page("rental-results","เลือกประเภทรถ",f'<div class="grid">{card("รถยนต์", parking+"<p>ราคา —</p>" + link("rental-details","เลือกประเภทรถ",True))}{card("รถตู้",van+"<p>ราคา —</p>"+link("rental-details","เลือกประเภทรถ",True))}</div>',"เลือกประเภทรถสำหรับการเดินทางของคุณ")
page("rental-details","ข้อมูลการเดินทาง",f'<div class="booking">'+card("รายละเอียดผู้โดยสาร",fields(
    field("ประเภทเที่ยว",options=("เที่ยวเดียว","ไป–กลับ")),field("วันและเวลารับ","datetime-local"),field("จุดรับ"),field("จุดส่ง"),field("ชื่อ"),field("เบอร์โทร","tel"),field("อีเมล","email"))+link("checkout","ตรวจสอบการชำระเงิน →",True))+travel_summary+'</div>')
page("checkout","ชำระเงิน",'<div class="booking">'+card("ข้อมูลผู้ชำระเงิน",fields(field("ชื่อผู้จอง"),field("อีเมล","email"),field("รหัสส่วนลด"))+link("thank-you","ดูตัวอย่างหน้าขอบคุณ",True))+summary+'</div>',"ตรวจข้อมูลผู้จองและยอดสุทธิก่อนชำระเงิน")
pages["thank-you"] = ("ขอบคุณที่ใช้บริการ", f"""<main class="wrap confirmation"><div class="ticket"><span class="seal">✓</span><h1>ขอบคุณที่ใช้บริการ</h1><p class="subtle">ตัวอย่างหน้าสรุปหลังการจอง</p><div class="total">หมายเลขอ้างอิง <strong>—</strong></div>{link("index","กลับหน้าแรก",True)}</div></main>""")
def account_page(slug, title, image, description, controls, actions):
    pages[slug] = (title, f"""
    <main class="wrap account-layout">
      <div class="account-photo">{image}<span>✈ &nbsp; BKK</span></div>
      <div class="account-content">
        <span class="kicker">OK Parking / Account</span><h1>{title}</h1><p class="subtle">{description}</p>
        {controls}
        <div class="actions">{actions}</div>
      </div>
    </main>""")

account_page("login", "เข้าสู่ระบบ", traveler, "ดูรายการจองและจัดการข้อมูลส่วนตัว",
             fields(field("อีเมลหรือชื่อผู้ใช้"),field("รหัสผ่าน","password")),
             link("profile","ดูตัวอย่างบัญชี",True)+link("forgot-password","ลืมรหัสผ่าน")+link("register","สมัครสมาชิก"))
account_page("register", "สมัครสมาชิก", parking, "สร้างบัญชีสำหรับการเดินทางครั้งถัดไป",
             fields(field("ชื่อ"),field("นามสกุล"),field("อีเมล","email"),field("เบอร์โทร","tel"),
                    field("รหัสผ่าน","password"),field("ยืนยันรหัสผ่าน","password")),
             link("login","กลับไปหน้าเข้าสู่ระบบ",True))
account_page("forgot-password","ลืมรหัสผ่าน",van,"กรอกอีเมลที่ใช้สมัครสมาชิกเพื่อกู้คืนบัญชี",
             fields(field("อีเมล","email")),link("login","กลับไปหน้าเข้าสู่ระบบ",True))
page("profile","บัญชีของฉัน",'<div class="grid">'+card("ข้อมูลส่วนตัว",fields(field("ชื่อ"),field("นามสกุล"),field("อีเมล","email"),field("เบอร์โทร","tel")))+card("ทะเบียนรถ",parking+"<p>ยังไม่มีทะเบียนรถที่บันทึกไว้</p>"+link("carpark","จองที่จอดรถ"))+'</div>',"จัดการข้อมูลติดต่อและรถที่ใช้เดินทาง")
page("design-system","Design System", """
<nav class="steps" aria-label="หัวข้อ Design System">
<a href="#palette">สี</a><a href="#type">ตัวอักษร</a><a href="#layout">เลย์เอาต์</a>
<a href="#components">คอมโพเนนต์</a><a href="#states">สถานะ</a><a href="#flows">เส้นทางผู้ใช้</a>
</nav>
<section id="palette" class="card section"><h2>ชุดสี Light / Dark</h2>
<div class="token-grid">
""" + "".join(
    f'<div class="token"><strong>{label}</strong>'
    f'<span class="token-color" style="--sample:{light}"></span><code>Light {light}</code>'
    f'<span class="token-color" style="--sample:{dark}"></span><code>Dark {dark}</code></div>'
    for label, light, dark in (
        ("พื้นหน้า","#FFFFFF","#101010"),("พื้นการ์ด","#FFFFFF","#1C1A1D"),
        ("ข้อความ","#101010","#FAF7F8"),("ข้อความรอง","#625D61","#C5BDC2"),
        ("เส้นแบ่ง","#DDD8DB","#3B353B"),("ขอบช่องกรอก","#827980","#847982"),
        ("ปุ่มหลัก","#CF102D","#D41936"),("ลิงก์และโฟกัส","#CF102D","#FF8092"),
        ("พื้นสถานะเลือก","#FCE8EB","#402028"),
    )
) + """
</div></section>
<div class="grid section">
<section id="type" class="card"><h2>ตัวอักษร</h2>
<p class="type-display">จอดง่าย เดินทางสบาย</p><p>Hero 42–76 px · น้ำหนัก 500</p>
<p class="type-title">เลือกช่องจอดรถ</p><p>ชื่อหน้า 32–46 px · หัวข้อ 22–28 px</p>
<p>เนื้อหา 16 px / line-height 1.65 · ข้อความกำกับ 13 px</p>
<p class="subtle">ParkingThai → Leelawadee UI → system-ui</p></section>
<section id="layout" class="card"><h2>กริดและระยะห่าง</h2>
<ul><li>มือถือ &lt; 768 px · ขอบด้านละ 16 px · หนึ่งคอลัมน์</li>
<li>แท็บเล็ต 768–1023 px · ขอบด้านละ 24 px · สองคอลัมน์เมื่อพอดี</li>
<li>เดสก์ท็อป ≥ 1024 px · ขอบขั้นต่ำด้านละ 32 px · เนื้อหากว้างสูงสุด 1200 px</li></ul>
<p>ระยะหลัก 8 / 16 / 24 / 32 px · ปุ่มแคปซูล · มุมการ์ด 20 px · ปุ่มสูงขั้นต่ำ 46 px</p>
<p>หน้าช่องจอดเดิมแสดงรายการเป็นค่าเริ่มต้นเมื่อกว้างต่ำกว่า 1024 px</p></section>
</div>
<section id="components" class="card section"><h2>คอมโพเนนต์และการใช้งาน</h2>
<div class="actions"><button class="button primary" type="button">ปุ่มหลัก</button>
<button class="button" type="button">ปุ่มรอง</button><button class="button" type="button" disabled>ปิดใช้งาน</button></div>
<nav class="steps" aria-label="ตัวอย่างสเต็ปเปอร์"><a href="carpark.html">1. วันเวลาและรถ</a>
<a class="active" href="parking-space.html" aria-current="step">2. ช่องจอดและทะเบียน</a>
<a href="parking-details.html">3. ข้อมูลผู้จอง</a><a href="parking-review.html">4. ตรวจสอบ</a></nav>
<div class="fields grid"><label>ทะเบียนรถ<input placeholder="กรอกทะเบียนรถ"></label>
<label>สนามบิน<select><option>เลือกสนามบิน</option></select></label>
<label>อีเมล<input type="email" value="example" aria-invalid="true" aria-describedby="email-example-error">
<span id="email-example-error" class="accent">กรุณาตรวจรูปแบบอีเมล</span></label></div>
<p class="subtle">ใช้ Tab เพื่อตรวจสถานะโฟกัสของปุ่มและช่องกรอก</p>
</section>
<section id="states" class="card section"><h2>สถานะการจอง</h2>
<div class="grid"><p class="notice">กำลังตรวจช่องว่าง…</p><p class="notice">ไม่พบช่องว่างในช่วงเวลานี้</p>
<p class="notice">ช่องที่เลือกไว้ไม่ว่างแล้ว กรุณาเลือกใหม่</p><p class="notice">ได้รับรายการจองแล้ว</p></div>
<p>ผังช่องจอดใช้ข้อความและสถานะของปุ่มร่วมกับสี เช่น ว่าง เลือกแล้ว และไม่ว่าง</p>
"""+link("parking-space","เปิดผังและรายการช่องจอด")+"""
</section>
<section id="flows" class="card section"><h2>เส้นทางผู้ใช้</h2>
<p>จองที่จอด → วันเวลาและรถ → ช่องจอดและทะเบียน → ข้อมูลผู้จอง → ตรวจสอบ → ชำระเงิน</p>
<p>เช่ารถ → ต้นทางและปลายทาง → เลือกประเภทรถ → ข้อมูลการเดินทาง → ชำระเงิน</p>
<p>บัญชี → เข้าสู่ระบบ / สมัครสมาชิก / ลืมรหัสผ่าน → ข้อมูลบัญชี</p>
</section>""", "อ้างอิงสี ตัวอักษร responsive layout และสถานะที่ใช้ในหน้าจอง")

menu = {"index":"หน้าแรก","carpark":"จองที่จอดรถ","carrent":"เช่ารถพร้อมคนขับ","design-system":"Design System"}
for slug, (title, body) in pages.items():
    booking = slug in dict(steps)
    variant = ("parking " if booking else "modern ") + slug
    active = slug if slug in menu else ("carpark" if slug.startswith("parking-") else "carrent" if slug.startswith("rental-") else "")
    nav = " ".join(f'<a href="{path}.html" {"class=active" if path == active else ""} {"aria-current=page" if path == slug else ""}>{label}</a>' for path,label in menu.items() if path not in ("index", "design-system"))
    signup = link("register","สมัครสมาชิก",True)
    def asset(path):
        return f"{path}?v={(root / path).stat().st_mtime_ns}"

    project_assets = (f'<link rel="stylesheet" href="{asset("assets/project-booking.css")}">'
                      f'<script src="{asset("parking-preview.js")}" defer></script>') if slug == "parking-space" else ''
    (root / f"{slug}.html").write_text(f"""<!doctype html>
<html lang="th" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | OK Parking</title>{project_assets}<link rel="stylesheet" href="{asset('style.css')}"><script src="{asset('theme.js')}" defer></script></head>
<body id="top" class="{variant}"><header class="bar modern"><div class="wrap nav"><a class="brand" href="index.html"><span class="mark">OK</span> PARKING</a><nav class="links" aria-label="เมนูหลัก">{nav}</nav><div class="actions"><button class="button" data-toggle type="button" aria-label="สลับโหมดมืด">☾ Dark</button><a href="login.html">เข้าสู่ระบบ</a>{signup}</div></div></header>
{body}
<footer class="foot"><div class="wrap">
<div class="directory"><div><a class="brand" href="index.html"><span class="mark">OK</span> PARKING</a><p>ที่จอดรถและรถรับส่งสนามบิน</p></div>
<nav aria-label="บริการ"><strong>บริการ</strong><a href="carpark.html">จองที่จอดรถ</a><a href="carrent.html">เช่ารถพร้อมคนขับ</a><a href="index.html#guide">วิธีจองที่จอดรถ</a></nav>
<nav aria-label="บัญชี"><strong>บัญชีสมาชิก</strong><a href="profile.html">บัญชีของฉัน</a><a href="login.html">เข้าสู่ระบบ</a><a href="register.html">สมัครสมาชิก</a></nav>
<a class="back" href="#top" aria-label="กลับด้านบน">↑</a></div>
<div class="legal"><span>© OK Parking · ต้นแบบ</span><a href="design-system.html">Design System ↗</a></div>
</div></footer></body></html>
""", encoding="utf-8")
