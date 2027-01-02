/* ADDIE: one continuous, cumulative 3D course assembly.
   Geometry is authored locally, so there are no GLB or remote image requests. */
import * as THREE from '../assets/three/three.module.min.js';

const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth = x=>{x=clamp(x);return x*x*(3-2*x)};
const mix = THREE.MathUtils.lerp;

export function createAddieStudio(stage,initial=0,{onReady,onFailure}={}){
  const host=stage.querySelector('.addie-render');
  if(!host)return null;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
  host.append(renderer.domElement);

  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1,.1,50);
  const env=new THREE.Scene();
  env.background=new THREE.Color(0x102e39);
  function softbox(x,y,z,color,w,h){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
    mesh.position.set(x,y,z);mesh.lookAt(0,0,0);env.add(mesh);
  }
  softbox(-4,6,4,0xffffff,5,3);
  softbox(4,3,-3,0xb2f6ff,4,5);
  softbox(-4,1,-5,0xffae92,2,5);
  softbox(0,5,-4,0xffffff,5,2);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const reflection=pmrem.fromScene(env,.035);
  scene.environment=reflection.texture;
  pmrem.dispose();
  env.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});

  scene.add(new THREE.HemisphereLight(0xe3faff,0x24434d,2.0));
  function light(color,intensity,x,y,z){
    const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
  }
  light(0xfff2df,3.0,-4,7,5);
  light(0x76e7f9,3.2,4,3,-4);
  light(0xff9c79,2.2,-4,1,-3);
  light(0xffffff,.5,0,3,8);
  const materials=new Set(),geometries=new Set(),textures=new Set();
  function physical(color,metalness=.25,roughness=.23,other={}){
    const m=new THREE.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:1,clearcoatRoughness:.13,envMapIntensity:1.1,...other});materials.add(m);return m;
  }
  const ivory=physical(0xf9f3e9,.1,.24);
  const teal=physical(0x086771,.7,.2);
  const deep=physical(0x082d40,.55,.23);
  const coral=physical(0xff8c70,.38,.23);
  const gold=physical(0xc8956e,.82,.22);
  const glass=physical(0x28b6ba,.22,.12,{transparent:true,opacity:.59,depthWrite:false});
  const glassEdge=physical(0x5ee9e1,.66,.15);
  const ink=physical(0x173e4b,.25,.28);
  const white=physical(0xffffff,.07,.25);
  function mesh(g,m,p,x=0,y=0,z=0){
    geometries.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;
  }
  // A rounded, bevelled rectangle extruded in the local Z direction.
  function rounded(w,h,r,d,b=.04){
    const s=new THREE.Shape(),x=-w/2,y=-h/2;
    s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
    const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSegments:3,steps:1,bevelSize:b,bevelThickness:b,curveSegments:8});
    g.translate(0,0,-d/2);return g;
  }
  function slab(p,w,depth,h,r,m,x=0,y=0,z=0){
    const o=mesh(rounded(w,depth,r,h,.035),m,p,x,y,z);o.rotation.x=-Math.PI/2;return o;
  }
  function panel(p,w,h,d,r,m,x=0,y=0,z=0){
    return mesh(rounded(w,h,r,d,.025),m,p,x,y,z);
  }
  function sphere(p,r,m,x,y,z){return mesh(new THREE.SphereGeometry(r,20,12),m,p,x,y,z)}
  function rod(p,r,h,m,x,y,z){return mesh(new THREE.CylinderGeometry(r,r,h,24),m,p,x,y,z)}
  function ring(p,r,t,m,y){const o=mesh(new THREE.TorusGeometry(r,t,12,96),m,p,0,y,0);o.rotation.x=Math.PI/2;return o}
  function pill(p,x,y,z,w,m){return slab(p,w,.055,.018,.025,m,x,y,z)}
  function tick(p,x,y,z,s=1){
    const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
    const a=slab(g,.15,.055,.026,.02,white,-.05,0,0);a.rotation.y=-.75;
    const b=slab(g,.25,.055,.026,.02,white,.063,0,-.042);b.rotation.y=.76;return g;
  }
  function plate(p,m,edge,w=2.52,d=1.68){
    slab(p,w,d,.12,.23,m);
    if(edge){
      const outline=new THREE.Shape(),x=-w/2,z=-d/2,r=.23;
      outline.moveTo(x+r,z);outline.lineTo(x+w-r,z);outline.quadraticCurveTo(x+w,z,x+w,z+r);
      outline.lineTo(x+w,z+d-r);outline.quadraticCurveTo(x+w,z+d,x+w-r,z+d);
      outline.lineTo(x+r,z+d);outline.quadraticCurveTo(x,z+d,x,z+d-r);outline.lineTo(x,z+r);outline.quadraticCurveTo(x,z,x+r,z);
      const pts=outline.getPoints(12).map(v=>new THREE.Vector3(v.x,0,v.y));
      if(pts[0].distanceTo(pts[pts.length-1])<.001)pts.pop();
      const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');
      mesh(new THREE.TubeGeometry(curve,96,.014,8,true),edge,p,0,-.067,0);
      mesh(new THREE.TubeGeometry(curve,96,.010,8,true),edge,p,0,.067,0);
    }
    for(const x of [-w*.37,w*.37])for(const z of [-d*.35,d*.35])rod(p,.035,.29,gold,x,-.25,z);
  }
  const sculpture=new THREE.Group();scene.add(sculpture);
  const pieces=Array.from({length:5},()=>{const g=new THREE.Group();sculpture.add(g);return g});
  // A — the brief and identified needs.
  const a=pieces[0];
  rod(a,1.38,.18,teal,0,-.04,0);rod(a,1.365,.13,glass,0,.065,0);
  ring(a,1.38,.018,glassEdge,.13);ring(a,1.28,.012,coral,-.13);
  const brief=new THREE.Group();brief.rotation.y=-.12;brief.position.set(-.24,.23,0);a.add(brief);
  slab(brief,.91,.73,.06,.07,ivory);
  for(let i=0;i<3;i++)pill(brief,-.035,.065,-.19+i*.16,.62-i*.075,ink);
  rod(a,.22,.085,coral,.74,.24,.26);tick(a,.74,.3,.26,.85);
  // D — storyboard and learning route.
  const d=pieces[1];plate(d,glass,glassEdge);
  for(let i=0;i<3;i++){
    const x=-.72+i*.68;
    slab(d,.52,.63,.055,.075,ivory,x,.15,-.09);
    slab(d,.30,.13,.022,.04,i===1?coral:teal,x,.205,-.25);
    pill(d,x,.205,-.035,.35,ink);pill(d,x,.205,.095,.26,ink);
  }
  sphere(d,.095,coral,.99,.18,.56);
  // D — multimedia and interactive production.
  const m=pieces[2];plate(m,ivory,null);
  slab(m,1.06,.80,.075,.10,deep,-.44,.17,0);
  const play=new THREE.Shape();play.moveTo(-.13,-.17);play.lineTo(.21,0);play.lineTo(-.13,.17);play.closePath();
  const triangle=mesh(new THREE.ExtrudeGeometry(play,{depth:.035,bevelEnabled:true,bevelSize:.02,bevelThickness:.013,bevelSegments:2,steps:1}),coral,m,-.44,.245,0);triangle.rotation.x=-Math.PI/2;
  for(let i=0;i<5;i++)slab(m,.068,.13+(i%3)*.14,.045,.018,i===2?coral:teal,.36+i*.12,.16,.04);
  // I — deployment: course package, connected to its learning platform.
  const i=pieces[3];plate(i,glass,glassEdge);
  slab(i,1.15,.69,.075,.11,deep,-.25,.17,-.03);
  slab(i,.89,.46,.035,.06,teal,-.25,.23,-.03);
  for(let k=0;k<3;k++)pill(i,-.25,.265,-.19+k*.15,.64,k===0?coral:ivory);
  rod(i,.19,.08,coral,.77,.17,.25);tick(i,.77,.23,.25,.65);
  // E — final evaluated course: a readable, upright digital course display.
  const e=pieces[4];plate(e,ivory,null);
  const screenGroup=new THREE.Group();screenGroup.position.set(0,.19,-.46);e.add(screenGroup);
  screenGroup.rotation.x=-.12;
  panel(screenGroup,2.04,1.08,.125,.12,teal,0,.60,0);
  panel(screenGroup,1.92,.96,.028,.08,deep,0,.60,.09);
  const screenCanvas=document.createElement('canvas');screenCanvas.width=768;screenCanvas.height=384;
  const ctx=screenCanvas.getContext('2d');
  ctx.fillStyle='#e9f5f3';ctx.fillRect(0,0,768,384);
  ctx.fillStyle='#073447';ctx.fillRect(0,0,768,54);ctx.fillRect(0,54,183,330);
  ctx.fillStyle='#ffffff';ctx.font='bold 23px Arial';ctx.fillText('vircoon',26,35);
  ctx.font='bold 16px Arial';ctx.fillText('CURSO DIGITAL',221,34);
  ctx.fillStyle='#96d6cb';ctx.font='bold 17px Arial';ctx.fillText('LECCIONES',19,92);
  const rows=['Introducción','Contenido','Práctica','Evaluación'];
  rows.forEach((label,n)=>{ctx.fillStyle=n===2?'#ffab92':'#214d5c';ctx.fillRect(12,109+n*53,159,41);ctx.fillStyle=n===2?'#173444':'#e4f4f3';ctx.font='16px Arial';ctx.fillText(label,22,136+n*53);});
  ctx.fillStyle='#0d3949';ctx.font='bold 27px Arial';ctx.fillText('Aprende haciendo',210,99);
  ctx.fillStyle='#0b4053';ctx.fillRect(210,119,332,151);
  ctx.fillStyle='#ff977c';ctx.beginPath();ctx.moveTo(354,163);ctx.lineTo(410,194);ctx.lineTo(354,225);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillRect(558,119,188,151);
  ctx.fillStyle='#134356';ctx.font='bold 17px Arial';ctx.fillText('Tu avance',574,149);
  ctx.fillStyle='#9cded0';ctx.fillRect(574,168,154,12);ctx.fillStyle='#ed8c70';ctx.fillRect(574,168,123,12);
  ctx.font='bold 24px Arial';ctx.fillStyle='#0f4854';ctx.fillText('80 %',574,218);
  ctx.fillStyle='#0f6b69';ctx.fillRect(210,292,536,62);
  ctx.fillStyle='#fff';ctx.font='bold 21px Arial';ctx.fillText('Continuar aprendizaje',231,330);
  const screenTex=new THREE.CanvasTexture(screenCanvas);screenTex.colorSpace=THREE.SRGBColorSpace;screenTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.add(screenTex);
  const screenMaterial=new THREE.MeshBasicMaterial({map:screenTex,toneMapped:false});materials.add(screenMaterial);
  mesh(new THREE.PlaneGeometry(1.80,.90),screenMaterial,screenGroup,0,.60,.118);
  slab(e,1.57,.59,.055,.10,deep,0,.145,.28);
  slab(e,1.32,.27,.018,.05,teal,0,.19,.15);
  rod(e,.20,.075,coral,.98,.17,.51);tick(e,.98,.23,.51,.7);
  // A small neutral display pedestal stays fixed during the complete cycle.
  const pedestal=new THREE.Group();scene.add(pedestal);pedestal.position.y=-1.75;
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
  const sc=shadowCanvas.getContext('2d'),gradient=sc.createRadialGradient(64,64,8,64,64,64);
  gradient.addColorStop(0,'rgba(7,38,50,.49)');gradient.addColorStop(.55,'rgba(8,55,65,.24)');gradient.addColorStop(1,'rgba(8,55,65,0)');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
  const shadowTex=new THREE.CanvasTexture(shadowCanvas);textures.add(shadowTex);
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});materials.add(shadowMat);
  const shadow=mesh(new THREE.PlaneGeometry(4.1,4.1),shadowMat,pedestal);shadow.rotation.x=-Math.PI/2;
  const orbitMat=physical(0x77c8cf,.6,.26,{transparent:true,opacity:.45,depthWrite:false});
  ring(pedestal,1.59,.012,orbitMat,.04);
  for(let k=0;k<5;k++){const p=k*Math.PI*2/5;sphere(pedestal,.035,k===0?coral:glassEdge,Math.cos(p)*1.59,.05,Math.sin(p)*1.59)}
  let selected=initial,progress=0,running=true,visible=true,disposed=false,failed=false,first=false,frame=0,last=0,time=0,px=0,py=0,sx=0,sy=0;
  let explode=0,center=-.15,distance=6.4;
  const activation=pieces.map((_,n)=>n<=initial?1:0);
  const separation=pieces.map((_,n)=>n<=initial?1:0);
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule();
  }
  function theme(){
    const dark=document.documentElement.dataset.vircoonTheme==='dark';
    renderer.toneMappingExposure=dark?1.25:1.13;
    orbitMat.color.setHex(dark?0xa9eff7:0x4f98a4);
    schedule();
  }
  function fail(){
    if(failed||disposed)return;failed=true;cancelAnimationFrame(frame);frame=0;
    stage.classList.remove('has-addie-webgl','has-addie-platform','has-addie-assembly');onFailure?.();
  }
  function schedule(){if(!frame&&!disposed&&!failed&&!document.hidden&&(visible||!first))frame=requestAnimationFrame(render)}
  function render(now){
    frame=0;
    if(disposed||failed||document.hidden||(!visible&&first)||host.clientWidth<2||host.clientHeight<2)return;
    if(running&&last&&now-last<24){schedule();return}
    const dt=last?Math.min((now-last)/1000,.08):.016;last=now;
    if(running)time+=dt;
    const factor=running?1-Math.exp(-dt*4.3):0;
    // Completed course remains intact, then reveals an exploded stack before the cycle starts again.
    const targetExplode=selected===4?smooth((progress-.52)/.24):0;
    explode=mix(explode,targetExplode,running?1-Math.exp(-dt*3.5):0);
    for(let n=0;n<5;n++){
      const goal=n<=selected?1:0;
      activation[n]=mix(activation[n],goal,factor);
      const v=activation[n];
      separation[n]=smooth(v);
      const piece=pieces[n];piece.visible=v>.008;
      const lift=(1-separation[n])*(n===0?.38:1.05);
      const spread=explode*(n-2)*.12;
      piece.position.set((1-separation[n])*(n%2?.65:-.65)+spread,n*.43+explode*n*.14+lift,0);
      piece.rotation.set((1-separation[n])*.17,(1-separation[n])*(n%2?.55:-.55),0);
      piece.scale.setScalar(Math.max(.02,separation[n]));
    }
    // Keep the visible object centered as the structure grows; avoid text and cards.
    const desiredCenter=-(selected*.43+(selected===4?1.0:0)+explode*.52)/2;
    center=mix(center,desiredCenter,running?1-Math.exp(-dt*3.6):0);
    if(running){sx=mix(sx,px,.07);sy=mix(sy,py,.07)}
    sculpture.position.y=center+.045*Math.sin(time*1.15);
    sculpture.rotation.set(sy*.035,-.15+Math.sin(time*.37)*.18+sx*.12,0);
    const targetDistance=selected===4?8.0+explode*.85:6.4+selected*.18;
    const fit=Math.max(1,.98/Math.max(.35,camera.aspect));
    distance=mix(distance,targetDistance,running?1-Math.exp(-dt*3):0);const dist=distance*fit;
    camera.position.set(dist*.46,dist*.37,dist*.84);camera.lookAt(0,.12,0);camera.fov=34;camera.updateProjectionMatrix();
    pedestal.position.y=center-.22;
    try{renderer.render(scene,camera)}catch{fail();return}
    stage.classList.add('has-addie-webgl','has-addie-platform','has-addie-assembly');
    if(!first){first=true;onReady?.()}
    if(running&&visible)schedule();
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  observer?.observe(host);if(!observer)window.addEventListener('resize',resize);
  const themeObserver=typeof MutationObserver==='function'?new MutationObserver(theme):null;
  themeObserver?.observe(document.documentElement,{attributes:true,attributeFilter:['data-vircoon-theme']});
  renderer.domElement.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail()});
  theme();resize();
  return {
    prepare(){return Promise.resolve(!failed&&!disposed)},
    select(n){selected=clamp(n,0,4);progress=0;if(!running){for(let k=0;k<5;k++)activation[k]=k<=selected?1:0;explode=0;center=-(selected*.43+(selected===4?1:0))/2;distance=selected===4?8:6.4+selected*.18;}schedule()},
    setProgress(v){progress=clamp(v);if(running)schedule()},
    pointer(x,y){px=x;py=y;if(running)schedule()},
    setState(on,inView){running=on;visible=inView;last=0;cancelAnimationFrame(frame);frame=0;schedule()},
    dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();themeObserver?.disconnect();window.removeEventListener('resize',resize);stage.classList.remove('has-addie-assembly');geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());reflection.dispose();renderer.dispose();renderer.domElement.remove()}
  };
}
