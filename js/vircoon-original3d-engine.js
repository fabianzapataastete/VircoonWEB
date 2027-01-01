/* Physically modeled Blender GLBs, rendered by a single locally hosted Three.js
   WebGL context. No external requests. Static renders are always available. */
import * as THREE from '../assets/three/three.module.min.js';
import {mergeGeometries} from '../assets/three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from '../assets/three/addons/loaders/GLTFLoader.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
const stages=[...document.querySelectorAll('.v3d-stage[data-model]')];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const baseURL=new URL('../assets/models/',import.meta.url);
let retired=false,renderer=null,environment=null,shadowMap=null,frame=0,last=0,failed=false;
const constrained=()=>navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'');
const states=new Map(stages.map((el,index)=>[el,{el,index,visible:false,near:false,loading:false,loaded:false,key:el.dataset.model,x:0,y:0,rx:0,ry:0,angle:0,next:0,dirty:true,section:el.closest('.vircoon-infographic'),card:el.closest('.capability-card,.service-card,.resource-card')} ]));
const loader=new GLTFLoader();

function initRenderer(){
  if(retired)return false;if(renderer)return true;if(failed||reduced.matches)return false;
  try{
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;for(const s of states.values())s.el.classList.remove('v3d-live');cancelAnimationFrame(frame);frame=0});
    // Small virtual product-photography studio. Its reflection map is shared.
    const env=new THREE.Scene();env.background=new THREE.Color(0x778b8d);
    const lights=[[-4,5,5,0xffffff,5,5],[4,3,2,0xb5e9e8,3,5],[0,5,-5,0xffffff,6,3],[0,-2,3,0xabb8b8,5,3]];
    for(const [x,y,z,color,w,h] of lights){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));mesh.position.set(x,y,z);mesh.lookAt(0,0,0);env.add(mesh)}
    const pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(env,.055).texture;pmrem.dispose();
    const shadow=document.createElement('canvas');shadow.width=128;shadow.height=128;const ctx=shadow.getContext('2d');const grad=ctx.createRadialGradient(64,64,4,64,64,64);grad.addColorStop(0,'rgba(3,25,34,0.30)');grad.addColorStop(.45,'rgba(3,25,34,0.15)');grad.addColorStop(1,'rgba(3,25,34,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);shadowMap=new THREE.CanvasTexture(shadow);
    return true;
  }catch(e){failed=true;renderer=null;return false;}
}

