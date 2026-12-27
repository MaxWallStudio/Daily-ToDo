const W = 1080, H = 1350;
const colors = { bg: '#17231c', panel: '#223329', green: '#9bc9a6', white: '#f3f5ef', muted: '#b8c4b8', line: '#3b5040' };
const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const dateParts = key => { const [y, m, d] = key.split('-').map(Number); const date = new Date(y, m - 1, d); return { y, m, d, weekday: weekdays[date.getDay()] }; };
function text(ctx, value, x, y, maxWidth, lineHeight, maxLines = 10) {
  const lines = []; let line = '';
  for (const char of String(value)) { const next = line + char; if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = char; } else line = next; }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((item, i) => ctx.fillText(item, x, y + i * lineHeight));
  return Math.min(lines.length, maxLines) * lineHeight;
}
function base(ctx, n, key, label) {
  const { y, m, d, weekday } = dateParts(key);
  ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = colors.green; ctx.font = '600 27px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText('DAILY LOG  /  ' + String(n).padStart(2, '0'), 82, 105);
  ctx.fillStyle = colors.white; ctx.font = '700 52px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(label, 82, 198);
  ctx.fillStyle = colors.muted; ctx.font = '400 27px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(`${y}년 ${m}월 ${d}일 · ${weekday}`, 82, 1260);
  ctx.fillStyle = colors.green; ctx.fillRect(82, 1295, 916, 2);
}
function wrap(ctx, value, x, y, maxWidth, lineHeight, maxLines) { return text(ctx, value || '기록 없음', x, y, maxWidth, lineHeight, maxLines); }
export async function makeSlide(n, key, share, entries, rate) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); ctx.textBaseline = 'top';
  const { y, m, d, weekday } = dateParts(key);
  if (n === 1) {
    base(ctx, n, key, '하루의 기록'); ctx.textAlign = 'center'; ctx.fillStyle = colors.green; ctx.font = '500 48px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(`${y}년 ${m}월 ${d}일`, W / 2, 500); ctx.fillStyle = colors.white; ctx.font = '700 94px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(weekday, W / 2, 595); ctx.textAlign = 'left';
  } else if (n === 2) {
    base(ctx, n, key, '오늘 프리뷰'); ctx.fillStyle = colors.panel; ctx.beginPath(); ctx.roundRect(82, 290, 916, 780, 30); ctx.fill();
    if (share.photo) { try { const img = new Image(); img.src = share.photo; await img.decode(); const scale = Math.min(836 / img.width, 460 / img.height); const iw = img.width * scale, ih = img.height * scale; ctx.drawImage(img, 122 + (836-iw)/2, 330 + (460-ih)/2, iw, ih); } catch {} }
    ctx.fillStyle = colors.white; ctx.font = '500 39px Pretendard, "Noto Sans KR", sans-serif'; wrap(ctx, share.intro, 126, share.photo ? 830 : 410, 828, 58, 5);
  } else if (n === 3) {
    base(ctx, n, key, '오늘 목표 달성률'); ctx.fillStyle = colors.green; ctx.font = '700 100px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(rate === null ? '휴식일' : `${rate}%`, 82, 255);
    let yPos = 420; const list = entries.length ? entries : [{ name: '예정된 목표 없음', record: null }];
    for (const item of list.slice(0, 9)) { ctx.fillStyle = colors.panel; ctx.beginPath(); ctx.roundRect(82, yPos, 916, 78, 16); ctx.fill(); ctx.fillStyle = colors.white; ctx.font = '500 29px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText(item.name, 110, yPos + 23, 700); const done = item.record && (item.targetMinutes === null ? item.record.completed : item.record.minutes >= item.targetMinutes); ctx.textAlign = 'right'; ctx.fillStyle = done ? colors.green : colors.muted; ctx.fillText(item.record ? (done ? '완료' : '미완료') : '기록 없음', 965, yPos + 23); ctx.textAlign = 'left'; yPos += 96; }
  } else if (n === 4) {
    base(ctx, n, key, '그 외 한 일'); ctx.fillStyle = colors.panel; ctx.beginPath(); ctx.roundRect(82, 290, 916, 780, 30); ctx.fill(); ctx.fillStyle = colors.white; ctx.font = '500 40px Pretendard, "Noto Sans KR", sans-serif'; wrap(ctx, share.extra, 126, 350, 828, 62, 11);
  } else {
    base(ctx, n, key, '오늘의 느낀 점'); ctx.fillStyle = colors.panel; ctx.beginPath(); ctx.roundRect(82, 290, 916, 780, 30); ctx.fill(); ctx.fillStyle = colors.green; ctx.font = '700 50px Pretendard, "Noto Sans KR", sans-serif'; wrap(ctx, share.reflection, 126, 365, 828, 76, 8);
  }
  return canvas;
}
export function downloadCanvas(canvas, filename) { const a = document.createElement('a'); a.download = filename; a.href = canvas.toDataURL('image/png'); a.click(); }
const crcTable = (() => { const t = []; for (let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc32 = bytes => { let c=0xffffffff; for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
const u16 = n => [n&255,(n>>>8)&255], u32 = n => [...u16(n),...u16(n>>>16)];
export async function downloadZip(canvases, key) {
  const encoder = new TextEncoder(), local=[], central=[]; let offset=0;
  for(let i=0;i<canvases.length;i++) { const name=encoder.encode(`daily-log-${key}-${i+1}.png`); const bytes=new Uint8Array(await (await fetch(canvases[i].toDataURL('image/png'))).arrayBuffer()); const crc=crc32(bytes); const head=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0),...name]); local.push(head,bytes); central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...name])); offset+=head.length+bytes.length; }
  const centralSize=central.reduce((sum,b)=>sum+b.length,0); const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(canvases.length),...u16(canvases.length),...u32(centralSize),...u32(offset),...u16(0)]);
  const blob=new Blob([...local,...central,end],{type:'application/zip'}); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`daily-log-${key}.zip`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
