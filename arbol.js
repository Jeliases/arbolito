import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const FOTOS={};
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const abrirDato=async u=>{const q=await fetch(u+'?v=mxuu6ojv');if(!q.ok)throw Error(u);const d=new Uint8Array(await q.arrayBuffer()),k=await crypto.subtle.importKey('raw',b64(location.hash.slice(1)),'AES-GCM',false,['decrypt']);return crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},k,d.slice(12));};
const GENTE=await (async()=>{try{
  const o=JSON.parse(new TextDecoder().decode(await abrirDato('datos.bin')));
  for(const n in o.fotos)FOTOS[n]=URL.createObjectURL(new Blob([b64(o.fotos[n])],{type:'image/png'}));return o.gente;
}catch(e){const a=document.getElementById('ayuda');a.className='error';a.textContent='Este link está incompleto. Pide que te lo manden otra vez y ábrelo entero.';document.getElementById('cargando').hidden=true;throw e;}})();
/* Canciones en orden: archivo dentro de /musica y nombre. Si un archivo no está, se salta. */
const DISCO=[["0.bin","Cholito Jesús"]],oidas={};
const traer=async f=>oidas[f]??=URL.createObjectURL(new Blob([await abrirDato('musica/'+f)],{type:'audio/mpeg'}));

const $=i=>document.getElementById(i),quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Versión ligera: celulares y equipos lentos. ?ligero o ?completo en la dirección la fuerzan. */
const guardado=k=>{try{return sessionStorage.getItem(k);}catch{return null;}};
const graficos=(()=>{try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER);g.getExtension('WEBGL_lose_context')?.loseContext();return n;}catch{return'';}})();
const flojo=/swiftshader|llvmpipe|software|basic render|intel.*\bu?hd\b|mali|adreno|powervr/i.test(graficos);
const LIG=/[?&]ligero/.test(location.search)||!/[?&]completo/.test(location.search)&&(matchMedia('(pointer:coarse)').matches||innerWidth<700||flojo||guardado('ligero')=='1');
let sem=77;const R=()=>(sem=(sem*16807)%2147483647)/2147483647,r=(a,b)=>a+R()*(b-a),TAU=Math.PI*2;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c);
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;};
const Fisico=p=>{if(!LIG)return new THREE.MeshPhysicalMaterial(p);for(const k of['clearcoat','clearcoatRoughness','sheen','sheenColor'])delete p[k];return new THREE.MeshStandardMaterial(p);};
const textura=(c,color=true)=>{const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};

/* ---------- escenario ---------- */
const lona=$('escena'),ren=new THREE.WebGLRenderer({canvas:lona,antialias:LIG,powerPreference:'high-performance'});
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.shadowMap.enabled=!LIG;
const esc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,60);

// cuarto desenfocado de fondo
const fondo=lienzo(2048,1024,(g,w,h)=>{
  let k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#1d0d0b');k.addColorStop(.6,'#3a1a12');k.addColorStop(1,'#1a0c08');g.fillStyle=k;g.fillRect(0,0,w,h);
  for(const[x,y,q,c]of[[260,430,520,'rgba(220,120,45,.42)'],[1800,380,480,'rgba(200,95,40,.36)'],[1030,520,640,'rgba(150,60,30,.3)']]){k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,c);k.addColorStop(1,'transparent');g.fillStyle=k;g.fillRect(0,0,w,h);}
  g.filter='blur(5px)';g.globalCompositeOperation='lighter';
  for(let i=0;i<95;i++){const x=r(0,w),y=h*.12+Math.abs(Math.sin(x/230))*110+r(-30,320),q=r(9,30);g.globalAlpha=r(.07,.3);g.fillStyle=['#ffb65c','#ffd9a0','#ff8a4a','#ffc777'][i%4];g.beginPath();g.arc(x,y,q,0,7);g.fill();}
});
esc.background=textura(fondo);esc.fog=new THREE.Fog('#241009',9,17);

// entorno que se refleja en las bolas: ventana, lámparas y lucecitas
{const e=new THREE.Scene();
 e.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.MeshBasicMaterial({color:'#2a130c',side:THREE.BackSide})));
 const luz=(x,y,z,w,h,c,f)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(f),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m);};
 for(const a of[0,1])for(const b of[0,1])luz(-9+a*2.5,5+b*2.7,9,2.2,2.4,'#fff0dc',9);
 luz(10,3,5,2.4,5,'#ffb066',5);luz(0,14,1,8,5,'#ffdcb0',3);luz(-11,0,-6,3,6,'#ff9448',3);luz(8,5,-10,4,4,'#ffe2bd',5);
 const piso=new THREE.Mesh(new THREE.CircleGeometry(19,32),new THREE.MeshBasicMaterial({color:'#3d1d0d'}));piso.rotation.x=-Math.PI/2;piso.position.y=-4;e.add(piso);
 for(let i=0;i<90;i++){const a=r(0,TAU),m=new THREE.Mesh(new THREE.SphereGeometry(r(.07,.17),8,6),new THREE.MeshBasicMaterial({color:C(['#ffc070','#ffe0ae','#ff7a45'][i%3]).multiplyScalar(12)}));m.position.set(Math.cos(a)*r(9,13),r(-3,7),Math.sin(a)*r(9,13));e.add(m);}
 esc.environment=new THREE.PMREMGenerator(ren).fromScene(e,0,.1,100,{size:LIG?256:512}).texture;}

const foco=LIG?new THREE.DirectionalLight('#ffe3c0',0):new THREE.SpotLight('#ffe3c0',0,0,.5,.7,1.6);foco.position.set(-4.2,6.6,6);foco.target.position.set(0,1.5,0);if(!LIG){foco.castShadow=true;foco.shadow.mapSize.set(2048,2048);foco.shadow.bias=-.0006;foco.shadow.normalBias=.015;foco.shadow.camera.near=3;foco.shadow.camera.far=15;}
const contra=new THREE.DirectionalLight('#ff9d5c',0);contra.position.set(4,4,-5);esc.add(foco,foco.target,contra);

