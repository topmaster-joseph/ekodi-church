// EKODI 핵심 이미지 그림 도구 (WORSHIP-KEY-IMAGES-001, 2027-01-01 소유자 지시)
// 외부·유료 이미지 서비스 없이 1600×900 SVG 장면을 그린다. 인물은 얼굴 없는 실루엣, 그림 안에 글자를 넣지 않는다.
export const W=1600,H=900;
export const grad=(id,stops,dir='v')=>`<linearGradient id="${id}" ${dir==='v'?'x1="0" y1="0" x2="0" y2="1"':'x1="0" y1="0" x2="1" y2="0"'}>${stops.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
export const glow=(id,color,strength=.9)=>`<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${strength}"/><stop offset=".4" stop-color="${color}" stop-opacity="${strength*.38}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
export const light=(id,x,y,rx,ry=rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
export const rect=(x,y,w,h,f,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${x2}/>`;
export const path=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
export const line=(d,c,w,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const place=(x,y,s,flip,body)=>`<g transform="translate(${x} ${y}) scale(${flip?-s:s} ${s})">${body}</g>`;
// 아래 인물은 발이 (x,y), 키 약 300을 기준으로 하며 기본은 오른쪽을 본다.
export function standing({x,y,s=1,flip=false,robe='#31475a',veil='#22323f',trim='#d9a752',skin='#b98560',staff=false,arm='down'}){
  const hand=arm==='out'?path('M14 -206 C52 -196 84 -186 116 -192 L120 -172 C88 -158 46 -158 10 -168Z',veil)+`<ellipse cx="122" cy="-182" rx="12" ry="9" fill="${skin}"/>`:path('M8 -208 C34 -190 42 -150 34 -112 L12 -108 C4 -150 0 -180 -4 -200Z',veil)+`<ellipse cx="26" cy="-106" rx="10" ry="11" fill="${skin}"/>`;
  return place(x,y,s,flip,(staff?line('M62 6 L54 -262 C52 -292 84 -292 82 -266','#6d4a2c',8):'')
   +path('M-30 -226 C-52 -168 -58 -72 -70 0 C-34 10 40 10 62 0 C52 -74 46 -164 28 -226Z',robe)
   +path('M-10 -220 C-22 -140 -22 -60 -30 4 L-12 6 C-6 -60 -4 -140 4 -220Z','#000','opacity=".12"')
   +line('M-69 -6 C-34 4 40 4 61 -6',trim,5)
   +`<ellipse cx="6" cy="-256" rx="23" ry="28" fill="${skin}"/>`
   +path('M30 -270 C22 -300 -20 -300 -28 -262 C-34 -232 -42 -206 -48 -176 C-26 -190 -2 -196 20 -198 C2 -214 -6 -232 2 -258 C8 -268 20 -270 30 -270Z',veil)
   +hand+(staff&&arm==='down'?path('M4 -206 C34 -196 50 -178 60 -160 L50 -144 C34 -152 14 -160 0 -172Z',veil)+`<circle cx="57" cy="-152" r="11" fill="${skin}"/>`:''));
}
export function kneeling({x,y,s=1,flip=false,robe='#7c3f3a',veil='#a65c4b',trim='#e0b265',skin='#c08c66'}){
  return place(x,y,s,flip,path('M-104 0 C-112 -34 -82 -66 -44 -84 C-20 -128 6 -150 34 -148 C58 -112 52 -50 62 0Z',robe)
   +path('M-60 -4 C-40 -50 -14 -70 14 -84 C4 -50 -4 -24 -6 -2Z','#000','opacity=".12"')
   +line('M-102 -4 L60 -4',trim,5)
   +path('M22 -124 C56 -112 82 -106 108 -116 L114 -98 C84 -80 46 -80 14 -92Z',veil)+`<ellipse cx="116" cy="-108" rx="12" ry="9" fill="${skin}"/>`
   +`<ellipse cx="56" cy="-172" rx="22" ry="26" fill="${skin}" transform="rotate(18 56 -172)"/>`
   +path('M84 -178 C80 -208 38 -214 24 -180 C14 -150 -8 -126 -30 -104 C0 -108 28 -112 46 -122 C38 -138 42 -156 54 -174 C62 -182 74 -184 84 -178Z',veil));
}
export function seatedKing({x,y,s=1,flip=false,robe='#5a2f3d',cloak='#3d2030',beard='#e7e0d2',skin='#b98560',gold='#e2b04f'}){
  return place(x,y,s,flip,path('M-62 -214 C-84 -140 -76 -96 -66 -86 L40 -92 C76 -88 84 -40 88 0 L10 0 C0 -40 -20 -46 -70 -44 C-92 -100 -92 -170 -62 -214Z',robe)
   +path('M-58 -216 C-96 -150 -100 -60 -96 0 L-44 0 C-58 -70 -50 -150 -26 -206Z',cloak)+line('M10 -3 L88 -3',gold,5)
   +path('M-62 -214 C-40 -230 -10 -228 4 -212 C14 -176 6 -130 0 -90 L-66 -86Z',robe)
   +path('M-14 -196 C16 -170 40 -148 66 -142 L64 -122 C30 -124 -4 -142 -30 -166Z',cloak)+`<ellipse cx="70" cy="-132" rx="12" ry="9" fill="${skin}"/>`
   +`<ellipse cx="-16" cy="-252" rx="24" ry="28" fill="${skin}"/>`
   +path('M6 -252 C8 -226 2 -198 -12 -186 C-28 -198 -36 -224 -34 -250 C-22 -236 -6 -238 6 -252Z',beard)
   +path('M-42 -240 C-46 -276 -24 -286 -4 -280 C-18 -268 -28 -254 -42 -240Z',beard)
   +path('M-44 -272 L-46 -304 L-30 -288 L-18 -310 L-6 -288 L10 -302 L8 -270 C-8 -278 -28 -280 -44 -272Z',gold));
}
export const lamp=(x,y,s=1)=>place(x,y,s,false,path('M-34 0 C-34 20 24 22 34 -2 C40 -8 50 -8 54 -12 C40 -16 24 -12 14 -10 L-26 -10Z','#8a5a2f')+path('M52 -14 C42 -30 52 -42 54 -58 C64 -42 68 -26 52 -14Z','#ffd77a')+path('M53 -17 C48 -27 53 -34 54 -42 C59 -33 60 -24 53 -17Z','#fff6d6'));
export const column=(x,top,bottom,w,f,hi)=>rect(x-w/2,top,w,bottom-top,f)+rect(x-w/2,top,w*.22,bottom-top,hi,'opacity=".35"')+rect(x-w*.72,top,w*1.44,26,f)+rect(x-w*.72,bottom-26,w*1.44,26,f);
// 반복해도 같은 그림이 나오는 난수(다시 만들 때 파일이 바뀌지 않게 한다)
export const rng=seed=>()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
export const stars=(seed,n,yMax)=>{const r=rng(seed);return Array.from({length:n},()=>`<circle cx="${(r()*W).toFixed(0)}" cy="${(r()*yMax).toFixed(0)}" r="${(.8+r()*1.9).toFixed(1)}" fill="#fff4d8" opacity="${(.3+r()*.6).toFixed(2)}"/>`).join('')};
export const svg=(defs,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>\n`;