function createView(s,gltf){
  const scene=new THREE.Scene();scene.environment=environment;
  scene.add(new THREE.HemisphereLight(s.key==='excel'?0xf4f8ff:0xe9fffc,s.key==='excel'?0x384a50:0x4c6264,s.key==='excel'?1.25:2.0));
  const key=new THREE.DirectionalLight(0xfff7e6,s.key==='excel'?2.4:3.0);key.position.set(-4,6,5);scene.add(key);
  const rim=new THREE.DirectionalLight(s.key==='excel'?0xd8eeff:0xacffff,s.key==='excel'?1.15:1.7);rim.position.set(3,4,-3);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffffff,0.65);fill.position.set(2,1,5);scene.add(fill);
  const root=gltf.scene;
  // Warm coral: selected details, keeping the main material and geometry intact.
  // Selected accent surfaces only; keep meshes, screenshot textures and movement untouched.
  const coralParts={
    books:['Book cover','Book spine'],
    camera:['Shutter','Precision optical element'],
    controller:['Action button.002','Action button.003'],
    multimedia:['Editing clip 0','Ivory play symbol'],
    calculator:['Rubber calculator key.015'],
    document:['Validation medallion'],
    layers:['Layered design architecture.001'],
    chart:['Results indicator.002'],
    contact:['Message seal'],
    intelligence:['Neural network node.003'],
    core:['Middle layer'],
    experience:['Chamfered front rim'],
    excel:['Fine polished display edge']
  };
  const normalize=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
  const accents=coralParts[s.key]?.map(normalize);
  if(accents)root.traverse(o=>{
    if(!o.isMesh||!accents.includes(normalize(o.name))||!o.material||Array.isArray(o.material)||!o.material.color||o.material.map)return;
    o.material=o.material.clone();
    o.material.color.setHex(0xe8765e);
  });

  // Screens use the real Vircoon texture without tint or extra lighting.
  root.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m && !Array.isArray(m)&&m.name?.includes('Original screenshot')){const tex=m.map||m.emissiveMap;if(tex){if(s.key==='excel')tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());o.material=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});const video=s.el.querySelector('[data-v3d-video],.v3d-video-source');if(video instanceof HTMLVideoElement){const swap=()=>{if(retired||s.videoTexture)return;const vt=new THREE.VideoTexture(video);vt.colorSpace=THREE.SRGBColorSpace;vt.flipY=false;vt.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());s.videoTexture=vt;o.material.map=vt;o.material.needsUpdate=true;s.dirty=true;schedule();};if(video.readyState>=2)swap();else video.addEventListener('loadeddata',swap,{once:true});}}}});
  root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  if(!Number.isFinite(size.length())||size.length()<.0001)throw Error('Empty model');
  root.position.sub(center);const pivot=new THREE.Group();pivot.add(root);scene.add(pivot);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(size.x*1.25,1),Math.max(size.z*1.3,.8)),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.83,depthWrite:false,side:THREE.DoubleSide}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-size.y/2-.035;scene.add(shadow);
  const featured=s.el.classList.contains('project-notebook');const camera=s.key==='excel'?new THREE.PerspectiveCamera(featured?24:27,1,.04,100):new THREE.OrthographicCamera(-1,1,1,-1,.01,100);
  const front=s.key==='excel'||s.key==='core'||s.key==='experience'||s.key==='instructional';
  const dir=front?(s.key==='excel'?(featured?new THREE.Vector3(.18,1.18,6):new THREE.Vector3(.30,1.74,6)):new THREE.Vector3(1.5,1.9,6)):(s.key==='multimedia'?new THREE.Vector3(2,1.9,6):new THREE.Vector3(3.2,2.8,5.3));
  camera.position.copy(dir.normalize().multiplyScalar(Math.max(8,size.length()*2)));camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  // Fit the original model's projected bounding box, with space for smooth rotations.
  const bounds=new THREE.Box3().setFromObject(root);const points=[];
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])points.push(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
  const projected=new THREE.Box3().setFromPoints(points),pSize=projected.getSize(new THREE.Vector3());
  // Use a telephoto product lens and pre-fit the actual model across its rotation range.
  // A fixed camera distance during the animation prevents changes of apparent scale.
  let lensPoints=null,lensDirection=null;
  if(s.key==='excel'){
    lensDirection=camera.position.clone().normalize();
    const inverse=camera.quaternion.clone().invert(),localPoints=[];
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])
        localPoints.push(new THREE.Vector3(x,y,z).applyMatrix4(o.matrixWorld));
    });
    lensPoints=[];
    for(const rx of [-.09,0,.09])for(const ry of [-.32,-.16,0,.16,.32]){
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0));
      for(const p of localPoints)lensPoints.push(p.clone().applyQuaternion(q).applyQuaternion(inverse));
    }
  }
  if(s.key==='excel')batchStaticMeshes(root);
  const canvas=document.createElement('canvas');canvas.className='v3d-canvas';canvas.setAttribute('aria-hidden','true');s.el.append(canvas);
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('No canvas');
  Object.assign(s,{scene,pivot,camera,canvas,ctx,pSize,lensPoints,lensDirection,loaded:true,dirty:true});
  schedule();
}

function load(s){
  if(retired||s.loaded||s.loading||s.error||reduced.matches||!initRenderer())return;
  s.loading=true;loader.load(new URL((s.key==='excel'?'excel-studio':s.key)+'.glb',baseURL).href,g=>{try{if(retired){disposeScene(g.scene);return;}createView(s,g)}catch(e){s.error=true;s.el.classList.remove('v3d-live')}finally{s.loading=false}},undefined,()=>{s.loading=false;s.error=true});
}