// piso de madera
{const madera=lienzo(LIG?1024:2048,LIG?1024:2048,(g,w,h)=>{if(LIG){g.scale(.5,.5);w=h=2048;}const n=12,a=w/n;for(let i=0;i<n;i++){let y=-r(0,900);while(y<h){const l=r(800,1300),v=r(.75,1.15);g.fillStyle=`rgb(${104*v|0} ${59*v|0} ${31*v|0})`;g.fillRect(i*a,y,a,l);
   g.save();g.beginPath();g.rect(i*a,y,a,l);g.clip();for(let j=0;j<46;j++){const x=i*a+r(0,a),o=r(-9,9);g.strokeStyle=`rgba(${R()<.6?'35,15,5':'170,105,60'},${r(.05,.24)})`;g.lineWidth=r(.6,3);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+o,y+l*.3,x-o,y+l*.7,x+o*.4,y+l);g.stroke();}g.restore();
   g.fillStyle='rgba(15,6,2,.85)';g.fillRect(i*a,y,a,3);y+=l;}g.fillRect(i*a,0,3,h);}});
 const t=textura(madera);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new (LIG?THREE.MeshLambertMaterial:THREE.MeshStandardMaterial)({map:t,...(LIG?{}:{roughness:.42,envMapIntensity:.5}),transparent:true,alphaMap:textura(lienzo(512,512,(g,q)=>{const k=g.createRadialGradient(256,256,70,256,256,200);k.addColorStop(0,'#fff');k.addColorStop(1,'#000');g.fillStyle=k;g.fillRect(0,0,q,q);}),false)}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;esc.add(m);}

// manta tejida
{const col=['#8e1a2c','#c78a22','#15615b','#d8c7a0','#571c5c','#a8431a','#16273f'],tj=lienzo(1024,1024,(g,w)=>{g.translate(w/2,w/2);let q=510;for(let i=0;q>40;i++){const a=[46,12,30,9,38,14,22][i%7];g.fillStyle=col[(i*3)%7];g.beginPath();g.arc(0,0,q,0,7);g.fill();
   if(a>28){const n=Math.round(q/9);g.fillStyle=col[(i*3+3)%7];for(let j=0;j<n;j++){g.save();g.rotate(j/n*TAU);g.translate(q-a/2,0);g.beginPath();g.moveTo(-a*.34,0);g.lineTo(0,-a*.34);g.lineTo(a*.34,0);g.lineTo(0,a*.34);g.fill();g.restore();}}q-=a;}
   for(let i=0;i<26000;i++){const a=r(0,TAU),d=Math.sqrt(R())*510;g.fillStyle=R()<.5?'rgba(0,0,0,.14)':'rgba(255,255,255,.08)';g.save();g.rotate(a);g.fillRect(d,0,2,6);g.restore();}});
 const t=textura(tj),m=new THREE.Mesh(new THREE.CylinderGeometry(1.42,1.44,.025,96),[new THREE.MeshStandardMaterial({color:'#6a1522',roughness:1}),LIG?new THREE.MeshLambertMaterial({map:t}):new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.5,roughness:1,envMapIntensity:.4}),new THREE.MeshStandardMaterial()]);m.position.y=.013;m.receiveShadow=true;esc.add(m);}

/* ---------- el árbol (todo esto gira) ---------- */
const arbol=new THREE.Group();esc.add(arbol);
const BASE=.66,ALTO=2.72,radio=p=>1.24*Math.pow(Math.max(0,1-p),.88)+.07;
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),ARR=V(0,1,0);
let hojas,oro;
{ // ramita con agujas, repetida miles de veces
  const pos=[],col=[],nor=[],A=C('#04160d'),B=C('#12502f'),PU=C('#2f7a48');
  const tri=(a,b,c,ca,cc,n)=>{pos.push(...a,...b,...c);for(const k of[ca,ca,cc])col.push(k.r,k.g,k.b);for(let i=0;i<3;i++)nor.push(n.x,n.y,n.z);};
  const dibujo=LIG&&lienzo(256,512,()=>{}).getContext('2d'),n=120;for(let i=0;i<n;i++){const u=i/n,a=i*2.39996,y=u*.97,ab=.95-.5*u,l=r(.17,.25)*(1-.3*u),d=V(Math.cos(a)*Math.sin(ab),Math.cos(ab),Math.sin(a)*Math.sin(ab)),p=V(0,y,0),lado=V(-Math.sin(a),0,Math.cos(a)).multiplyScalar(.013),f=p.clone().addScaledVector(d,l);
    const norm=V(Math.cos(a),.35,Math.sin(a)).normalize();tri(p.clone().sub(lado),p.clone().add(lado),f,A.clone().lerp(B,u*.6+r(0,.25)),B.clone().lerp(PU,u*u+r(0,.2)),norm);}
  for(let i=0;i<3;i++){const a=i*TAU/3;tri([Math.cos(a)*.016,0,Math.sin(a)*.016],[Math.cos(a+2.1)*.016,0,Math.sin(a+2.1)*.016],[0,1,0],C('#3a2413'),C('#3f3a1c'),V(Math.cos(a+1),0,Math.sin(a+1)));}
  let geo;
  if(LIG){ // la misma ramita dibujada en una imagen, sobre dos láminas cruzadas: 8 triángulos en vez de 123
    const g=dibujo,X=x=>128+x*480,Y=y=>500-y*415,it=[];for(let i=0;i<pos.length;i+=9)it.push(i);it.sort((a,b)=>pos[a+2]-pos[b+2]);g.lineCap='round';
    for(const i of it){const k=new THREE.Color(col[i+6],col[i+7],col[i+8]).lerp(new THREE.Color(col[i],col[i+1],col[i+2]),.35);g.strokeStyle='#'+k.getHexString();g.lineWidth=i>=n*9?7:6;g.beginPath();g.moveTo(X((pos[i]+pos[i+3])/2),Y((pos[i+1]+pos[i+4])/2));g.lineTo(X(pos[i+6]),Y(pos[i+7]));g.stroke();}
    const P=[],N=[],U=[],w=.2667,y0=-.029,y1=1.205;for(const a of[0,Math.PI/2])for(const f of[1,-1]){const q=(x,y)=>[[Math.cos(a)*x*w,y?y1:y0,Math.sin(a)*x*w],[(x+1)/2,y]],v=[q(-1,0),q(1,0),q(1,1),q(-1,1)],or=f>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];for(const k of or){P.push(...v[k][0]);U.push(...v[k][1]);N.push(0,1,0);}}
    geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  }else{geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));}
  const ins=[],pon=(p,d,l,v)=>{Q.setFromUnitVectors(ARR,d.normalize());ins.push([new THREE.Matrix4().compose(p,Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ARR,r(0,6))),V(l*1.05,l,l*1.05)),v]);};
  const N=LIG?135:215;
  for(let i=0;i<N+46;i++){const p=i<N?1-Math.sqrt(1-(i+.5)/N*.995):.74+.25*(i-N)/46,a=i*2.39996+r(-.2,.2),L=radio(p)*r(.86,1.04),y0=BASE+ALTO*p,dir=V(Math.cos(a),0,Math.sin(a)),lat=V(-Math.sin(a),0,Math.cos(a)),cae=.2-.3*p;
    const en=t=>V(dir.x*L*t,y0-cae*L*t+.12*L*t*t*t,dir.z*L*t),m=Math.max(LIG?4:5,Math.round(L*(LIG?9:15)));
    for(let j=0;j<m;j++){const t0=LIG?.5:.22,t=t0+(1-t0)*j/(m-1),o=en(t),l=r(.2,.3)*(LIG?1.15:1)*(1-.35*t)*(.65+.35*Math.min(1,L)),v=.45+.6*t;
      if(j==m-1)pon(o,dir.clone().add(V(0,.1,0)),l*1.15,v);
      else for(const s of[-1,1])pon(o,dir.clone().multiplyScalar(r(.65,1)).addScaledVector(lat,s*r(.7,1)).add(V(0,r(-.22,.3),0)),l,v*r(.85,1.1));
      if(j%2)pon(o,dir.clone().multiplyScalar(.7).add(V(0,.75,0)),l*.75,v);}}
  for(let i=0;i<9;i++){const a=i*2.4;pon(V(0,BASE+ALTO-.1+i*.012,0),V(Math.cos(a)*.45,1,Math.sin(a)*.45),.2,1);}
  if(LIG)for(let i=ins.length-1;i>0;i--){const j=R()*(i+1)|0;[ins[i],ins[j]]=[ins[j],ins[i]];}
  hojas=new THREE.InstancedMesh(geo,LIG?new THREE.MeshBasicMaterial({map:textura(dibujo.canvas),alphaTest:.3}):new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.62,envMapIntensity:.55}),ins.length);
  ins.forEach(([m,v],i)=>{hojas.setMatrixAt(i,m);hojas.setColorAt(i,C('#fff').multiplyScalar(v));});hojas.castShadow=hojas.receiveShadow=true;hojas.frustumCulled=false;arbol.add(hojas);
  const dentro=new THREE.Mesh(new THREE.ConeGeometry(.66,ALTO*.93,24),new THREE.MeshStandardMaterial({color:'#07150c',roughness:1,envMapIntensity:0}));dentro.position.y=BASE+ALTO*.46;arbol.add(dentro);
  const tronco=new THREE.Mesh(new THREE.CylinderGeometry(.085,.12,.9,14),new THREE.MeshStandardMaterial({color:'#3b2414',roughness:.95}));tronco.position.y=.45;tronco.castShadow=true;arbol.add(tronco);
  const pie=new THREE.Mesh(new THREE.CylinderGeometry(.24,.3,.14,40),new THREE.MeshStandardMaterial({color:'#6b4a1c',metalness:1,roughness:.35}));pie.position.y=.09;pie.castShadow=true;arbol.add(pie);
}
// punto de la superficie del árbol según altura y ángulo
const sup=(p,a,fuera=0)=>{const q=radio(p)*.95+fuera;return V(Math.sin(a)*q,BASE+ALTO*p-(.2-.3*p)*q+.1*q,Math.cos(a)*q);};

