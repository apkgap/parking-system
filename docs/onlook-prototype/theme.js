const root = document.documentElement;
const theme = document.querySelector('[data-toggle]');
const requested = new URL(location.href).searchParams.get('theme');
const preview = ['light', 'dark'].includes(requested);
const saved = preview ? requested : localStorage.getItem('ok-parking-theme');
function setTheme(value) {
  root.dataset.theme = value;
  theme.textContent = value === 'dark' ? '☀ Light' : '☾ Dark';
  theme.setAttribute('aria-label', value === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด');
  if (preview) {
    for (const link of document.querySelectorAll('a[href*=".html"]')) {
      const url = new URL(link.href);
      if (url.origin !== location.origin) continue;
      url.searchParams.set('theme', value);
      link.href = url.href;
    }
  }
  theme.setAttribute('aria-pressed', String(value === 'dark'));
}
setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
theme.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  if (preview) {
    const url = new URL(location.href);
    url.searchParams.set('theme', next);
    history.replaceState(null, '', url);
  } else {
    localStorage.setItem('ok-parking-theme', next);
  }
  setTheme(next);
});

const services = document.querySelector('.switch');
if (services) {
  const title = document.querySelector('.intro h1');
  const description = document.querySelector('.intro p');
  const action = document.querySelector('[data-book]');
  const guide = document.querySelector('.guide');
  const original = guide.innerHTML;
  services.addEventListener('click', event => {
    const choice = event.target.closest('[data-service]');
    if (!choice) return;
    const ride = choice.dataset.service === 'transfer';
    for (const button of services.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === choice));
    }
    title.innerHTML = ride ? 'ลงเครื่อง<br><em>แล้วไปต่อ</em>' : 'ที่จอดรถ<br><em>ใกล้สนามบิน</em>';
    description.textContent = ride
      ? 'เลือกจุดรับและปลายทาง แล้วจองรถพร้อมคนขับสำหรับเที่ยวของคุณ'
      : 'เลือกช่องจอดใกล้สุวรรณภูมิ พร้อมกำหนดวันและเวลาจอดล่วงหน้า';
    action.href = ride ? 'carrent.html' : 'carpark.html';
    if (preview) action.href += '?theme=' + root.dataset.theme;
    action.textContent = ride ? 'ค้นหารถพร้อมคนขับ →' : 'เริ่มจองที่จอด →';
    document.querySelector('.reel').classList.toggle('ride', ride);
    guide.innerHTML = ride
      ? '<h2>จองรถพร้อมคนขับใน 3 ขั้นตอน</h2><ol><li><h3>ระบุเส้นทาง</h3><p>เลือกจุดรับและปลายทาง</p></li><li><h3>เลือกรถ</h3><p>ดูประเภทรถที่เหมาะกับการเดินทาง</p></li><li><h3>ระบุวันเดินทาง</h3><p>กรอกข้อมูลผู้โดยสารและตรวจยอดก่อนชำระเงิน</p></li></ol>'
      : original;
  });
}