function render(s,t,dt){
  const r=s.el.getBoundingClientRect();if(r.width<2||r.height<2){s.dirty=false;return;}
  // Limit the drawing buffer to a sensible size and reuse one GPU context.
  const featuredVideo=s.el.classList.contains("project-notebook");const dpr=Math.min(devicePixelRatio||1,featuredVideo?1.75:1.5,(featuredVideo?1400:900)/Math.max(r.width,r.height));const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h;s.dirty=true;}
  const running=s.visible&&(!s.section||s.section.classList.contains('is-infographic-playing'));
  dt=clamp(t-(s.lastRender||t-16),8,100);s.lastRender=t;
  if(running){
    // Laptop screens retain an almost frontal product-photography view.
    // Restrict both axes and keep scrolling from tipping the screen out of shape.
    const excel=s.key==='excel',laptop=['core','experience'].includes(s.key);
    const damping=1-Math.exp(-dt/(excel?240:laptop?250:155));
    s.rx+=(s.y*(excel?.052:laptop?.022:.13)-s.rx)*damping;
    s.ry+=(s.x*(excel?.19:laptop?.052:.21)-s.ry)*damping;
    s.angle+=dt/1000;
    const phase=s.angle*(excel?.62:laptop?.55:.82)+s.index*.9;
    const idle=Math.sin(phase)*(excel?.105:laptop?.026:.085);
    const scroll=clamp((innerHeight*.50-(r.top+r.height/2))/(innerHeight*.7),-1,1)*(excel?.045:laptop?.012:.055);
    const tilt=s.rx+Math.sin(phase*.72)*(excel?.026:laptop?.009:.025),turn=s.ry+idle+scroll;
    s.pivot.rotation.set(excel?clamp(tilt,-.09,.09):laptop?clamp(tilt,-.034,.034):tilt,excel?clamp(turn,-.32,.32):laptop?clamp(turn,-.09,.09):turn,0);
    s.pivot.position.y=Math.sin(phase*.84)*(excel?.024:laptop?.012:.025);
  }
  const aspect=w/h,pad=s.key==='excel'?1.11:s.key==='core'?1.09:s.key==='instructional'?1.06:1.14,hh=Math.max(s.pSize.y,s.pSize.x/aspect)*pad/2;
  if(s.lensPoints){
    if(s.lensAspect!==aspect){
      const tan=Math.tan(THREE.MathUtils.degToRad(s.camera.fov/2))*(featuredVideo?.97:.94);
      let distance=0;
      for(const p of s.lensPoints)distance=Math.max(distance,p.z+Math.max(Math.abs(p.x)/(tan*aspect),(Math.abs(p.y)+.04)/tan));
      s.camera.aspect=aspect;s.camera.position.copy(s.lensDirection).multiplyScalar(distance);s.camera.lookAt(0,0,0);
      s.camera.updateProjectionMatrix();s.lensAspect=aspect;
    }
  }else{
    s.camera.left=-hh*aspect;s.camera.right=hh*aspect;s.camera.top=hh;s.camera.bottom=-hh;s.camera.updateProjectionMatrix();
  }
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);renderer.render(s.scene,s.camera);s.ctx.clearRect(0,0,w,h);s.ctx.drawImage(renderer.domElement,0,0,w,h);
  if(!s.el.classList.contains('v3d-live'))s.el.classList.add('v3d-live');s.dirty=false;s.wasRunning=running;
}