/* ---------- bolas ---------- */
const metal=new THREE.MeshStandardMaterial({color:'#d0a04a',metalness:1,roughness:.24});
const tapa=(()=>{const c=new THREE.LatheGeometry([[.245,0],[.24,.17],[.2,.2],[0,.2]].map(a=>new THREE.Vector2(...a)),LIG?12:28),p=c.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.05*Math.sin(a*14);if(p.getY(i)<.18)p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k);}
  c.computeVertexNormals();c.translate(0,.95,0);const o=new THREE.TorusGeometry(.085,.018,LIG?4:8,LIG?10:24);o.translate(0,1.22,0);return mergeGeometries([c.toNonIndexed(),o.toNonIndexed()]);})();
const esfera=new THREE.SphereGeometry(1,LIG?36:64,LIG?24:48),BOLA=.2,bolas=[];
function pintar(p){ // nombre pintado en dorado, dos veces para que se lea por delante y por detrás
  const W=2048,H=1024,trazos=(g,tinta)=>{g.fillStyle=g.strokeStyle=tinta;g.textAlign='center';g.textBaseline='middle';
    for(const x of[W*.25,W*.75]){let t=220;g.font=`700 ${t}px "Oleo Script",cursive`;const an=g.measureText(p.n).width;if(an>560)g.font=`700 ${t*560/an|0}px "Oleo Script",cursive`;g.fillText(p.n,x,H*.5);}
    g.lineWidth=9;for(const y of[H*.3,H*.7]){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    for(let i=0;i<32;i++)for(const y of[H*.265,H*.735]){g.beginPath();g.arc((i+.5)*W/32,y,9,0,7);g.fill();}
    for(let i=0;i<8;i++){g.save();g.translate((i+.5)*W/8,H*.17);g.scale(1.75,1);g.lineWidth=5;for(let k=0;k<6;k++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-40);g.moveTo(0,-24);g.lineTo(11,-35);g.moveTo(0,-24);g.lineTo(-11,-35);g.stroke();}g.restore();}};
  const E=LIG?.5:1,a=lienzo(W*E,H*E,g=>{g.scale(E,E);g.fillStyle=p.color;g.fillRect(0,0,W,H);trazos(g,'#ffdf95');});
  const b=textura(lienzo(W*E,H*E,g=>{g.scale(E,E);g.fillStyle=`rgb(0,${p.mate?88:20},${p.mate?120:150})`;g.fillRect(0,0,W,H);trazos(g,'rgb(0,120,90)');}),false);
  return Fisico({map:textura(a),roughnessMap:b,metalnessMap:b,metalness:1,roughness:1,clearcoat:p.mate?.25:1,clearcoatRoughness:p.mate?.35:.03,envMapIntensity:1.05});
}
function armarBolas(){GENTE.forEach((p,i)=>{
  const a=p.a*Math.PI/180,g=new THREE.Group(),cuerpo=new THREE.Group(),cu=new THREE.Mesh(esfera,pintar(p)),ta=new THREE.Mesh(tapa,metal);
  cu.castShadow=ta.castShadow=cu.receiveShadow=true;cuerpo.add(cu,ta);cuerpo.scale.setScalar(BOLA);cuerpo.position.y=-BOLA*1.3;
  p.pos=sup(p.h,a,.1);g.add(cuerpo);g.position.copy(p.pos);g.position.y+=BOLA*1.3;g.rotation.y=a;cu.userData.i=ta.userData.i=i;arbol.add(g);bolas.push({g,cuerpo,a,emp:0,fase:i*1.7});
});}
function chicas(){const cols=['#b88a35','#8f0f1f','#c9c3b8','#0e5a3d','#c08a6a','#6e1226'],pts=[];
  for(let k=0;k<4000&&pts.length<82;k++){const p=1-Math.sqrt(1-r(0,.95)),a=r(0,TAU),s=r(.055,.09),o=sup(p,a,r(-.03,.035));if(GENTE.some(q=>q.pos.distanceTo(o)<BOLA+s+.06)||pts.some(q=>q.o.distanceTo(o)<.25))continue;pts.push({o,s,c:cols[pts.length%6],mate:pts.length%3==0});}
  for(const mate of[true,false]){const l=pts.filter(p=>p.mate==mate),b=new THREE.InstancedMesh(new THREE.SphereGeometry(1,LIG?18:32,LIG?12:24),Fisico({metalness:mate?.75:1,roughness:mate?.42:.07,clearcoat:mate?0:1,clearcoatRoughness:.04,envMapIntensity:1.15}),l.length),t=new THREE.InstancedMesh(tapa,metal,l.length);
    l.forEach((p,i)=>{M.compose(p.o,Q.identity(),V(p.s,p.s,p.s));b.setMatrixAt(i,M);t.setMatrixAt(i,M);b.setColorAt(i,C(p.c));});b.castShadow=b.receiveShadow=true;b.frustumCulled=t.frustumCulled=false;arbol.add(b,t);}}

