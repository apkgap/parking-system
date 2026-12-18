const { chromium } = require(process.cwd() + '/app/public/wp-content/themes/fluffy-dev/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
const destination = process.argv[2];
const site = process.argv[3];
const assets = {};
const routes = [
  'index','carpark','parking-space','parking-details','parking-review','carrent',
  'rental-results','rental-details','checkout','thank-you','login','register',
  'forgot-password','profile','design-system',
];
const folder = path.resolve(__dirname, '..');
for (const file of fs.readdirSync(folder)) {
 if (file.endsWith('.html') && !routes.includes(file.slice(0,-5))) routes.push(file.slice(0,-5));
}
async function main() {
 const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try {
  const page = await browser.newPage();
  const screens = [];
  for (const [row, route] of routes.entries()) {
   for (const [index, width] of [1512,768,390].entries()) {
    await page.setViewportSize({width,height:900});
    for (const [variant, theme] of ['light','dark'].entries()) {
     await page.emulateMedia({colorScheme:theme});
     await page.goto(site + route + '.html?theme=' + theme);
     if (route === 'parking-space') await page.locator('#fluffy-step2-root').waitFor();
     await page.evaluate(() => document.fonts.ready);
     if (!await page.evaluate(mode => document.documentElement.dataset.theme === mode && Array.from(document.images).every(i=>i.naturalWidth),theme)) throw Error('Missing theme or image: '+route);
     const screen = await page.evaluate(() => {
      const height = document.documentElement.scrollHeight;
      const nodes = [];
      const number = value => parseFloat(value) || 0;
      const box = rect => [rect.left,rect.top,rect.width,rect.height].map(value => Math.round(value * 10) / 10);
      const visible = rect => rect.width > 0 && rect.height > 0 && rect.left < innerWidth && rect.right > 0 && rect.top < height;
      const color = value => value === 'transparent' || value === 'rgba(0, 0, 0, 0)' ? null : value;
      const text = (value, rect, css) => {
       if (!value.trim() || !visible(rect)) return;
       nodes.push({kind:'text',box:box(rect),value,color:css.color,size:number(css.fontSize),
         weight:Number(css.fontWeight),align:css.textAlign,line:number(css.lineHeight)});
      };
      function visit(element) {
       if (['SCRIPT','STYLE','NOSCRIPT','LINK','OPTION'].includes(element.tagName)) return;
       const css = getComputedStyle(element);
       if (css.display==='none'||css.visibility==='hidden'||Number(css.opacity)===0) return;
       const rect = element.getBoundingClientRect();
       if (element instanceof SVGElement) {
        if (visible(rect)) {
         const clone = element.cloneNode(true);
         clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
         clone.setAttribute('width',String(rect.width));
         clone.setAttribute('height',String(rect.height));
         for (const child of [clone,...clone.querySelectorAll('*')]) {
          for (const attribute of ['fill','stroke']) {
           if(child.getAttribute(attribute)==='currentColor')child.setAttribute(attribute,css.color);
          }
         }
         nodes.push({kind:'svg',box:box(rect),value:clone.outerHTML});
        }
        return;
       }
       if (visible(rect)) {
        const borders = ['Top','Right','Bottom','Left'].map(side => [number(css['border'+side+'Width']),color(css['border'+side+'Color'])]);
        const background = color(css.backgroundColor);
        if (background || borders.some(([width,tint])=>width && tint)) {
         nodes.push({kind:'box',box:box(rect),name:element.getAttribute('aria-label')||element.tagName,
          background,borders,radius:number(css.borderTopLeftRadius)});
        }
        if (element instanceof HTMLImageElement && element.naturalWidth) {
         nodes.push({kind:'image',box:box(rect),name:element.alt,src:element.currentSrc,radius:number(css.borderTopLeftRadius)});
        }
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
         const label=element instanceof HTMLSelectElement?element.selectedOptions[0]?.textContent:element.value||element.placeholder;
         if(label)text(label,{left:rect.left+10,top:rect.top+(rect.height-number(css.fontSize))/2,width:rect.width-20,height:number(css.fontSize)*1.3,right:rect.right},css);
        }
       }
       for (const child of element.childNodes) {
        if(child.nodeType===Node.ELEMENT_NODE){visit(child);continue;}
        if(child.nodeType!==Node.TEXT_NODE || !child.textContent.trim())continue;
        const range=document.createRange();
        range.selectNodeContents(child);
        const bounds=range.getBoundingClientRect();
        if(visible(bounds))text(child.textContent.trim().replace(/\s+/g,' '),bounds,css);
       }
      }
      visit(document.body);document.querySelectorAll('.guide li').forEach((li,i)=>{const r=li.getBoundingClientRect();text('0'+(i+1),{left:r.left,top:r.top,width:38,height:32},getComputedStyle(li,'::before'))});
      return {title:document.title.split(' | ')[0],height,nodes};
     });
     for (const node of screen.nodes) {
      if (node.kind!=='image'||assets[node.src]) continue;
      const source=new URL(node.src);
      if(source.origin!==new URL(site).origin)throw Error('Unexpected image origin: '+source.origin);
      assets[node.src]=fs.readFileSync(path.join(process.cwd(),'docs/onlook-prototype',decodeURIComponent(source.pathname.slice(1)))).toString('base64');
     }
     screens.push({...screen,route,row,column:index*2+variant,width,theme});
    }
   }
   console.log(routes[row],screens.length);
  }
  if(screens.length!==routes.length*6||screens.some(screen=>!screen.nodes.some(node=>node.kind==='text')))throw Error('Incomplete screen export');
  fs.writeFileSync(path.join(destination,'design-data.js'),'const DATA = '+JSON.stringify({screens,assets})+';\n','utf8');
 } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});

