// node worship/key-images/build.mjs → scenes/*.mjs 를 SVG·PNG·manifest.json 으로 만든다(다시 돌려도 같은 결과).
import {readdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir=new URL('./',import.meta.url),meetings={};
for(const f of readdirSync(new URL('scenes/',dir)).filter(x=>x.endsWith('.mjs')).sort()){
  const {default:s}=await import(new URL('scenes/'+f,dir));const id=`${s.date}-${s.service}`;
  if(f!==id+'.mjs')throw Error('파일 이름은 날짜-모임이어야 합니다: '+f);
  meetings[id]={passage:s.passage,images:s.images.map((im,i)=>{
    const base=`${id}-${i+1}`,svg=new URL(base+'.svg',dir),png=new URL(base+'.png',dir);
    writeFileSync(svg,im.svg);execFileSync('rsvg-convert',['-w','1280','-h','720','-o',png.pathname,svg.pathname]);
    return {src:`/ekodichurch/worship/key-images/${base}.png`,after:im.after,alt:im.alt,caption:im.caption}})};
}
writeFileSync(new URL('manifest.json',dir),JSON.stringify({schema:'ekodi.worship.key-images.v1',meetings},null,2)+'\n');