/* ---------- guirnalda dorada y luces en espiral ---------- */
const espiral=(t,fase=0,fuera=0,vueltas=5.5)=>{const p=.015+.9*Math.pow(t,.86),a=t*vueltas*TAU+fase,o=sup(p,a,fuera);o.y-=.045*Math.pow(Math.sin(a*2.5),2);return o;};
let tubo;
{const n=LIG?1500:3000,pos=[];for(let i=0;i<(LIG?14:26);i++){const a=r(0,TAU),b=r(-.9,.9),d=V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)),l=V(-Math.sin(a),r(-.6,.6),Math.cos(a)).multiplyScalar(.075),f=d.clone().multiplyScalar(r(.65,1));pos.push(...l.clone().negate(),...l,...f);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
 oro=new THREE.InstancedMesh(geo,LIG?new THREE.MeshBasicMaterial({side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({color:'#d9a640',metalness:1,roughness:.27,side:THREE.DoubleSide,envMapIntensity:1.3}),n);
 for(let i=0;i<n;i++){const t=1-Math.sqrt(1-i/n*.985),s=r(.034,.05);M.compose(espiral(t,0,.035),Q.setFromEuler(new THREE.Euler(r(0,6),r(0,6),r(0,6))),V(s,s,s));oro.setMatrixAt(i,M);if(LIG)oro.setColorAt(i,C(['#7a4c0e','#c48a24','#f2c04e','#ffe9a0'][R()*4|0]));}
 oro.castShadow=true;oro.frustumCulled=false;arbol.add(oro);
 class Curva extends THREE.Curve{getPoint(t){return espiral(t*.99,0,.035);}}
 tubo=new THREE.Mesh(new THREE.TubeGeometry(new Curva(),500,.055,5),new THREE.MeshBasicMaterial({visible:false}));arbol.add(tubo);}
const NL=LIG?260:380,focos=new THREE.InstancedMesh(new THREE.SphereGeometry(1,LIG?6:10,LIG?4:8),new THREE.MeshBasicMaterial(),NL),datos=[];
for(let i=0;i<NL;i++){const t=1-Math.sqrt(1-(i+.5)/NL*.98),o=espiral(t,2.4,r(-.05,.04),9);o.y+=r(-.04,.04);M.compose(o,Q.setFromEuler(new THREE.Euler(r(-.6,.6),0,r(-.6,.6))),V(.0125,.02,.0125));focos.setMatrixAt(i,M);focos.setColorAt(i,C('#000'));datos.push({y:o.y,a:Math.atan2(o.x,o.z),f:r(0,6.3),v:r(1.5,4)});}
focos.frustumCulled=false;arbol.add(focos);
// en la versión ligera el brillo son manchitas de luz (sin efectos de pantalla completa)
const mancha=LIG&&textura(lienzo(64,64,g=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.16,'rgba(255,255,255,.5)');k.addColorStop(.45,'rgba(255,255,255,.13)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,64,64);}));
const halos=LIG?new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.95,map:mancha,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})):null;
if(LIG){const p=[];for(let i=0;i<NL;i++){focos.getMatrixAt(i,M);const v=V().setFromMatrixPosition(M),q=Math.hypot(v.x,v.z);p.push(v.x*(1+.07/q),v.y,v.z*(1+.07/q));}halos.geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));halos.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(NL*3),3));halos.frustumCulled=false;arbol.add(halos);}
const ambiente=LIG?new THREE.HemisphereLight('#ffa244','#3a1a0c',0):null;if(LIG){esc.add(ambiente);
  const som=new THREE.Mesh(new THREE.CircleGeometry(1.75,40),new THREE.MeshBasicMaterial({color:'#000',transparent:true,depthWrite:false,alphaMap:textura(lienzo(128,128,g=>{const k=g.createRadialGradient(64,64,8,64,64,64);k.addColorStop(0,'#aaa');k.addColorStop(.6,'#555');k.addColorStop(1,'#000');g.fillStyle=k;g.fillRect(0,0,128,128);}),false)}));som.rotation.x=-Math.PI/2;som.position.y=.03;esc.add(som);}
const internas=(LIG?[]:[[.35,1.05,.95],[2.45,1.15,.95],[4.5,1.05,.95],[1.3,2,.68],[4.2,2.1,.64]]).map(([a,y,q])=>{const l=new THREE.PointLight('#ffb05a',0,2.2,1.7);l.position.set(Math.sin(a)*q,y,Math.cos(a)*q);arbol.add(l);return l;});

