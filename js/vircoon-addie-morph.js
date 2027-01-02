/* ADDIE: one continuous 3D metamorphosis, from brief to finished course.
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
  // One object persists from beginning to end. Its parts change dimensions,
  // layout, material and orientation, rather than replacing the whole model.
  const sculpture=new THREE.Group();scene.add(sculpture);
  const object=new THREE.Group();sculpture.add(object);
  const bodyMaterial=physical(0xf9f3e9,.15,.23);
  const bezelMaterial=physical(0x0b6671,.72,.18);
  const body=panel(object,1,1,.1,.075,bodyMaterial);
  const bezel=panel(object,1,1,.06,.07,bezelMaterial);
  const faceMaterial=physical(0xf7f5ef,.08,.28);
  const face=panel(object,1,1,.025,.055,faceMaterial);
  const glassMaterial=physical(0x7de1e2,.14,.11,{transparent:true,opacity:0,depthWrite:false});
  const screenGlass=panel(object,1,1,.017,.055,glassMaterial);
  screenGlass.renderOrder=10;
  const items=[];
  // Canvas details are mapped onto the same moving pieces. They reveal the
  // changing purpose of a component (notes -> storyboard -> player -> course).
  function detailCanvas(paint){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
    const ctx=canvas.getContext('2d');
    paint(ctx,512,320);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.add(tex);return tex;
  }
  function line(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function label(ctx,t,x,y,size=28,c='#eaf8f7'){ctx.fillStyle=c;ctx.font='bold '+size+'px Arial';ctx.fillText(t,x,y)}
  function play(ctx,x,y,s=1,c='#ff9d82'){
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-25*s,y-39*s);ctx.lineTo(x+38*s,y);ctx.lineTo(x-25*s,y+39*s);ctx.closePath();ctx.fill()
  }
  const art={
    brief:detailCanvas(c=>{line(c,0,0,512,320,'#0a4b59');line(c,28,27,104,9,'#ffab91');label(c,'BRIEF',28,99,61);label(c,'DE APRENDIZAJE',30,147,31,'#bce8df');line(c,30,180,447,3,'#548794');line(c,30,214,340,17,'#b7ded7');line(c,30,251,273,17,'#77b3b2')}),
    audience:detailCanvas(c=>{line(c,0,0,512,320,'#eaf7f3');label(c,'AUDIENCIA',25,49,30,'#125461');for(let j=0;j<3;j++){let x=89+j*165;c.fillStyle=j===1?'#f29a82':'#23958f';c.beginPath();c.arc(x,126,34,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(x,208,59,49,0,Math.PI,Math.PI*2);c.fill();}line(c,30,265,452,13,'#99c9c2')}),
    gaps:detailCanvas(c=>{line(c,0,0,512,320,'#f4b19d');label(c,'BRECHAS',27,52,32,'#5e342e');line(c,32,263,448,9,'#b96a57');[85,148,190,111].forEach((h,j)=>line(c,62+j*108,257-h,65,h,j===2?'#0e726e':'#ad6858'));}),
    objective:detailCanvas(c=>{line(c,0,0,512,320,'#f6f1e9');label(c,'OBJETIVO',24,52,33,'#174c54');c.strokeStyle='#68b9ad';c.lineWidth=15;for(let r of [35,67]){c.beginPath();c.arc(115,176,r,0,Math.PI*2);c.stroke()}c.fillStyle='#f3977e';c.beginPath();c.arc(115,176,18,0,Math.PI*2);c.fill();line(c,220,121,251,19,'#21948e');line(c,220,164,198,15,'#60918b');line(c,220,207,163,15,'#87ada6')}),
    storyboard:detailCanvas(c=>{line(c,30,24,452,154,'#d2eeeb');line(c,62,50,115,100,'#10818a');line(c,191,72,245,21,'#6cadad');line(c,191,109,190,16,'#91bfbc');line(c,30,207,375,15,'#41727a');line(c,30,243,275,15,'#9ac3c1')}),
    storyboard2:detailCanvas(c=>{line(c,27,24,457,154,'#f7b39f');line(c,54,59,153,83,'#ec8b73');line(c,225,70,218,19,'#b57164');line(c,225,108,172,16,'#c68f80');line(c,30,207,375,15,'#41727a');line(c,30,243,275,15,'#9ac3c1')}),
    storyboard3:detailCanvas(c=>{line(c,30,25,451,152,'#d2eeeb');[0,1,2].forEach((_,i)=>{line(c,53+i*143,52,110,98,i===1?'#e99b82':'#559f9e')});line(c,30,207,370,15,'#41727a');line(c,30,243,260,15,'#9ac3c1')}),
    editor:detailCanvas(c=>{line(c,0,0,512,320,'#092a3e');line(c,18,18,476,225,'#155465');line(c,30,32,450,10,'#6ea3aa');play(c,256,132,1.2);line(c,25,268,462,10,'#507b86');line(c,25,268,214,10,'#ff9d82');line(c,28,291,40,10,'#b4d8d9')}),
    assets:detailCanvas(c=>{label(c,'RECURSOS',25,44,28);for(let k=0;k<3;k++){line(c,30,72+k*74,100,54,k===0?'#ff9a83':'#409b9c');line(c,151,85+k*74,292,13,'#85bfc0');line(c,151,109+k*74,211,10,'#519194')}}),
    tracks:detailCanvas(c=>{line(c,10,5,492,310,'#163f50');[0,1,2].forEach((_,j)=>{line(c,20,30+j*91,472,63,'#234d5e');for(let k=0;k<4;k++)line(c,32+k*112,38+j*91,94-(k%2)*20,47,j===1?'#ef967f':'#4eaeaa')})}),
    menu:detailCanvas(c=>{line(c,0,0,512,320,'#0a4354');label(c,'LECCIONES',24,45,28,'#9fe4d6');['Conceptos','Práctica','Evaluación'].forEach((t,k)=>{line(c,22,66+k*79,468,63,k===1?'#f89a83':'#245e6d');label(c,t,43,107+k*79,31,k===1?'#183d48':'#ebfaf8')})}),
    lesson:detailCanvas(c=>{line(c,0,0,512,320,'#ecf7f4');label(c,'Aprende haciendo',21,40,28,'#0d4151');line(c,20,58,472,190,'#0c384b');play(c,256,148,1.1);line(c,30,224,452,8,'#77a4aa');line(c,30,224,225,8,'#ff9579');line(c,20,264,472,33,'#167f7d');label(c,'Continuar',190,289,22)}),
    quiz:detailCanvas(c=>{line(c,0,0,512,320,'#eff8f6');label(c,'TU AVANCE',24,43,28,'#164e58');line(c,24,73,464,20,'#b9ded8');line(c,24,73,361,20,'#f7947c');label(c,'80 %',24,148,48,'#0b736e');line(c,24,177,464,115,'#c6e7df');label(c,'Práctica',43,227,32,'#11545b');line(c,43,251,370,13,'#70a7a6')}),
    results:detailCanvas(c=>{line(c,0,0,512,320,'#f0f8f3');label(c,'RESULTADOS',24,46,32,'#154651');line(c,38,273,444,4,'#9bbfb6');[73,126,171,222].forEach((h,j)=>{line(c,54+j*109,270-h,66,h,j===3?'#f39478':'#168e83');line(c,54+j*109,270-h,66,7,j===3?'#ffd0bd':'#6bd2bf')});}),
    objectives:detailCanvas(c=>{line(c,0,0,512,320,'#0c5961');label(c,'OBJETIVOS',24,52,33,'#e8fff8');['Comprender','Aplicar','Practicar'].forEach((t,j)=>{let y=80+j*72;line(c,27,y,43,43,'#88d6bc');label(c,'✓',33,y+34,31,'#0b605a');label(c,t,90,y+32,30,'#ecfaf4')})}),
    score:detailCanvas(c=>{line(c,0,0,512,320,'#d9f0e8');label(c,'APRENDIZAJE',25,49,29,'#0a635e');c.lineWidth=22;c.strokeStyle='#a9d1c6';c.beginPath();c.arc(256,184,90,0,2*Math.PI);c.stroke();c.strokeStyle='#118e7d';c.beginPath();c.arc(256,184,90,-Math.PI/2,Math.PI*1.23);c.stroke();label(c,'LOGRADO',154,195,34,'#106d63');}),
    validated:detailCanvas(c=>{line(c,0,0,512,320,'#e9977d');label(c,'✓ CURSO VALIDADO',28,193,43,'#163f48')}),
    complete:detailCanvas(c=>{line(c,0,0,512,320,'#edf9f5');label(c,'REVISIÓN FINAL',24,47,28,'#174c54');line(c,24,73,464,20,'#8bd7c2');label(c,'100 %',24,156,49,'#087169');line(c,24,179,464,112,'#c3e9db');label(c,'✓ Curso validado',44,245,36,'#0c645b')})
  };
  function item(){
    const g=new THREE.Group();object.add(g);
    const mat=physical(0x1c5761,.3,.23);
    const tile=panel(g,1,1,.045,.06,mat);
    const layers=[];
    for(let i=0;i<5;i++){
      const material=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
      materials.add(material);
      const plane=mesh(new THREE.PlaneGeometry(.93,.9),material,g,0,0,.062+i*.0005);
      plane.renderOrder=2+i;plane.visible=false;layers.push(plane);
    }
    const r={g,tile,mat,layers};items.push(r);return r;
  }
  const tile0=item(),tile1=item(),tile2=item(),tile3=item();
  // The same small coral token is the analysis marker, the development
  // control and the final certification check.
  const token=new THREE.Group();object.add(token);
  const tokenDisc=rod(token,.20,.075,coral,0,0,0);tokenDisc.rotation.x=Math.PI/2;
  const check=new THREE.Group();token.add(check);
  const k1=panel(check,.12,.036,.018,.014,white,-.053,-.01,.055);k1.rotation.z=-.70;
  const k2=panel(check,.20,.036,.018,.014,white,.05,.018,.055);k2.rotation.z=.77;

  // Pose format: x, y, width, height, thickness, color, relief depth, rotation.
  // Every stage is a target arrangement for EXACTLY the same four tiles.
  const P=(x,y,w,h,z,color,depth=.12,angle=0)=>({x,y,w,h,z,color,depth,angle});
  const poses=[
    {w:2.22,h:2.12,z:1.37,rx:-.27,ry:-.19,rz:-.08,body:0x0d5962,face:0xf4eee4,bezel:0x29a7a3,glass:.025,token:[.79,-.73,.20,1.03],parts:[
      P(0,.60,1.86,.54,1.12,0x0a5663,.45),P(-.50,-.02,.87,.62,1.08,0xe6f7ef,.52),P(.50,-.02,.87,.62,1.18,0xf4a48b,.56),P(-.15,-.65,1.54,.44,.95,0xfaf3e8,.42)]},
    {w:2.68,h:1.67,z:.88,rx:-.24,ry:-.10,rz:0,body:0x0d676f,face:0xbde7e3,bezel:0x64d7d0,glass:.09,token:[1.07,-.51,.21,.78],parts:[
      P(-.84,.10,.72,.92,.77,0xf7f3e9),P(0,.10,.72,.92,.77,0xf7f3e9),P(.84,.10,.72,.92,.77,0xf7f3e9),P(-.24,-.59,1.59,.08,.4,0x0b7578)]},
    {w:2.82,h:1.80,z:.98,rx:-.08,ry:-.10,rz:0,body:0x0b5965,face:0x123d4b,bezel:0x48c9c7,glass:.07,token:[1.06,-.61,.20,.64],parts:[
      P(-.43,.20,1.57,1.04,.75,0x103a50),P(.80,.20,.74,1.04,.72,0x195665),P(-.46,-.58,1.51,.29,.55,0x18576a),P(.78,-.58,.67,.27,.44,0xf3a08b)]},
    {w:2.88,h:1.83,z:1.15,rx:-.02,ry:-.08,rz:0,body:0x0b4d5c,face:0xddece8,bezel:0x39acae,glass:.06,token:[1.18,-.63,.20,.61],parts:[
      P(.20,.05,1.22,1.24,.45,0xf4f9f6),P(-.95,.05,.67,1.24,.43,0x0b4353),P(1.03,.05,.48,1.24,.44,0xeaf8f0),P(.21,-.68,1.23,.16,.32,0x157c78)]},
    {w:2.65,h:2.08,z:1.34,rx:-.15,ry:.13,rz:.035,body:0x0a5a60,face:0xe1f1e9,bezel:0x44bcb0,glass:.055,token:[1.16,.80,.20,1.04],parts:[
      P(-.48,.22,1.35,1.06,1.04,0xf3f9f3,.6),P(.68,-.30,.79,.64,1.05,0x0c5961,.45),P(.68,.47,.79,.75,1.20,0xc5e9d9,.57),P(-.42,-.65,1.43,.32,.85,0xe9977d,.38)]}
  ];
  const maps=[
    [art.brief,art.audience,art.gaps,art.objective],
    [art.storyboard,art.storyboard2,art.storyboard3,null],
    [art.editor,art.assets,art.tracks,null],
    [art.lesson,art.menu,art.quiz,null],
    [art.results,art.objectives,art.score,art.validated]
  ];
  items.forEach((p,n)=>p.layers.forEach((l,s)=>{l.material.map=maps[s][n];l.material.needsUpdate=true}));
  // A sculpted, bevelled cylindrical display base remains fixed beneath the metamorphosis.
  const pedestal=new THREE.Group();scene.add(pedestal);pedestal.position.y=-1.34;
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
  const sc=shadowCanvas.getContext('2d'),gradient=sc.createRadialGradient(64,64,8,64,64,64);
  gradient.addColorStop(0,'rgba(7,38,50,.46)');gradient.addColorStop(.65,'rgba(8,55,65,.18)');gradient.addColorStop(1,'rgba(8,55,65,0)');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
  const shadowTex=new THREE.CanvasTexture(shadowCanvas);textures.add(shadowTex);
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});materials.add(shadowMat);
  const shadow=mesh(new THREE.PlaneGeometry(4.2,4.2),shadowMat,pedestal);shadow.rotation.x=-Math.PI/2;shadow.position.y=-.19;
  const platformShell=physical(0x154d61,.72,.19);
  const platformTop=physical(0x79bcca,.33,.15,{clearcoat:1,clearcoatRoughness:.06});
  const platformGlass=physical(0x59c5d0,.26,.12,{transparent:true,opacity:.52,depthWrite:false});
  const orbitMat=physical(0x77c8cf,.68,.19);
  const rimLight=physical(0xffa088,.52,.16,{emissive:0xc95039,emissiveIntensity:.26});
  // Radial profile gives the pedestal rounded shoulders and machined bevels,
  // not just a flat circle. The same materials react to both site themes.
  const profile=[[0,-.145],[1.38,-.145],[1.47,-.13],[1.51,-.10],[1.54,-.06],[1.54,.035],[1.51,.075],[1.46,.102],[1.39,.11],[0,.11]].map(([r,y])=>new THREE.Vector2(r,y));
  mesh(new THREE.LatheGeometry(profile,96),platformShell,pedestal);
  rod(pedestal,1.43,.045,platformTop,0,.11,0);
  rod(pedestal,1.40,.025,platformGlass,0,.145,0);
  ring(pedestal,1.52,.018,orbitMat,.063);
  ring(pedestal,1.49,.014,orbitMat,-.101);
  ring(pedestal,1.405,.017,rimLight,.159);
  ring(pedestal,1.29,.007,orbitMat,.163);
  const sweep=mesh(new THREE.TorusGeometry(1.48,.027,10,48,Math.PI*.37),rimLight,pedestal,0,.101,0);sweep.rotation.x=Math.PI/2;
  for(let n=0;n<32;n++){
    const a=n*Math.PI*2/32,r=1.47;
    sphere(pedestal,n===0?.036:n%8===0?.024:.012,n===0?rimLight:glassEdge,Math.cos(a)*r,.113,Math.sin(a)*r);
  }

  let selected=initial,progress=0,running=true,visible=true,disposed=false,failed=false,first=false,frame=0,last=0,time=0,px=0,py=0,sx=0,sy=0;
  let manualMorph=false,morphTime=2.3,explode=0,fromPose=poses[initial],current=poses[initial],fromWeights=[0,0,0,0,0],weights=[0,0,0,0,0];
  weights[initial]=fromWeights[initial]=1;
  function colorBlend(a,b,v){return new THREE.Color(a).lerp(new THREE.Color(b),v).getHex()}
  function interpolate(a,b,t){
    const q={};
    for(const key of ['w','h','z','rx','ry','rz','glass'])q[key]=mix(a[key],b[key],t);
    for(const key of ['body','face','bezel'])q[key]=colorBlend(a[key],b[key],t);
    q.token=a.token.map((v,k)=>mix(v,b.token[k],t));
    q.parts=a.parts.map((p,n)=>{
      const dst=b.parts[n],v={};
      for(const key of ['x','y','w','h','z','depth','angle'])v[key]=mix(p[key],dst[key],t);
      v.color=colorBlend(p.color,dst.color,t);return v;
    });return q;
  }
  function applyPose(p,spread,transition){
    object.rotation.set(p.rx,p.ry,p.rz);
    body.scale.set(p.w,p.h,p.z);bodyMaterial.color.setHex(p.body);
    bezel.scale.set(p.w*1.015,p.h*1.015,p.z*.8);
    bezel.position.z=-.045-Math.max(0,p.z-.9)*.06-spread*.27;bezelMaterial.color.setHex(p.bezel);
    face.scale.set(p.w*.94,p.h*.91,.7);face.position.z=.075+Math.max(0,p.z-.9)*.08+spread*.12;
    faceMaterial.color.setHex(p.face);
    screenGlass.scale.set(p.w*.95,p.h*.92,.5);
    screenGlass.position.z=.25+Math.max(0,p.z-.9)*.08+spread*.57;glassMaterial.opacity=p.glass*(1+spread);
    screenGlass.visible=p.glass>.005;
    const lift=Math.sin(Math.PI*transition);
    items.forEach((tile,n)=>{
      const part=p.parts[n],dir=n===0?1:n===1?-1:n===2?1:0;
      // Pieces lift away from the face, travel to their new slots and rejoin.
      tile.g.position.set(part.x+dir*(spread*.21+lift*.085),part.y+(n===3?-.12:.1)*spread,face.position.z+.075+part.depth*.095+lift*(.16+n*.035)+spread*(.24+n*.072));
      tile.g.rotation.set(lift*.15*(n%2?1:-1),lift*.28*dir,part.angle+lift*.1*dir+spread*.06*dir);
      tile.g.scale.set(part.w,part.h,part.z);
      tile.mat.color.setHex(part.color);
      tile.layers.forEach((layer,k)=>{const opacity=weights[k];layer.material.opacity=opacity;layer.visible=!!maps[k][n]&&opacity>.012});
    });
    token.position.set(p.token[0]+spread*.12,p.token[1]-.14*spread,face.position.z+.22+spread*.46+lift*.18);
    token.scale.setScalar(p.token[3]);token.rotation.z=lift*.4;
  }
  function schedule(){if(!frame&&!failed&&!disposed&&!document.hidden&&(visible||!first))frame=requestAnimationFrame(render)}
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule()}
  function theme(){const dark=document.documentElement.dataset.vircoonTheme==='dark';renderer.toneMappingExposure=dark?1.25:1.13;orbitMat.color.setHex(dark?0xa9eff7:0x4f98a4);platformShell.color.setHex(dark?0x16455b:0x46838b);platformTop.color.setHex(dark?0x214a66:0xaad7d8);platformGlass.color.setHex(dark?0x48c1cb:0x9be2de);schedule()}
  function fail(){if(failed||disposed)return;failed=true;cancelAnimationFrame(frame);frame=0;stage.classList.remove('has-addie-webgl','has-addie-platform','has-addie-assembly');onFailure?.()}
  function render(now){
    frame=0;if(disposed||failed||document.hidden||(!visible&&first)||host.clientWidth<2||host.clientHeight<2)return;
    if((running||manualMorph)&&last&&now-last<24){schedule();return}
    const dt=last?Math.min((now-last)/1000,.08):.016;last=now;
    if(running){time+=dt;sx=mix(sx,px,.07);sy=mix(sy,py,.07)} if(running||manualMorph){morphTime=Math.min(2.3,morphTime+dt);if(morphTime>=2.3)manualMorph=false}
    const t=smooth(morphTime/2.3);
    current=interpolate(fromPose,poses[selected],t);
    weights=fromWeights.map((w,k)=>mix(w,k===selected?1:0,smooth((t-.27)/.55)));
    // At the end the course's own components separate in depth, providing
    // a brief exploded view before they morph back into the initial brief.
    const targetExplode=selected===4?smooth((progress-.64)/.2):0;
    if(running)explode=mix(explode,targetExplode,1-Math.exp(-dt*3.0));
    applyPose(current,explode,t);
    pedestal.rotation.y=time*.28;
    sculpture.position.y=.12+.055*Math.sin(time*1.1);
    sculpture.rotation.set(sy*.045,-.09+Math.sin(time*.47)*.18+sx*.12,0);
    const aspectFit=Math.max(1,1.03/Math.max(.35,camera.aspect));
    const dist=(6.85+explode*.45)*aspectFit;
    camera.position.set(dist*.28,dist*.24,dist*.93);camera.lookAt(0,-.16,0);camera.fov=35;camera.updateProjectionMatrix();
    try{renderer.render(scene,camera)}catch{fail();return}
    stage.classList.add('has-addie-webgl','has-addie-platform','has-addie-assembly');
    if(!first){first=true;onReady?.()}if((running||manualMorph)&&visible)schedule();
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  observer?.observe(host);if(!observer)window.addEventListener('resize',resize);
  const themeObserver=typeof MutationObserver==='function'?new MutationObserver(theme):null;
  themeObserver?.observe(document.documentElement,{attributes:true,attributeFilter:['data-vircoon-theme']});
  renderer.domElement.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fail()});
  theme();resize();
  return {
    prepare(){return Promise.resolve(!failed&&!disposed)},
    select(n){n=clamp(n,0,4);fromPose=current;fromWeights=weights.slice();selected=n;progress=0;morphTime=0;manualMorph=!running;if(!running){explode=0;}schedule()},
    setProgress(v){progress=clamp(v);if(running)schedule()},
    pointer(x,y){px=x;py=y;if(running)schedule()},
    setState(on,inView){running=on;visible=inView;last=0;cancelAnimationFrame(frame);frame=0;schedule()},
    dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();themeObserver?.disconnect();window.removeEventListener('resize',resize);stage.classList.remove('has-addie-assembly');geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());reflection.dispose();renderer.dispose();renderer.domElement.remove()}
  };
}
