
function paint(css) {
  const values = String(css).match(/[\d.]+/g) && String(css).match(/[\d.]+/g).map(Number);
  if (!values || values.length < 3) return null;
  const [red, green, blue, alpha = 1] = values;
  return {type:'SOLID', color:{r:red/255, g:green/255, b:blue/255}, opacity:alpha};
}

function position(parent, node, box) {
  const [x,y,w,h] = box;
  parent.appendChild(node);
  node.resize(Math.max(0.1,w),Math.max(0.1,h));
  node.x=x;
  node.y=y;
  return node;
}

async function loadFont(styles) {
  const available = await figma.listAvailableFontsAsync();
  for (const family of ['Noto Sans Thai','Leelawadee UI','Arial','Inter']) {
    for (const style of styles) {
      const font = available.find(entry=>entry.fontName.family===family&&entry.fontName.style===style);
      const chosen=font && font.fontName;
      if (chosen) {
        await figma.loadFontAsync(chosen);
        return chosen;
      }
    }
  }
  throw new Error('No supported font is available.');
}

async function run() {
  const medium=await loadFont(['Medium','Regular']);
  const [regular,bold] = await Promise.all([loadFont(['Regular']),loadFont(['Bold','SemiBold','Regular'])]);
  const images = new Map(Object.entries(DATA.assets).map(([src,base64]) => [src,figma.createImage(figma.base64Decode(base64)).hash]));
  const startPage = figma.currentPage;
  if (startPage.getPluginData('parkingAirport_BUILD_ID') === 'v2') {
    figma.closePlugin('Parking Headless tabs are already imported.');
    return;
  }
  const routes = [...new Map(DATA.screens.map(screen => [screen.row,screen])).values()];
  const pages = startPage.children.length ? [] : [startPage];
  for (let index=pages.length; index<routes.length; index++) {
    try { pages.push(figma.createPage()); }
    catch (error) {
      if (!/page|limit|starter/i.test(String(error.message))) throw error;
      break;
    }
  }
  if(pages.length<routes.length&&!pages.includes(startPage))pages.unshift(startPage);
  const separate = pages.length===routes.length;
  if(!separate)for(const page of pages.splice(3))if(page!==startPage)page.remove();
  const groups = ['หน้าแรกและการจอง','ชำระเงินและบัญชี','Design System'];
  const names = separate ? routes.map((screen,index)=>{
    const titles=['หน้าแรก','จองที่จอด · วันเวลาและรถ','จองที่จอด · ช่องจอดและทะเบียน',
      'จองที่จอด · ข้อมูลผู้จอง','จองที่จอด · ตรวจสอบรายการ','เช่ารถ · ค้นหาเส้นทาง',
      'เช่ารถ · ผลค้นหา','เช่ารถ · ข้อมูลเดินทาง','ชำระเงิน','ขอบคุณ','เข้าสู่ระบบ',
      'สมัครสมาชิก','ลืมรหัสผ่าน','บัญชีของฉัน','Design System'];
    return String(index+1).padStart(2,'0')+' · '+(titles[index] || screen.title);
  }) : groups;
  const columns=[0,1632,3264,4152,5040,5550];
  const width=columns[5]+390;
  let count=0;
  let skippedIcons=0;
  const boards=[];
  const progress=figma.notify('Importing editable OK Parking frames…',{timeout:120000});
  try {
    for (const [pageIndex,page] of pages.entries()) {
      await figma.setCurrentPageAsync(page);
      const groupCount=Math.min(3,pages.length);
      const groupFor=row=>groupCount===1?0:groupCount===2?(row<8?0:1):row<8?0:row===14?2:1;
      const screens=DATA.screens.filter(screen=>separate?screen.row===pageIndex:groupFor(screen.row)===pageIndex);
      if(!screens.length)continue;
      const name=groupCount===1&&!separate?'OK Parking · ทุกหน้า':names[pageIndex];
      if(page.children.length===0)page.name=name;
      const offset=page.children.reduce((max,node)=>Math.max(max,node.x+node.width),0);
      const board=position(page,figma.createFrame(),[offset+120,0,width,100]);
      boards.push(board);
      board.name=name;
      board.fills=[];
      board.clipsContent=false;
      const rowOffsets=new Map();
      let boardHeight=0;
      for(const row of new Set(screens.map(screen=>screen.row))){
        rowOffsets.set(row,boardHeight);
        boardHeight+=Math.max(...screens.filter(screen=>screen.row===row).map(screen=>screen.height))+160;
      }
      board.resize(width,boardHeight);
      for (const screen of screens) {
      const y=rowOffsets.get(screen.row);
      const x=columns[screen.column];
      const heading=figma.createText();
      heading.fontName=bold;
      heading.fontSize=24;
      heading.characters=screen.title+' · '+screen.width+' · '+screen.theme;
      board.appendChild(heading);
      heading.x=x;
      heading.y=y;
      const frame=position(board,figma.createFrame(),[x,y+42,screen.width,screen.height]);
      frame.name=screen.title+' / '+screen.theme+' / '+screen.width;
      frame.fills=[paint(screen.theme==='dark'?'rgb(18,17,19)':'rgb(246,245,244)')];
      frame.clipsContent=true;
      for (const item of screen.nodes) {
        if (item.kind==='text') {
          const label=figma.createText();
          label.fontName=item.weight>=600?bold:item.weight>=500?medium:regular;
          label.fontSize=Math.max(1,item.size);
          if(item.line>0)label.lineHeight={unit:'PIXELS',value:item.line};
          label.characters=item.value;
          label.fills=[paint(item.color)].filter(Boolean);
          label.textAutoResize='HEIGHT';
          position(frame,label,[item.box[0],item.box[1],item.box[2]+Math.max(3,item.size*0.24),item.box[3]]);
        } else if (item.kind==='svg') {
          let icon;
          try { icon=figma.createNodeFromSvg(item.value); }
          catch { skippedIcons++; }
          if(icon)position(frame,icon,item.box);
        } else if (item.kind==='image') {
          const image=position(frame,figma.createRectangle(),item.box);
          image.name=item.name||'Photo';
          image.cornerRadius=item.radius;
          image.fills=[{type:'IMAGE',scaleMode:'FILL',imageHash:images.get(item.src)}];
        } else {
          if(item.background){
            const layer=position(frame,figma.createRectangle(),item.box);
            layer.name=item.name;
            layer.cornerRadius=item.radius;
            layer.fills=[paint(item.background)].filter(Boolean);
          }
          const [px,py,w,h]=item.box;
          const bounds=[[px,py,w,0],[px+w,py,0,h],[px,py+h,w,0],[px,py,0,h]];
          item.borders.forEach(([size,color],side)=>{
            if(!size||!color)return;
            const [bx,by,bw,bh]=bounds[side];
            const border=position(frame,figma.createRectangle(),[bx-(side===1?size:0),by-(side===2?size:0),bw||size,bh||size]);
            border.name='Border';
            border.fills=[paint(color)].filter(Boolean);
          });
        }
      }
      count++;
      if(count%6===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    }
    const firstPage=boards[0].parent;
    await figma.setCurrentPageAsync(firstPage);
    startPage.setPluginData('parkingAirport_BUILD_ID','v2');
    firstPage.selection=[boards[0]];
    figma.viewport.scrollAndZoomIntoView([boards[0].children[1]]);
    figma.closePlugin('Imported '+count+' frames across '+boards.length+' pages'+(skippedIcons?' · '+skippedIcons+' icons skipped':'')+'.');
  } catch(error) {
    for(const board of boards)board.remove();
    for(const page of pages)if(page!==startPage&&!page.children.length)page.remove();
    await figma.setCurrentPageAsync(startPage);
    throw error;
  } finally {
    progress.cancel();
  }
}
run().catch(error=>figma.closePlugin('Import failed: '+error.message));