/* ---------- estrella ---------- */
const estrella=(()=>{const pos=[],n=5,E=.3,p=k=>{const a=Math.PI/2+k*Math.PI/n,q=k%2?E*.42:E;return[Math.cos(a)*q,Math.sin(a)*q,0];};
  for(const s of[1,-1])for(let i=0;i<n*2;i++){const a=p(i),b=p(i+1),c=[0,0,s*.085];s>0?pos.push(...a,...b,...c):pos.push(...b,...a,...c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,Fisico({color:'#e2aa3c',metalness:1,roughness:.2,clearcoat:.6,emissive:'#ff9d2e',emissiveIntensity:0}));m.position.y=BASE+ALTO+.3;m.castShadow=true;arbol.add(m);return m;})();
const brillo=LIG?new THREE.Sprite(new THREE.SpriteMaterial({map:mancha,color:'#ffb347',blending:THREE.AdditiveBlending,transparent:true,opacity:0,depthWrite:false,fog:false})):new THREE.PointLight('#ffc26b',0,3,1.6);brillo.position.y=BASE+ALTO+.3;arbol.add(brillo);if(LIG)brillo.scale.setScalar(1.5);

/* ---------- regalos ---------- */
function copo(g,q){for(let k=0;k<6;k++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-q);g.moveTo(0,-q*.56);g.lineTo(q*.28,-q*.84);g.moveTo(0,-q*.56);g.lineTo(-q*.28,-q*.84);g.stroke();}}
function regalo(x,z,w,h,d,gi,papel,cinta,tipo){
  const t=textura(lienzo(512,512,(g,q)=>{g.fillStyle=papel[0];g.fillRect(0,0,q,q);g.fillStyle=g.strokeStyle=papel[1];
    if(tipo==0)for(let i=-8;i<16;i++){g.save();g.translate(i*64,0);g.transform(1,0,.5,1,0,0);g.fillRect(0,0,14,q);g.restore();}
    else if(tipo==1)for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(i*64+(j%2)*32+16,j*64+32,8,0,7);g.fill();}
    else{g.lineWidth=5;for(let i=0;i<5;i++)for(let j=0;j<5;j++){g.save();g.translate(i*102+50,j*102+50);copo(g,32);g.restore();}}}));
  const g=new THREE.Group(),pa=Fisico({map:t,roughness:.5,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:.8}),ci=Fisico({color:cinta,roughness:.36,sheen:1,sheenColor:C(cinta),side:THREE.DoubleSide});
  const caja=(a,b,c,m,y)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);k.position.y=y;k.castShadow=k.receiveShadow=true;g.add(k);};
  caja(w,h,d,pa,h/2);caja(.065,h+.008,d+.008,ci,h/2+.002);caja(w+.008,h+.008,.065,ci,h/2+.002);
  const cur=new THREE.CatmullRomCurve3([V(0,0,0),V(.07,.085,0),V(.15,.075,0),V(.145,.02,0),V(.06,.008,0),V(0,0,0)]),P=[],ix=[],n=28;
  for(let j=0;j<=n;j++){const q=cur.getPoint(j/n),an=.026*(.35+Math.sin(j/n*Math.PI));P.push(q.x,q.y,-an,q.x,q.y,an);if(j<n){const k=j*2;ix.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setIndex(ix);ge.computeVertexNormals();
  for(let i=0;i<6;i++){const k=new THREE.Mesh(ge,ci);k.position.y=h+.004;k.rotation.y=i/6*TAU+.3;k.castShadow=true;g.add(k);}
  const nudo=new THREE.Mesh(new THREE.SphereGeometry(.028,16,12),ci);nudo.position.y=h+.025;g.add(nudo);
  g.position.set(x,.026,z);g.rotation.y=gi;esc.add(g);}
regalo(-.86,.62,.5,.36,.4,.35,['#0f4a3c','#c79a3e'],'#c99a35',2);regalo(-.42,1.02,.34,.2,.3,-.25,['#d9c9a6','#8a1526'],'#8a1526',1);
regalo(.84,.66,.46,.42,.42,-.4,['#7c1020','#a4283a'],'#e0cfa4',0);regalo(.4,1.06,.36,.17,.26,.2,['#16294a','#b9c3d4'],'#b9bec8',2);regalo(-1.2,.05,.3,.5,.3,.1,['#a87a26','#c99d47'],'#6f1020',0);

/* ---------- Indira cantando de fondo ---------- */
const indi=new THREE.Group(),carga=new THREE.TextureLoader(),bocas=[FOTOS['indira-sonrie.png'],FOTOS['indira-canta.png']].map(u=>{const t=carga.load(u);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;});
const retrato=new THREE.Mesh(new THREE.PlaneGeometry(1024/1290,1),new THREE.MeshBasicMaterial({map:bocas[0],transparent:true,fog:false}));retrato.geometry.translate(0,.5,0);indi.add(retrato);esc.add(indi);
const mesa=new THREE.Group();esc.add(mesa);
{const mad=Fisico({color:'#4a2412',roughness:.45,clearcoat:.4,clearcoatRoughness:.3}),pon=(g,m,x,y,z)=>{const k=new THREE.Mesh(g,m);k.position.set(x,y,z);k.castShadow=k.receiveShadow=true;mesa.add(k);return k;};
 pon(new THREE.BoxGeometry(2.9,.07,.8),mad,0,.93,0);pon(new THREE.BoxGeometry(2.7,.16,.68),mad,0,.82,0);for(const x of[-1.3,1.3])for(const z of[-.3,.3])pon(new THREE.CylinderGeometry(.05,.035,.82,14),mad,x,.41,z);
 const tela=new THREE.MeshStandardMaterial({color:'#8d1226',roughness:.95}),fil=new THREE.MeshStandardMaterial({color:'#d8b45a',roughness:.6});pon(new THREE.BoxGeometry(1.5,.012,.82),tela,0,.972,0);pon(new THREE.BoxGeometry(1.5,.34,.012),tela,0,.806,.41);pon(new THREE.BoxGeometry(1.5,.025,.016),fil,0,.665,.412);
 // panetón
 const loza=Fisico({color:'#efe6d6',roughness:.2,clearcoat:1}),papel=new THREE.MeshStandardMaterial({color:'#5d3016',roughness:.9}),pan=new THREE.MeshStandardMaterial({color:'#a65a1e',roughness:.7}),pasa=new THREE.MeshStandardMaterial({color:'#2a0f0a',roughness:.5}),fruta=new THREE.MeshStandardMaterial({color:'#b3202a',roughness:.35});
 pon(new THREE.CylinderGeometry(.27,.2,.025,40),loza,.5,.99,.1);pon(new THREE.CylinderGeometry(.175,.165,.17,40),papel,.5,1.085,.1);const dom=pon(new THREE.SphereGeometry(.2,40,20,0,TAU,0,Math.PI/2),pan,.5,1.165,.1);dom.scale.y=.72;
 for(let i=0;i<22;i++){const a=r(0,TAU),b=r(.1,1.3);pon(new THREE.SphereGeometry(r(.011,.018),8,6),i%3?pasa:fruta,.5+Math.cos(a)*Math.sin(b)*.198,1.165+Math.cos(b)*.143,.1+Math.sin(a)*Math.sin(b)*.198);}
 // chocolate caliente
 const taza=Fisico({color:'#b01a2e',roughness:.22,clearcoat:1,side:THREE.DoubleSide});pon(new THREE.CylinderGeometry(.095,.08,.17,32,1,true),taza,-.25,1.065,.16);pon(new THREE.CylinderGeometry(.09,.09,.01,32),new THREE.MeshStandardMaterial({color:'#3a1a0c',roughness:.25}),-.25,1.13,.16);const asa=pon(new THREE.TorusGeometry(.05,.013,10,24),taza,-.355,1.065,.16);asa.scale.y=1.15;
 for(const[x,z]of[[-.28,.14],[-.22,.19],[-.24,.12]])pon(new THREE.SphereGeometry(.022,12,8),loza,x,1.145,z);}
let indiEsc=1,proxBoca=0,boca=0;
function ubicarIndi(asp){const ancha=asp>1.3;mesa.visible=ancha;if(ancha){const x=Math.min(2.8,asp*2.5-1.35);indi.position.set(x,.72,-.95);mesa.position.set(x,0,-.35);indiEsc=3.45;}else{indi.position.set(.98,2.12,-1.2);indiEsc=2.1;}}
function animarIndi(t){if(canta&&t>proxBoca){boca=1-boca;proxBoca=t+(boca?.16+Math.random()*.3:.09+Math.random()*.16);}else if(!canta)boca=0;
  retrato.material.map=bocas[boca];const v=.2+enc*1.02;retrato.material.color.setRGB(v,v*.96,v*.92);
  const c=quieto?0:canta?1:.35;indi.rotation.z=Math.sin(t*2.1)*.016*c;retrato.scale.set(indiEsc,indiEsc*(1+Math.sin(t*4.2)*.004*c),1);}

/* ---------- polvo y confeti ---------- */
const NP=70,polvo=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:NP*3},(_,i)=>i%3==1?r(.2,3.8):r(-2.4,2.4)),3)),new THREE.PointsMaterial({color:'#ffcf8a',size:.014,transparent:true,opacity:0,depthWrite:false}));esc.add(polvo);
const NC=240,conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.05,.03),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,metalness:.8,roughness:.3}),NC);conf.visible=false;conf.frustumCulled=false;let cs=[];esc.add(conf);
for(let i=0;i<NC;i++)conf.setColorAt(i,C(['#e0ac45','#b3152c','#d8d2c6','#157a62'][i%4]));
function festejo(){cs=Array.from({length:NC},()=>({p:V(0,3.6,.2),v:V(Math.random()*3-1.5,Math.random()*1.8+.4,Math.random()*3-1),r:Math.random()*6,w:Math.random()*8+2}));conf.visible=true;}