function tick(t){
  frame=0;if(retired||failed||reduced.matches||document.hidden)return;const dt=clamp(t-(last||t-16),8,65);last=t;let active=false;
  for(const s of states.values()){
    if(!s.visible||!s.loaded)continue;
    const running=!s.section||s.section.classList.contains('is-infographic-playing');
    if(running||s.dirty||s.wasRunning!==running){active=true;if(t>=s.next){s.next=t+1000/(s.key==='excel'?30:(!fine.matches?22:30));try{render(s,t,dt)}catch(e){s.el.classList.remove('v3d-live');s.visible=false;s.error=true;}}}
  }
  // Prepare one offscreen frame at a time, only near the viewport.
  // The real canvas is ready before the user arrives; no idle animation offscreen.
  const warm=[...states.values()].filter(s=>s.near&&!s.visible&&s.loaded&&s.dirty&&!s.error);
  if(warm.length){const s=warm[0];try{render(s,t,dt)}catch(e){s.error=true;s.dirty=false;s.el.classList.remove('v3d-live');}if(warm.length>1)active=true;}
  if(active)schedule();
}
function schedule(){if(!retired&&!frame&&!failed&&!reduced.matches&&!document.hidden)frame=requestAnimationFrame(tick);}
if('IntersectionObserver' in window){
  const preload=new IntersectionObserver(entries=>entries.forEach(e=>{const s=states.get(e.target);s.near=e.isIntersecting;if(s.near){load(s);schedule();}}),{rootMargin:Math.round(constrained()?220:Math.max(950,innerHeight*1.25))+'px 0px'});
  const visible=new IntersectionObserver(entries=>entries.forEach(e=>{const s=states.get(e.target);s.visible=e.isIntersecting;if(s.visible){s.lastRender=0;load(s);s.dirty=true;schedule();}}),{threshold:.02});
  stages.forEach(e=>{preload.observe(e);visible.observe(e);});
}else{states.forEach(s=>{s.visible=true;load(s)});}
for(const s of states.values()){
  const pointer=s.card||s.el;
  pointer.addEventListener('pointermove',e=>{if(!fine.matches||e.pointerType==='touch'||reduced.matches)return;const r=pointer.getBoundingClientRect();s.x=clamp((e.clientX-r.left)/r.width*2-1,-1,1);s.y=clamp((e.clientY-r.top)/r.height*2-1,-1,1);s.dirty=true;schedule()},{passive:true});
  pointer.addEventListener('pointerleave',()=>{s.x=s.y=0;s.dirty=true;schedule()},{passive:true});
}
if('MutationObserver' in window){
  const sections=new Set([...states.values()].map(s=>s.section).filter(Boolean));
  const changes=new MutationObserver(records=>{for(const r of records)for(const s of states.values())if(s.section===r.target)s.dirty=true;schedule()});
  sections.forEach(section=>changes.observe(section,{attributes:true,attributeFilter:['class']}));
}
window.addEventListener('resize',()=>{states.forEach(s=>s.dirty=true);schedule()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else schedule()});
reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(frame);frame=0;states.forEach(s=>s.el.classList.remove('v3d-live'));}else{states.forEach(s=>{if(s.visible||s.near)load(s);s.dirty=true});schedule()}});

// Merge compatible, immobile notebook parts with the same material. Preserve the actual
// screen mesh (VideoTexture), material boundaries, world transforms and normals.
function batchStaticMeshes(root){
  root.updateMatrixWorld(true);
  const inv=root.matrixWorld.clone().invert(),groups=new Map();
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||!o.material||Array.isArray(o.material)||o.material.name?.includes('Original screenshot')||o.material.isMeshBasicMaterial||o.material.transparent||o.geometry.morphAttributes?.position?.length||o.children.length)return;
    if(o.matrixWorld.determinant()<=0)return;
    const g=o.geometry;
    const key=o.material.uuid+'|'+!!g.index+'|'+Object.keys(g.attributes).sort().map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].normalized+':'+g.attributes[k].array?.constructor.name).join(',');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(o);
  });
  for(const group of groups.values()){
    if(group.length<2)continue;
    const clones=group.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
    let combined;try{combined=mergeGeometries(clones,false);}catch{}finally{clones.forEach(g=>g.dispose());}
    if(!combined)continue;
    const mesh=new THREE.Mesh(combined,group[0].material);
    mesh.name='Optimized static notebook parts';
    root.add(mesh);group.forEach(o=>o.removeFromParent());
    const used=new Set();root.traverse(o=>{if(o.geometry)used.add(o.geometry)});
    new Set(group.map(o=>o.geometry)).forEach(g=>{if(!used.has(g))g.dispose();});
  }
}
function disposeScene(scene){
  const geos=new Set(),mats=new Set(),textures=new Set();
  scene?.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){mats.add(m);for(const v of Object.values(m))if(v?.isTexture&&v!==environment&&v!==shadowMap)textures.add(v);}});
  textures.forEach(v=>v.dispose());mats.forEach(v=>v.dispose());geos.forEach(v=>v.dispose());
}
function retire(){
  if(retired)return;retired=true;cancelAnimationFrame(frame);frame=0;
  for(const s of states.values()){s.visible=false;disposeScene(s.scene);s.videoTexture?.dispose();s.canvas?.remove();s.scene=s.pivot=s.camera=s.canvas=s.ctx=null;s.el.classList.remove('v3d-live');}
  environment?.dispose();shadowMap?.dispose();renderer?.dispose();renderer?.forceContextLoss();
  renderer=environment=shadowMap=null;
}
document.addEventListener('vircoon:suspend',retire,{once:true});
window.addEventListener('pagehide',e=>{if(!e.persisted)retire();});
if(document.documentElement.dataset.vircoonShell==='active')retire();
