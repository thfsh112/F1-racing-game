(() => {
'use strict';
const T=window.THREE,host=document.getElementById('world'),label=document.getElementById('locationName'),hint=document.getElementById('sceneHint'),status=document.getElementById('cameraStatus');
const names={city:'星灣市・中央大道',office:'競選總部',commission:'選舉委員會',nightmarket:'星灣夜市街區',tv:'星灣電視台',rally:'市民造勢廣場',fundraiser:'海港會館',newsroom:'市民政策中心',counting:'中央開票中心',rest:'競選總部休息區'};
const spots={city:[15,11,17,0,1,0],office:[-24,9,-11,-13,2,-20],commission:[24,9,-14,13,2,-23],nightmarket:[-25,8,11,-14,2,2],tv:[25,8,14,14,2,4],rally:[0,10,-17,0,2,-18],fundraiser:[25,9,36,14,2,25],newsroom:[-25,8,35,-14,2,24],counting:[23,8,25,12,2,12],rest:[-24,9,-11,-13,2,-20]};
let scene,camera,renderer,clock,world,candidate,van,drawBox,drawBall,drawNumberMesh,location='city',motion='idle',activeAction=null,actionBusy=false,travelRuntime=null,actionRuntime=null,cameraLook=null;
const flags=[],crowdActors=[],lamps=[],effects=[],particles=[];
const v=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function mat(c,r=.8,m=.02,e={}){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...e});}
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
function group(p,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;}
function box(p,w,h,d,c,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),mat(c),x,y,z);}
function cyl(p,a,b,h,c,x,y,z,n=12){return mesh(p,new T.CylinderGeometry(a,b,h,n),mat(c),x,y,z);}
function ball(p,r,c,x,y,z){return mesh(p,new T.SphereGeometry(r,14,10),mat(c),x,y,z);}
function texture(text,bg='#17445e',fg='#fff0cb',w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,w,h);q.fillStyle=fg;q.font='bold '+Math.floor(h*.44)+'px sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(text,w/2,h/2,w-20);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
function sign(p,text,w,x,y,z,bg='#174a67'){return mesh(p,new T.PlaneGeometry(w,w*.24),new T.MeshStandardMaterial({map:texture(text,bg),roughness:.6,side:T.DoubleSide}),x,y,z);}
function road(){
const grass=mesh(world,new T.PlaneGeometry(100,100),mat('#789b68'),0,-.18,0);grass.rotation.x=-Math.PI/2;
const asphalt=mesh(world,new T.PlaneGeometry(13,90),mat('#303943',.98),0,-.08,0);asphalt.rotation.x=-Math.PI/2;
for(const x of [-6.4,6.4])box(world,.42,.22,90,'#d2cbbd',x,.08,0);
for(let z=-43;z<44;z+=7)box(world,.14,.025,3.5,'#f1d68f',0,.012,z);
for(let z=-38;z<=38;z+=19)for(let i=-4;i<=4;i++)box(world,.48,.025,4.2,'#f6f0e5',i*.62,.015,z);
for(const side of [-1,1]){const walk=mesh(world,new T.PlaneGeometry(5.2,90),mat('#bcb5a4'),side*9.2,-.02,0);walk.rotation.x=-Math.PI/2;for(let z=-42;z<43;z+=5)box(world,5.2,.06,.12,'#d9d1c0',side*9.2,.06,z);}
}
function building(x,z,w,h,d,color,title,accent){
const b=group(world,x,0,z);box(b,w,h,d,color,0,h/2,0);box(b,w+.3,.24,d+.3,accent||'#e5b66b',0,h+.12,0);
box(b,w*.9,.35,.16,'#efe1c7',0,h-.5,d/2+.09);sign(b,title,Math.min(w*.9,5),0,h-.48,d/2+.19,accent||'#174a67');
const floors=Math.max(2,Math.floor(h/1.8));for(let f=0;f<floors;f++){const y=1.05+f*1.48;for(let col=-1;col<=1;col++){const wx=col*w*.27;box(b,w*.16,.78,.075,f%2?'#8fc4d4':'#b6e0e6',wx,y,d/2+.055);box(b,w*.18,.08,.09,'#e7d7b8',wx,y-.43,d/2+.06);}}
for(const side of [-1,1])for(let f=0;f<floors;f++)box(b,.08,.8,d*.16,f%2?'#a5d7e2':'#73aabd',side*w/2+.045,1.1+f*1.45,0);
if(title==='選舉委員會'||title==='中央開票中心')ball(b,.34,'#e5c16c',0,h+.5,0);return b;
}
function flag(x,z,color,scale=1){const g=group(world,x,0,z);cyl(g,.045,.06,3.7,'#d8d5cc',0,1.85,0,10);const geo=new T.PlaneGeometry(1.15*scale,.72*scale,12,8);mesh(g,geo,mat(color,.9,0,{side:T.DoubleSide}),.62*scale,3.1,0);flags.push({geo,base:geo.attributes.position.array.slice(),phase:Math.random()*6.28});}
function person(shirt='#3d8fa2',scale=1){
const p=group(world);p.scale.setScalar(scale);p.userData={phase:Math.random()*6.28,speed:.25+Math.random()*.4,cheer:false,walk:true};
cyl(p,.22,.27,.65,shirt,0,1.02,0);ball(p,.22,'#dba77f',0,1.52,0);const hair=ball(p,.225,'#42362f',0,1.64,-.025);hair.scale.set(1,.55,1);
p.userData.arms=[];for(const side of [-1,1]){const a=group(p,side*.27,1.24,0);cyl(a,.085,.1,.38,shirt,0,-.17,0);ball(a,.09,'#dba77f',0,-.39,0);p.userData.arms.push(a);const leg=group(p,side*.13,.72,0);cyl(leg,.105,.12,.48,'#34445a',0,-.22,0);box(leg,.15,.12,.28,'#252b32',0,-.47,.06);p.userData[side<0?'legL':'legR']=leg;}return p;
}
function makeCandidate(){candidate=person('#f0a34b',1.18);candidate.position.set(-.55,0,4.1);candidate.userData.candidate=true;box(candidate,.46,.08,.05,'#fff0c9',0,1.13,.23);}
function makeVan(){
van=group(world,1.8,0,3.8);box(van,2.05,.9,3.5,'#f1f1e9',0,1.05,0);box(van,1.95,.12,3.35,'#d64e54',0,1.53,0);
box(van,1.78,.55,1.3,'#a9d7e3',0,2.02,-.55);box(van,1.8,.12,1.55,'#f4f2e8',0,2.35,-.55);sign(van,'星灣市・候選人 林知遠',1.65,0,1.1,1.78);
van.userData.wheels=[];for(const x of [-.92,.92])for(const z of [-1.1,1.1]){const w=mesh(van,new T.CylinderGeometry(.38,.38,.2,18),mat('#242a30'),x,.52,z);w.rotation.z=Math.PI/2;van.userData.wheels.push(w);}
const pole=group(van,0,2.5,-.25);cyl(pole,.055,.055,.9,'#d8dce0',0,.45,0);ball(pole,.16,'#303943',0,.93,0);const horn=mesh(van,new T.ConeGeometry(.3,.45,16,1,true),mat('#34424d'),0,2.8,.55);horn.rotation.x=Math.PI;
}
function furniture(){
for(const side of [-1,1])for(let z=-34;z<=34;z+=12){const g=group(world,side*6.1,0,z);cyl(g,.075,.11,4.8,'#35434a',0,2.4,0);box(g,.11,.11,1.1,'#35434a',side*.42,4.6,0);const light=ball(g,.24,'#ffe4a1',side*.85,4.48,0);light.material=mat('#ffe5a7',.25,.05,{emissive:'#ffbd54',emissiveIntensity:.9});lamps.push(light);box(world,1.1,.5,1.1,'#a68a6a',side*11.1,.25,z);for(let i=0;i<4;i++)ball(world,.26,['#4f925b','#679f60','#75a65e'][i%3],side*11.1+(Math.random()-.5)*.55,.72,z+(Math.random()-.5)*.55);}
for(let z=-32;z<=32;z+=16){const p=group(world,0,0,z);cyl(p,.035,.035,2.6,'#d2d1c8',0,1.3,0);box(p,1.4,.08,.08,'#e8e1ce',0,2.5,0);for(const x of [-.45,.45])ball(p,.13,'#f5e8bd',x,2.42,0);}
}
function makeCrowd(){const colors=['#e0a05b','#4d9a9b','#bb6c68','#6d83b3','#8b9d5a','#b58bba','#e0c36d'];for(let i=0;i<38;i++){const side=i%2?1:-1,z=-27+Math.random()*54,x=side*(7.3+Math.random()*2.5),p=person(colors[i%colors.length],.72+Math.random()*.18);p.position.set(x,0,z);p.userData.homeZ=z;p.userData.homeX=x;crowdActors.push(p);}}
function stage(){const g=group(world,0,0,-23);box(g,12,.5,4,'#4b5966',0,.25,0);box(g,11,.35,.35,'#c84c58',0,2.5,1.65);box(g,10,2,.18,'#203b55',0,1.35,1.6);sign(g,'星灣市・市民之夜',8,0,2.65,1.82,'#173c58');for(let x=-4;x<=4;x+=2){const s=mesh(g,new T.ConeGeometry(1.15,5,18,1,true),new T.MeshBasicMaterial({color:x%4?'#5ad9e9':'#f4cb75',transparent:true,opacity:.13,side:T.DoubleSide}),x,3.2,-1);s.rotation.x=Math.PI;}}
function studio(){const g=group(world,13,0,-13);box(g,10,.3,7,'#313d51',0,.15,0);box(g,8,3,.25,'#1d344d',0,1.7,-3.1);sign(g,'星灣電視台・LIVE',6,0,3.35,-2.92,'#9d3547');for(let x=-3;x<=3;x+=3){cyl(g,.08,.08,3.8,'#48586a',x,2,1);const l=ball(g,.35,x?'#f0c66d':'#6ddbe8',x,3.9,1);l.material=mat(l.material.color,.2,.05,{emissive:l.material.color,emissiveIntensity:1.3});lamps.push(l);}box(g,2.8,.8,1.1,'#3e5e76',0,.8,.2);}
function drawStage(){const g=group(world,12,0,12);box(g,5,.3,4,'#5b6670',0,.15,0);drawBox=group(g,0,.5,0);box(drawBox,1.4,1.15,1.15,'#d5a64c',0,.62,0);box(drawBox,1.48,.12,1.22,'#f0d18b',0,1.25,0);drawBox.userData.lid=mesh(drawBox,new T.BoxGeometry(1.5,.13,1.3),mat('#edca83'),0,1.35,-.02);drawBall=ball(drawBox,.27,'#f3f1e7',0,1.9,0);drawNumberMesh=sign(drawBox,'?',.7,0,2.35,.05,'#fff5d9');sign(g,'公開抽籤區',3.4,0,2.2,2.05,'#24546c');}
function environment(){
scene=new T.Scene();scene.background=new T.Color('#83b9d1');scene.fog=new T.Fog('#a8c6cf',34,105);camera=new T.PerspectiveCamera(48,1,.1,220);camera.position.set(15,11,17);camera.lookAt(0,1,0);
scene.add(new T.HemisphereLight('#d8f2ff','#59614b',1.25));scene.add(new T.AmbientLight('#fff',.42));
const sun=new T.DirectionalLight('#fff1d4',2.25);sun.position.set(-18,28,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-38;sun.shadow.camera.right=38;sun.shadow.camera.top=38;sun.shadow.camera.bottom=-38;sun.shadow.bias=-.0002;scene.add(sun);
const fill=new T.DirectionalLight('#7ac8ef',.62);fill.position.set(18,12,-18);scene.add(fill);const warm=new T.PointLight('#ffbd76',1.2,42);warm.position.set(-10,9,-20);scene.add(warm);
world=group(scene);road();building(-13,-20,7,9,8,'#d7a77e','競選總部','#a84e50');building(13,-23,8,13,8,'#b6c8d2','選舉委員會','#28617a');building(-14,2,7,7,8,'#dfc48e','星灣夜市','#9b5438');building(14,4,8,10,8,'#b3a8c8','電視台','#593f7c');building(-14,24,7,8,8,'#d8a4a0','市民政策中心','#9c4d5c');building(14,25,8,11,8,'#b6c8aa','海港會館','#367b68');building(-23,-5,6,12,7,'#8daebd','海風商業大樓','#32647c');building(23,10,6,15,7,'#d6b38b','星灣百貨','#a35a39');
stage();studio();drawStage();furniture();makeCrowd();for(let z=-29;z<=29;z+=7){flag(-5.8,z,['#d64d59','#e5b64d','#3d8fa2'][Math.abs(Math.floor(z/7))%3],.9);flag(5.8,z,['#e5b64d','#d64d59','#3d8fa2'][Math.abs(Math.floor(z/7)+1)%3],.9);}makeVan();makeCandidate();
const cloudMat=new T.MeshBasicMaterial({color:'#edf6f2',transparent:true,opacity:.48});for(let i=0;i<10;i++){const c=mesh(world,new T.SphereGeometry(1.7+Math.random()*1.6,12,8),cloudMat.clone(),-25+Math.random()*50,17+Math.random()*9,-35+Math.random()*70);c.scale.set(1.8,.35,.75);c.castShadow=false;}
}
function resize(){if(!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
const routeZ={city:0,office:-20,commission:-25,nightmarket:2,tv:4,rally:-23,fundraiser:35,newsroom:24,counting:25,rest:-20};
function travelTo(key){
  if(!names[key])key='city';
  location=key;if(label)label.textContent=names[key];if(hint)hint.textContent='候選人與宣傳車沿固定道路平滑移動';if(status)status.textContent='ROUTE: '+key.toUpperCase();
  if(travelRuntime)travelRuntime.resolve(false);
  const start=van.position.clone(),end=v(1.8,0,routeZ[key]??0);
  return new Promise(resolve=>{travelRuntime={start,end,elapsed:0,duration:Math.max(1.4,Math.min(3.2,start.distanceTo(end)/13)),resolve,key};});
}
function cheer(){crowdActors.forEach(p=>{p.userData.cheer=true;p.userData.cheerUntil=performance.now()+2200;});}
function floatText(text,color='#ffe6a3'){const tex=texture(text,'#18354b',color,640,128),m=mesh(world,new T.PlaneGeometry(5.5,1.1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),candidate.position.x,4.25,candidate.position.z);effects.push({mesh:m,life:2.7,base:m.position.y});}
function badge3D(kind){
  const isDeposit=kind==='deposit';
  const material=mat(isDeposit?'#e8b84d':'#8bd3b0',.28,.62,{transparent:true,opacity:1,emissive:isDeposit?'#805515':'#174c37',emissiveIntensity:.28,metalness:.65});
  const badge=isDeposit
    ?mesh(world,new T.CylinderGeometry(.52,.52,.14,32),material,candidate.position.x,3.55,candidate.position.z)
    :mesh(world,new T.BoxGeometry(1.15,.14,.72),material,candidate.position.x,3.55,candidate.position.z);
  if(isDeposit)badge.rotation.x=Math.PI/2;
  effects.push({mesh:badge,life:2.35,base:3.55});
}
function burst(color='#ffd56f',n=34){for(let i=0;i<n;i++){const m=mesh(world,new T.SphereGeometry(.08+Math.random()*.08,8,6),new T.MeshBasicMaterial({color,transparent:true}),candidate.position.x+(Math.random()-.5)*3,2+Math.random()*2,candidate.position.z+(Math.random()-.5)*3);particles.push({mesh:m,life:1.2+Math.random()*1.1,velocity:v((Math.random()-.5)*2,1+Math.random()*2,(Math.random()-.5)*2)});}}
function driveVan(target,duration=2300){
  const start=van.position.clone(),end=v(target[0],0,target[1]);
  return new Promise(resolve=>{travelRuntime={start,end,elapsed:0,duration:duration/1000,resolve,key:'parade'};});
}
function showNumber(n){drawNumberMesh.material.map?.dispose();drawNumberMesh.material.dispose();drawNumberMesh.geometry.dispose();drawNumberMesh.parent.remove(drawNumberMesh);drawNumberMesh=sign(drawBox,'第 '+n+' 號',1.6,0,2.35,.05,'#fff4d9');}
async function drawNumber(){
  if(actionBusy)return null;
  actionBusy=true;motion='draw';floatText('公開抽籤・號次揭曉','#fff0bb');
  return new Promise(resolve=>{actionRuntime={kind:'draw',elapsed:0,duration:2.15,resolve,number:1+Math.floor(Math.random()*6),lastFlip:0};});
}
const actions={announce:{focus:'office',text:'正式宣布參選',duration:1900,pose:'speech',crowd:true},deposit:{focus:'commission',text:'保證金繳納完成',duration:1650,pose:'confirm',color:'#a8e8c1'},fundraising:{focus:'fundraiser',text:'募款支持力量集結',duration:2200,pose:'greet',crowd:true,color:'#a8e8c1'},parade:{focus:'nightmarket',text:'競選車隊沿街出發',duration:2600,pose:'wave',crowd:true,drive:true},wave:{focus:'nightmarket',text:'候選人向市民揮手',duration:1800,pose:'wave',crowd:true},greet:{focus:'city',text:'候選人與市民互動',duration:1650,pose:'greet',crowd:true},rally:{focus:'rally',text:'造勢晚會・市民集結',duration:2800,pose:'speech',crowd:true,lights:true},debate:{focus:'tv',text:'電視辯論・現場直播',duration:2400,pose:'speech',lights:true},speech:{focus:'newsroom',text:'候選人發表政策',duration:2100,pose:'speech',crowd:true},rest:{focus:'rest',text:'返回總部・恢復體力',duration:1900,pose:'rest'},counting:{focus:'counting',text:'星灣市中央開票',duration:2200,pose:'confirm',crowd:true}};
async function playAction(kind='greet'){
  const a=actions[kind]||actions.greet;if(actionBusy)return false;
  actionBusy=true;activeAction=kind;motion=a.pose;
  const targets={announce:-19,deposit:-25,fundraising:35,parade:-30,wave:2,greet:0,rally:-23,debate:4,speech:24,rest:-20,counting:25};
  if(a.crowd)cheer();
  if(a.lights)lamps.forEach(l=>{if(l.material.emissive)l.material.emissiveIntensity=2.2;});
  floatText(a.text,a.color||'#ffe7a6');
  if(kind==='deposit'||kind==='fundraising'){badge3D(kind);burst(kind==='deposit'?'#f4d17a':'#8be2c0',32);floatText(kind==='deposit'?'保證金・完成':'募款支持・集結','#baf0d0');}
  if(kind==='rally')burst('#f3c66e',52);
  if(kind==='counting')burst('#b4e2ff',35);
  return new Promise(resolve=>{
    actionRuntime={kind,elapsed:0,duration:a.duration/1000,resolve,targetZ:targets[kind]??0,drive:!!a.drive};
  });
}
async function performAction(kind='greet'){return kind==='draw'?drawNumber():playAction(kind);}
function launchFireworks(){burst('#f5d17a',70);burst('#ef8e9a',40);cheer();}
async function celebrate(){await travelTo('rally');motion='speech';cheer();launchFireworks();floatText('當選！星灣市的新任首長','#fff1b0');await new Promise(resolve=>{actionRuntime={kind:'rally',elapsed:0,duration:2.8,resolve};});motion='idle';crowdActors.forEach(p=>p.userData.cheer=false);}
function setCandidateName(name){const sm=van.children.find(x=>x.geometry?.type==='PlaneGeometry');if(sm?.material?.map){sm.material.map.dispose();sm.material.map=texture('星灣市・候選人 '+String(name).slice(0,8),'#174d6b');}}
function update(delta){
  const dt=Math.min(Math.max(delta,0),.05),t=clock.elapsedTime;
  flags.forEach(f=>{const a=f.geo.attributes.position.array;for(let i=0;i<a.length/3;i++){const x=f.base[i*3],y=f.base[i*3+1];a[i*3+2]=Math.sin(t*3.1+x*5+f.phase)*.12*(x+.2)+Math.sin(t*1.7+y*3)*.035;}f.geo.attributes.position.needsUpdate=true;f.geo.computeVertexNormals();});
  crowdActors.forEach(p=>{const q=t*p.userData.speed+p.userData.phase;p.position.z=p.userData.homeZ+Math.sin(q*.55)*.55;p.rotation.y=p.userData.cheer?Math.atan2(van.position.x-p.position.x,van.position.z-p.position.z):Math.sin(q*.45)*.22;p.userData.arms.forEach((a,i)=>a.rotation.z=p.userData.cheer?Math.sin(t*10+i*Math.PI)*.85:Math.sin(q*3+i*Math.PI)*.1);p.position.y=p.userData.cheer?Math.abs(Math.sin(t*8+p.userData.phase))*.22:0;if(p.userData.cheerUntil&&performance.now()>p.userData.cheerUntil)p.userData.cheer=false;});
  if(travelRuntime){
    const r=travelRuntime;r.elapsed+=dt;const p=clamp(r.elapsed/r.duration,0,1),e=p*p*(3-2*p);
    van.position.lerpVectors(r.start,r.end,e);van.rotation.y=0;van.position.y=Math.abs(Math.sin(r.elapsed*8))*.035;
    if(candidate){candidate.position.set(van.position.x-1.45,0,van.position.z+.15);candidate.rotation.y=0;}
    const cam=v(van.position.x+8,6.2,van.position.z+9);camera.position.lerp(cam,1-Math.exp(-dt*2.2));
    cameraLook=cameraLook||v(0,1,0);cameraLook.lerp(v(van.position.x,1.5,van.position.z),1-Math.exp(-dt*3));camera.lookAt(cameraLook);
    if(p>=1){const done=r.resolve;travelRuntime=null;done(true);}
  }
  if(candidate){
    const a=candidate.userData.arms,kind=actionRuntime?.kind||motion;
    if(kind==='announce'||kind==='wave'){a[1].rotation.z=-1.15-Math.sin(t*9)*.5;a[0].rotation.z=.2+Math.sin(t*6)*.12;}
    else if(kind==='speech'||kind==='rally'||kind==='debate'){a[0].rotation.z=-.5-Math.sin(t*5)*.25;a[1].rotation.z=-.6+Math.sin(t*4)*.3;}
    else if(kind==='confirm'||kind==='deposit'||kind==='fundraising'||kind==='counting'){a[1].rotation.z=-1.25+Math.sin(t*5)*.12;}
    else if(kind==='greet'){a[0].rotation.z=-.8-Math.sin(t*7)*.28;}
    else if(kind==='rest'){a[0].rotation.z=.3;a[1].rotation.z=-.3;}
    else a.forEach((x,i)=>x.rotation.z=Math.sin(t*2+i*Math.PI)*.035);
  }
  if(actionRuntime){
    const r=actionRuntime;r.elapsed+=dt;
    if(r.kind==='draw'){
      const p=clamp(r.elapsed/r.duration,0,1),wave=Math.sin(r.elapsed*18);
      drawBox.rotation.y=wave*.22;drawBox.userData.lid.rotation.x=-Math.sin(p*Math.PI)*.95;
      drawBall.position.y=1.9+Math.sin(r.elapsed*18)*.22;drawNumberMesh.rotation.y=wave*.15;
      if(r.elapsed-r.lastFlip>.12&&p<1){r.lastFlip=r.elapsed;const oldMap=drawNumberMesh.material.map;drawNumberMesh.material.map=texture('第 '+(1+Math.floor(Math.random()*6))+' 號','#fff5d9','#244b62',256,128);drawNumberMesh.material.needsUpdate=true;oldMap?.dispose();}
      if(p>=1){drawBox.rotation.y=0;drawBox.userData.lid.rotation.x=0;drawBall.position.y=1.9;showNumber(r.number);burst('#f5d27d',28);cheer();const done=r.resolve;actionRuntime=null;motion='idle';actionBusy=false;done(r.number);}
    }else{
      if(r.drive){
        if(!r.start){r.start=van.position.clone();r.end=v(1.8,0,r.targetZ);}
        const p=clamp(r.elapsed/r.duration,0,1),e=p*p*(3-2*p);
        van.position.lerpVectors(r.start,r.end,e);van.position.y=Math.sin(r.elapsed*10)*.045;
        (van.userData.wheels||[]).forEach(w=>w.rotation.x-=dt*9);
        candidate.position.set(van.position.x,2.43+Math.sin(r.elapsed*10)*.05,van.position.z+.1);
        const cam=v(van.position.x+7,6.4,van.position.z+8);camera.position.lerp(cam,1-Math.exp(-dt*2.4));
        cameraLook=cameraLook||v(0,1,0);cameraLook.lerp(v(van.position.x,1.8,van.position.z),1-Math.exp(-dt*3));camera.lookAt(cameraLook);
        crowdActors.forEach(p=>{if(Math.abs(p.position.z-van.position.z)<13)p.userData.cheer=true;});
      }
      if(r.kind==='deposit'||r.kind==='fundraising'){
        candidate.userData.arms[1].rotation.z=-1.2-Math.sin(r.elapsed*7)*.12;
      }
      if(r.elapsed>=r.duration){
        if(r.kind==='rest'){candidate.rotation.y=0;}
        const done=r.resolve;actionRuntime=null;motion='idle';activeAction=null;actionBusy=false;
        crowdActors.forEach(p=>p.userData.cheer=false);lamps.forEach(l=>{if(l.material.emissive)l.material.emissiveIntensity=.9;});
        done(true);
      }
    }
  }
  for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;e.mesh.position.y=e.base+(2.7-e.life)*.55;e.mesh.rotation.y+=dt*.9;e.mesh.material.opacity=clamp(e.life/.5,0,1);if(e.life<=0){world.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.map?.dispose();e.mesh.material.dispose();effects.splice(i,1);}}
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=2.2*dt;p.mesh.material.opacity=clamp(p.life/.35,0,1);if(p.life<=0){world.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();particles.splice(i,1);}}
}
function animate(){if(!renderer)return;requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);update(dt);renderer.render(scene,camera);}
function fallback(error){host.querySelector('canvas')?.remove();const c=document.createElement('canvas');c.width=900;c.height=600;c.style.cssText='width:100%;height:100%;display:block';host.prepend(c);const x=c.getContext('2d');function draw(){const w=c.width,h=c.height;x.clearRect(0,0,w,h);const sky=x.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#76b5d1');sky.addColorStop(.58,'#e7c99e');sky.addColorStop(.59,'#394650');sky.addColorStop(1,'#242e37');x.fillStyle=sky;x.fillRect(0,0,w,h);for(let i=0;i<10;i++){const a=i*100;x.fillStyle=['#d9a27e','#a9bdca','#d7c08e','#b69bb4'][i%4];x.fillRect(a,180+(i%3)*25,80,230);x.fillStyle='#8bc6d7';for(let y=200;y<360;y+=38)for(let z=0;z<2;z++)x.fillRect(a+12+z*32,y,18,20);}x.fillStyle='#303943';x.fillRect(0,430,w,170);x.strokeStyle='#f1d58b';x.setLineDash([35,24]);x.lineWidth=5;x.beginPath();x.moveTo(450,430);x.lineTo(450,600);x.stroke();x.setLineDash([]);x.fillStyle='#fff';x.font='bold 25px sans-serif';x.fillText('星灣市・街道相容模式',24,42);x.fillStyle='#e8f0f2';x.fillRect(380,365,150,70);x.fillStyle='#d64e54';x.fillRect(380,365,150,13);x.fillStyle='#f0a34b';x.beginPath();x.arc(455,335,19,0,Math.PI*2);x.fill();x.fillRect(435,355,40,55);requestAnimationFrame(draw);}draw();window.CityScene={travelTo:async k=>{if(label)label.textContent=names[k]||names.city;return true;},playAction:async()=>true,performAction:async k=>k==='draw'?1:true,drawNumber:async()=>1,launchFireworks:async()=>true,celebrate:async()=>true,setCandidateName:()=>{},get current(){return location;}};window.__electionDebug?.('3D 相容模式啟動',error?.stack||String(error));}
function setup(){if(!T||!host)throw new Error('Three.js 或 #world 不存在');renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;host.querySelector('canvas')?.remove();host.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','星灣市 3D 街道場景');environment();clock=new T.Clock();resize();if(window.ResizeObserver){const ro=new ResizeObserver(resize);ro.observe(host);}else addEventListener('resize',resize);window.CityScene={travelTo,playAction,performAction,drawNumber,launchFireworks,celebrate,setCandidateName,get current(){return location;},get action(){return activeAction;}};cameraLook=v(0,1,0);camera.lookAt(cameraLook);animate();if(label)label.textContent=names.city;if(hint)hint.textContent='城市街道已就緒・可開始你的選戰';}
try{setup();}catch(e){fallback(e);}
})();