/* ---------- imagen final ---------- */
const comp=LIG?null:new EffectComposer(ren,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
if(comp){comp.addPass(new RenderPass(esc,cam));comp.addPass(new UnrealBloomPass(new THREE.Vector2(4,4),.42,.45,1.6));comp.addPass(new OutputPass());}
let calidad=Math.min(devicePixelRatio,LIG?2:1.75),cuadros=0,desde=0,paso_=0;
function vigilar(ms){if(!desde||ms-desde>4000){desde=ms;cuadros=0;}cuadros++;if(ms-desde>=2500){if(cuadros/((ms-desde)/1000)<(LIG?26:32)){if(LIG&&paso_<3){paso_++;oro.count=oro.instanceMatrix.count*[1,.7,.5,.4][paso_]|0;hojas.count=hojas.instanceMatrix.count*[1,.85,.7,.6][paso_]|0;if(paso_==2&&calidad>1.5){calidad=1.5;medir();}}else if(calidad>1){calidad=Math.max(1,calidad*.82);medir();}}desde=ms;cuadros=0;}} // baja la resolución si el equipo va lento
function medir(){const w=lona.clientWidth,h=lona.clientHeight;if(!w||!h)return;const px=calidad;ren.setPixelRatio(px);ren.setSize(w,h,false);if(comp){comp.setPixelRatio(px);comp.setSize(w,h);}cam.aspect=w/h;
  const d=Math.max(8.75,3.05/(2*Math.tan(Math.PI/12)*cam.aspect)+1);cam.position.set(0,2.35,d);cam.lookAt(0,1.84,0);cam.updateProjectionMatrix();
  ubicarIndi(w/h);const f=(w/h)/2,a=Math.min(1,f),b=Math.min(1,1/f);esc.background.repeat.set(a,b);esc.background.offset.set((1-a)/2,(1-b)/2);}
new ResizeObserver(medir).observe(lona);

/* ---------- luces: modos ---------- */
const MODOS=['cálidas','de colores','rojo y verde','ola azul','fiesta'],PAL=['#ff2a1c','#ffb31f','#1fdc4c','#2460ff','#ff2fa8'].map(C),CAL=C('#ffa244'),ROJ=C('#ff1c14'),VER=C('#14e23c'),AZU=C('#2a6bff'),HIE=C('#cfe4ff'),tmp=new THREE.Color();
let modo=0,enc=0,inicio=null;
function pintarLuces(t,e){
  const paso=quieto?0:Math.floor(t*1.1),gira=quieto?0:t*.35;
  for(let i=0;i<NL;i++){const d=datos[i];let k=quieto?1:.78+.22*Math.sin(t*d.v+d.f);
    if(modo==0)tmp.copy(CAL);else if(modo==1)tmp.copy(PAL[i%5]);
    else if(modo==2){tmp.copy(i%2?ROJ:VER);if(!quieto)k=(paso+i)%2?1:.06;}
    else if(modo==3){const w=quieto?.5:.5+.5*Math.sin(d.y*5-t*3.2);tmp.copy(AZU).lerp(HIE,w*w*.7);k=.25+w;}
    else{tmp.setHSL(((d.a/TAU+d.y*.35+gira)%1+1)%1,1,.5);k=quieto?1:.5+.7*Math.max(0,Math.sin(t*7+d.f));}
    const pr=inicio===null?0:quieto?1:THREE.MathUtils.clamp((e-(d.y-.4)/3*2.3)*4,0,1);focos.setColorAt(i,tmp.multiplyScalar(.06+pr*k*5.5));if(LIG)halos.geometry.attributes.color.setXYZ(i,tmp.r*.2*pr,tmp.g*.2*pr,tmp.b*.2*pr);}
  focos.instanceColor.needsUpdate=true;
  if(LIG){halos.geometry.attributes.color.needsUpdate=true;const l=ambiente.color;if(modo==0)l.copy(CAL);else if(modo==1)l.copy(PAL[1]).lerp(PAL[4],.35);else if(modo==2)l.copy(paso%2?VER:ROJ);else if(modo==3)l.copy(AZU).lerp(HIE,.3);else l.setHSL(gira%1,.9,.55);ambiente.intensity=.15+enc*1.3;hojas.material.color.setRGB(1,1,1).lerp(l,modo==0?.4:.5).multiplyScalar(.3+enc*(modo==3?3.4:2.3));oro.material.color.setScalar(.25+enc*1.1);}
  internas.forEach((l,i)=>{if(modo==0)l.color.copy(CAL);else if(modo==1)l.color.copy(PAL[i]);else if(modo==2)l.color.copy((i+paso)%2?ROJ:VER);else if(modo==3)l.color.copy(AZU);else l.color.setHSL((gira+i*.2)%1,1,.5);l.intensity=enc*(modo==0?.75:modo==3?2.6:1.5);});
}
function cambiarLuces(){modo=(modo+1)%MODOS.length;$('cambiar').textContent='Luces: '+MODOS[modo];campana(1174);}
$('cambiar').onclick=cambiarLuces;

/* ---------- girar y tocar ---------- */
const T=$('tarjeta');
let vel=0,meta=null,arr=null,ocio=0,sobre=-1,turno=0;const rayo=new THREE.Raycaster(),raton=new THREE.Vector2();
const tapon=new THREE.Mesh(new THREE.ConeGeometry(1.06,ALTO*1.02,32),new THREE.MeshBasicMaterial({visible:false}));tapon.position.y=BASE+ALTO*.43;arbol.add(tapon); // evita tocar lo que está detrás del árbol
function que(e){const q=lona.getBoundingClientRect();raton.set((e.clientX-q.left)/q.width*2-1,1-(e.clientY-q.top)/q.height*2);rayo.setFromCamera(raton,cam);
  const h=rayo.intersectObjects([...bolas.flatMap(b=>b.cuerpo.children),tubo,estrella,tapon,retrato],false)[0];if(!h||h.object===tapon)return null;if(h.object===retrato)return Math.abs(h.uv.x-.5)<.33&&h.uv.y<.85?GENTE.findIndex(p=>p.n=='Indi'):null;if(h.object===tubo)return'guirnalda';if(h.object===estrella)return'estrella';return h.object.userData.i;}
lona.onpointerdown=e=>{arr={x:e.clientX,x0:e.clientX,y0:e.clientY};meta=null;vel=0;turno++;lona.setPointerCapture(e.pointerId);lona.classList.add('gira');};
lona.onpointermove=e=>{if(arr){const d=(e.clientX-arr.x)*.0075;arr.x=e.clientX;arbol.rotation.y+=d;vel=THREE.MathUtils.clamp(d*60,-5,5);ocio=0;}
  else{const q=inicio===null?null:que(e);lona.classList.toggle('toca',q!==null);const i=typeof q=='number'?q:-1;if(i!=sobre&&i>=0)bolas[i].emp=1;sobre=i;}};
lona.onpointercancel=()=>{arr=null;lona.classList.remove('gira');};
lona.onpointerup=e=>{const a=arr;arr=null;lona.classList.remove('gira');if(!a||inicio===null||Math.hypot(e.clientX-a.x0,e.clientY-a.y0)>7)return;vel=0;const q=que(e);if(q==='guirnalda')alAzar();else if(q==='estrella')cambiarLuces();else if(q!==null)irA(q);};
function irA(i){const n=++turno;ocio=0;vel=0;bolas[i].emp=1;const d=THREE.MathUtils.euclideanModulo(-bolas[i].a-arbol.rotation.y+Math.PI,TAU)-Math.PI;meta=arbol.rotation.y+d;
  if(quieto){arbol.rotation.y=meta;meta=null;}setTimeout(()=>n==turno&&abrir(i),quieto?0:450+Math.abs(d)*260);}

/* ---------- animación ---------- */
let antes=performance.now(),pausado=0;
function cuadro(ms){
  const dt=Math.max(0,Math.min(.05,(ms-antes)/1000));antes=ms;const t=ms/1000,e=inicio===null?0:t-inicio;
  enc+=((inicio===null?0:1)-enc)*Math.min(1,dt*1.3);ocio+=dt;
  if(meta!==null){arbol.rotation.y+=(meta-arbol.rotation.y)*Math.min(1,dt*6);if(Math.abs(meta-arbol.rotation.y)<.002)meta=null;}
  else if(!arr){arbol.rotation.y+=vel*dt;if(!quieto&&inicio!==null&&ocio>3&&!T.open)vel+=(.16-vel)*Math.min(1,dt);else vel*=Math.exp(-dt*2.2);}
  foco.intensity=LIG?.35+enc*1.75:24+enc*95;contra.intensity=.15+enc*.9;esc.environmentIntensity=.16+enc*.66;esc.backgroundIntensity=.22+enc*.6;
  estrella.material.emissiveIntensity=enc*1.1;if(LIG)brillo.material.opacity=enc*.6;else brillo.intensity=enc*2.2;polvo.material.opacity=enc*.55;
  pintarLuces(t,e);animarIndi(t);
  bolas.forEach(b=>{b.emp*=Math.exp(-dt*1.1);b.g.children[0].position.x=0;b.giro=quieto?0:Math.sin(t*1.1+b.fase)*.018+Math.sin(t*6.5)*b.emp*.2;b.cuerpo.rotation.z=b.giro;b.cuerpo.position.set(Math.sin(b.giro)*BOLA*1.3,-Math.cos(b.giro)*BOLA*1.3,0);});
  if(!quieto){const p=polvo.geometry.attributes.position;for(let i=0;i<NP;i++){let y=p.getY(i)-dt*.05;if(y<.1)y=3.9;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t*.5+i)*.0006);}p.needsUpdate=true;}
  if(conf.visible&&cs.length){let vivo=false;cs.forEach((c,i)=>{c.v.y-=dt*1.7;c.v.multiplyScalar(1-dt*.7);c.p.addScaledVector(c.v,dt);const suelo=c.p.y<=.04;if(suelo){c.p.y=.04;c.v.set(0,0,0);}else{vivo=true;c.r+=c.w*dt;}M.compose(c.p,Q.setFromEuler(new THREE.Euler(suelo?Math.PI/2:c.r,suelo?0:c.r*.7,c.w)),V(1,1,1));conf.setMatrixAt(i,M);});conf.instanceMatrix.needsUpdate=true;if(!vivo){cs=[];setTimeout(()=>conf.visible=false,6000);}}
  if(T.open&&LIG&&ms-pausado<400){requestAnimationFrame(cuadro);return;}pausado=ms;
  vigilar(ms);comp?comp.render(dt):ren.render(esc,cam);requestAnimationFrame(cuadro);
}

/* ---------- tarjeta ---------- */
const vistas=new Set();let actual=0,festejado=false;
GENTE.forEach((p,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=p.n;b.onclick=()=>irA(i);li.append(b);$('nombres').append(li);p.b=b;new Image().src=FOTOS[p.f];});
function contar(){$('cuenta').textContent=vistas.size==GENTE.length?'¡Ya conoces a todo el grupo!':`${vistas.size} de ${GENTE.length} abiertas`;}contar();
function abrir(i){actual=(i+GENTE.length)%GENTE.length;const p=GENTE[actual];$('tNombre').textContent=p.n;$('tFoto').src=FOTOS[p.f];$('tFoto').alt='Captura de WhatsApp. '+p.t;$('tTexto').textContent=p.m||'';T.scrollTop=0;$('tNum').textContent=`${actual+1} de ${GENTE.length}`;
  vistas.add(actual);p.b.classList.add('vista');contar();campana([784,880,988,1047,1175,1319,1397,1568][actual%8]);if(!T.open)T.showModal();}
function alAzar(){let q=GENTE.map((_,i)=>i).filter(i=>!vistas.has(i));if(!q.length)q=GENTE.map((_,i)=>i);irA(q[Math.random()*q.length|0]);}
T.addEventListener('close',()=>{ocio=0;if(vistas.size==GENTE.length&&!festejado){festejado=true;if(!quieto)festejo();}});
$('cerrar').onclick=()=>T.close();$('antes').onclick=()=>abrir(actual-1);$('despues').onclick=()=>abrir(actual+1);
T.addEventListener('keydown',e=>{if(e.key=='ArrowRight')abrir(actual+1);if(e.key=='ArrowLeft')abrir(actual-1);});
if(!('closedBy' in HTMLDialogElement.prototype))T.addEventListener('click',e=>{if(e.target!==T)return;const q=T.getBoundingClientRect();if(e.clientX<q.left||e.clientX>q.right||e.clientY<q.top||e.clientY>q.bottom)T.close();});

/* ---------- sonido ---------- */
let audio;function campana(f){if(audio?.state!='running')return;const t=audio.currentTime;[[1,.09],[2.76,.035],[5.4,.015]].forEach(([m,v])=>{const o=audio.createOscillator(),a=audio.createGain();o.frequency.value=f*m;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+1.3/m**.5);o.connect(a).connect(audio.destination);o.start(t);o.stop(t+1.4);});}
const son=new Audio();son.volume=.6;
let canta=false,quiere=true,bloqueada=false,pista=0,fallas=0;
function rotulo(){$('cancion').textContent=!quiere?'Música apagada':bloqueada?'Toca para que suene':DISCO[pista][1];$('musica').classList.toggle('muda',!quiere||bloqueada);$('musica').setAttribute('aria-pressed',quiere&&!bloqueada);}
async function poner(i){pista=(i+DISCO.length)%DISCO.length;rotulo();try{son.src=await traer(DISCO[pista][0]);}catch{return saltar();}$('musica').hidden=false;tocar();}
function saltar(){if(++fallas<DISCO.length)poner(pista+1);else $('musica').hidden=true;}
function tocar(){if(!quiere||document.hidden||!son.src)return;son.play().catch(e=>{if(e.name=='NotAllowedError'){bloqueada=true;rotulo();}});}
function despertar(){audio??=new AudioContext();if(audio.state!='running')audio.resume();}
son.onplaying=()=>{canta=true;bloqueada=false;fallas=0;despertar();rotulo();};son.onpause=()=>canta=false;son.onended=()=>poner(pista+1);son.onerror=saltar;
/* El navegador no deja sonar nada hasta que la persona toque la página: cualquier toque sirve. */
for(const ev of['pointerup','keydown'])addEventListener(ev,e=>{if(e.target.closest?.('#musica'))return;despertar();if(son.paused)tocar();},true);
$('musica').onclick=()=>{despertar();if(canta){quiere=false;son.pause();}else{quiere=true;tocar();}rotulo();};
document.addEventListener('visibilitychange',()=>document.hidden?son.pause():tocar());

/* ---------- arranque ---------- */
await Promise.race([document.fonts.load('700 100px "Oleo Script"'),new Promise(q=>setTimeout(q,3000))]).catch(()=>{});
inicio=performance.now()/1000-10;enc=1;vel=quieto?0:.16;ocio=4; // entra ya prendido y girando
armarBolas();chicas();medir();requestAnimationFrame(cuadro);
if(!LIG&&!/[?&]completo/.test(location.search)){ // si el equipo no puede con la versión completa, se pasa solo a la ligera antes de empezar
  const t=await new Promise(q=>{let n=0,t0;const f=x=>{if(++n==4)t0=x;if(n>4&&(n==24||x-t0>1500))q((x-t0)/(n-4));else requestAnimationFrame(f);};requestAnimationFrame(f);setTimeout(q,5000,999);});
  if(t>36&&!document.hidden){try{sessionStorage.setItem('ligero','1');location.reload();await new Promise(()=>{});}catch{}}}
$('cargando').remove();poner(0);
window.arbolito={esc,ren,comp,focos,arbol,bolas,cam,estado:()=>({modo,LIG,calidad,paso_,hojas:hojas.count,tri:ren.info.render.triangles,llamadas:ren.info.render.calls,giro:arbol.rotation.y,pista,canta,quiere,bloqueada,cancion:DISCO[pista][1],segundo:son.currentTime})};
