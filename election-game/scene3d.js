(() => {
  const T=window.THREE,host=document.getElementById('world');
  const labels={city:'星灣市・城市全景',office:'競選總部',commission:'選委會大樓',nightmarket:'星灣夜市街道',tv:'星灣電視台攝影棚',rally:'大型造勢廣場',fundraiser:'海港會館・募款餐會',newsroom:'市民政策中心',counting:'星灣市開票中心'};
  if(!T||!host){
    const note='3D 函式庫載入失敗，已切換基本遊戲模式。';
    window.__electionDebug?.(note,'window.THREE='+String(!!T));
    document.getElementById('sceneLoading')?.classList.add('done');
    let active='city';
    window.CityScene={
      async travelTo(key){active=key;const n=document.getElementById('locationName'),h=document.getElementById('sceneHint');if(n)n.textContent=labels[key]||'星灣市';if(h)h.textContent='基本模式：3D 場景未載入';await new Promise(r=>setTimeout(r,450));return true;},
      async playAction(){await new Promise(r=>setTimeout(r,650));return true;},
      async drawNumber(){await new Promise(r=>setTimeout(r,850));return 1+Math.floor(Math.random()*6);},
      launchFireworks(){},celebrate(){},get current(){return active;}
    };return;
  }

  const locations={
    city:{pos:[0,0,0],cam:[17,17,25],look:[0,2,0],hint:'彩色街區、競選車隊與市民生活'},
    office:{pos:[-13,0,5],cam:[-7,7,13],look:[-13,2,5],hint:'競選團隊集合與策略會議'},
    commission:{pos:[13,0,-8],cam:[20,7,1],look:[13,2,-8],hint:'候選人登記與公開號次抽籤'},
    nightmarket:{pos:[-18,0,-13],cam:[-10,6,-4],look:[-18,2,-13],hint:'宣傳車沿街前進，與夜市民眾互動'},
    tv:{pos:[18,0,13],cam:[12,6,21],look:[18,2,13],hint:'攝影棚雙講台與現場辯論'},
    rally:{pos:[0,0,-24],cam:[8,10,-13],look:[0,3,-24],hint:'舞台燈光、旗海與群眾歡呼'},
    fundraiser:{pos:[23,0,-17],cam:[30,7,-7],look:[23,2,-17],hint:'支持者餐會與募款交流'},
    newsroom:{pos:[-25,0,17],cam:[-17,7,25],look:[-25,2,17],hint:'政策發表、媒體提問與市民問答'},
    counting:{pos:[0,0,25],cam:[5,8,35],look:[0,2,25],hint:'開票中心與即時票數揭曉'}
  };
  let scene,camera,renderer,clock,cityGroup,candidate,van,vanWheels=[],crowd=[],flags=[],spotlights=[],fireworks=[],numberBoard,drawBox,drawLid,stageLights=[];
  let current='city',motion='idle',motionUntil=0,ready=false,raf=false,worldEffects=[];
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const mat=(color,roughness=.78,metalness=.02,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  function addMesh(parent,geo,material,x=0,y=0,z=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(parent,w,h,d,color,x,y,z,rough=.78){return addMesh(parent,new T.BoxGeometry(w,h,d),mat(color,rough),x,y,z);}
  function makeTextTexture(text,bg='#17445b',fg='#fff3d6'){
    const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,66);
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;return tex;
  }
  function addSign(parent,text,w,x,y,z,bg='#17445b'){
    const m=addMesh(parent,new T.PlaneGeometry(w,.62),new T.MeshBasicMaterial({map:makeTextTexture(text,bg),side:T.DoubleSide}),x,y,z);
    return m;
  }
  function addSky(){
    const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');
    const g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#45a9df');g.addColorStop(.48,'#a8d9ed');g.addColorStop(.78,'#f6d6aa');g.addColorStop(1,'#f4b98e');ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
    for(let i=0;i<8;i++){ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(80+i*145,130+(i%3)*32,85,19,0,0,Math.PI*2);ctx.fill();}
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
    const sky=addMesh(scene,new T.SphereGeometry(180,32,20),new T.MeshBasicMaterial({map:tex,side:T.BackSide}),0,0,0);sky.material.depthWrite=false;
  }
  function makePerson(shirt=0x367f9a,scale=1){
    const g=new T.Group();g.scale.setScalar(scale);
    const skin=mat(0xe9bd9c),cloth=mat(shirt),pants=mat(0x26384b),hair=mat(0x302b2b);
    // Three.js r128 does not include CapsuleGeometry. Build capsule-like limbs
    // from supported cylinders and spheres so NPC creation works on the CDN version.
    const torso=addMesh(g,new T.CylinderGeometry(.22,.22,.48,12),cloth,0,.82,0);
    addMesh(g,new T.SphereGeometry(.22,12,10),cloth,0,1.06,0);
    addMesh(g,new T.SphereGeometry(.22,12,10),cloth,0,.58,0);
    const head=addMesh(g,new T.SphereGeometry(.19,14,12),skin,0,1.42,0);head.scale.set(.9,1.08,.9);
    addMesh(g,new T.SphereGeometry(.195,12,8),hair,0,1.53,-.035).scale.set(1,.55,1);
    const leftLeg=addMesh(g,new T.BoxGeometry(.13,.42,.15),pants,-.105,.28,0);
    const rightLeg=addMesh(g,new T.BoxGeometry(.13,.42,.15),pants,.105,.28,0);
    function makeArm(parent,side){
      const arm=new T.Group();arm.position.set(side*.25,1.02,0);parent.add(arm);
      const upper=addMesh(arm,new T.CylinderGeometry(.075,.075,.34,10),cloth,0,-.2,0);
      upper.rotation.z=side*.25;
      addMesh(arm,new T.SphereGeometry(.075,10,8),cloth,0,-.03,0);
      addMesh(arm,new T.SphereGeometry(.075,10,8),cloth,0,-.37,0);
      return arm;
    }
    const leftArm=makeArm(g,-1);
    const rightArm=makeArm(g,1);
    g.userData={leftArm,rightArm,leftLeg,rightLeg,head,torso,phase:Math.random()*6.28,baseY:0};
    return g;
  }
  function addBuilding(x,z,w,h,d,color,label,accent){
    const g=new T.Group();g.position.set(x,0,z);scene.add(g);
    box(g,w,h,d,color,0,h/2,0);
    box(g,w+.28,.22,d+.28,accent||0x42566a,0,h+.11,0);
    for(let yy=1.05;yy<h-.4;yy+=1.25)for(let xx=-w/2+.48;xx<w/2-.2;xx+=1.05){
      const win=box(g,.42,.48,.035,0xc5e8ed,xx,yy,d/2+.025,.25);win.material.emissive=new T.Color(0x456b78);win.material.emissiveIntensity=.18;
    }
    if(label){
      box(g,Math.min(w*.86,6),.72,.13,0x173e58,0,h*.69,d/2+.09);
      const sign=addSign(g,label,Math.min(w*.84,5.8),0,h*.69+.02,d/2+.17,'#17445b');sign.scale.y=1.05;
    }
    return g;
  }
  function road(x,z,w,d,horizontal=true){
    box(scene,w,.09,d,0x303943,x,.045,z,.98);
    box(scene,w,.11,.18,0x1c2731,x,.1,z-d/2+.2);
    box(scene,w,.11,.18,0x1c2731,x,.1,z+d/2-.2);
    if(horizontal){for(let xx=x-w/2+2;xx<x+w/2-1;xx+=4)box(scene,1.75,.025,.13,0xf4df9e,xx,.105,z,.5);}
    else{for(let zz=z-d/2+2;zz<z+d/2-1;zz+=4)box(scene,.13,.025,1.75,0xf4df9e,x,.105,zz,.5);}
    for(let side of [-1,1])for(let zz=z-d/2+1;zz<z+d/2-1;zz+=7)if(!horizontal)box(scene,.55,.04,.13,0xf7f2dc,x+side*.8,.12,zz);
  }
  function addFlag(x,z,color=0xe94f62,scale=1){
    const pole=addMesh(scene,new T.CylinderGeometry(.045,.06,3.6,8),mat(0x526271),x,1.8,z);
    const cloth=addMesh(scene,new T.PlaneGeometry(1.45,.78,8,5),new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.9}),x+.72,2.85,z);
    cloth.userData.flag=true;cloth.userData.phase=Math.random()*6;cloth.scale.setScalar(scale);flags.push(cloth);
    return {pole,cloth};
  }
  function makeVan(){
    const g=new T.Group();
    box(g,3.5,.72,1.65,0x167d9c,0,1,0,.35);
    box(g,1.45,.82,1.48,0xd9edf0,-.6,1.72,0,.28);
    box(g,.9,.58,.04,0x9dd9e4,-.6,1.75,.76,.2);
    box(g,1.15,.4,.05,0xf3d38c,.55,1.3,.84,.4);
    addSign(g,'星灣市民車隊',1.3,.55,1.31,.875,'#b64c4c');
    for(const x of [-1.15,1.15])for(const z of [-.88,.88]){
      const w=addMesh(g,new T.CylinderGeometry(.34,.34,.2,18),mat(0x202a33),x,.43,z);w.rotation.x=Math.PI/2;vanWheels.push(w);
      addMesh(g,new T.CylinderGeometry(.16,.16,.205,16),mat(0xb9c6cb),x,.43,z).rotation.x=Math.PI/2;
    }
    box(g,1.5,.16,1.35,0x0f536c,0,2.25,0);
    const speaker=mat(0x202936);for(const x of [-.5,.5])addMesh(g,new T.CylinderGeometry(.22,.22,.22,14),speaker,x,2.48,0).rotation.x=Math.PI/2;
    g.position.set(-13,0,7);scene.add(g);return g;
  }
  function createCandidate(){
    const g=makePerson(0x176c91,1.28);g.position.set(-13,2.35,7);scene.add(g);
    // podium-like safety rail on campaign vehicle is separate, candidate stands visibly above roof
    return g;
  }
  function makeCrowd(){
    const palette=[0xe7a56b,0x5c91ad,0x9d7190,0x6d9878,0xe0cf8c,0x7581b0];
    for(let i=0;i<66;i++){
      const p=makePerson(palette[i%palette.length],.78+Math.random()*.22);
      const side=i%2===0?-1:1,row=Math.floor(i/2);
      p.position.set(side*(7+Math.random()*3),0,-22+row*.62+(Math.random()-.5)*.4);
      p.userData.baseY=0;scene.add(p);crowd.push(p);
    }
  }
  function createStage(){
    box(scene,16,.7,4,0x29364e,0,.35,-27);
    box(scene,15,.25,.35,0xe3b85e,0,3.9,-28.7);
    box(scene,15,3,.25,0x214f70,0,2.25,-29);
    addSign(scene,'星灣市・市民之夜',10,0,2.3,-28.82,'#164f70');
    for(let i=0;i<8;i++){
      const light=addMesh(scene,new T.CylinderGeometry(.12,.12,.28,12),mat(0xffd36d),-6+i*1.7,4.1,-28);
      const sp=new T.SpotLight([0xffd36d,0x70d8ed,0xff7eaa,0xb69cff][i%4],2.6,42,Math.PI/7,.4,1);
      sp.position.set(-7+i*2,8,-27);sp.target.position.set(0,1,-18);scene.add(sp,sp.target);spotlights.push(sp);stageLights.push({mesh:light,light:sp,phase:i});
    }
  }
  function createStudio(){
    box(scene,14,.18,10,0x26334b,18,.12,13);
    box(scene,14,5,.2,0x173b5b,18,2.6,8);
    box(scene,13,.12,.18,0x67d9e8,18,4.9,7.85);
    addSign(scene,'STAR BAY LIVE',7,18,3.7,7.82,'#164a6a');
    for(const x of [14,22]){
      box(scene,1.8,1.5,1.1,0x6b8296,x,.85,12);
      box(scene,1.5,.16,.8,0xe5c579,x,1.65,12);
      addMesh(scene,new T.CylinderGeometry(.12,.12,.16,12),mat(0x8ddce4),x,1.8,12);
    }
    for(let i=0;i<4;i++){const sp=new T.SpotLight(0x9cecff,2.4,25,Math.PI/6,.4,1);sp.position.set(12+i*4,8,13);sp.target.position.set(18,1,13);scene.add(sp,sp.target);spotlights.push(sp);}
  }
  function createDrawStage(){
    box(scene,8,.35,5,0x3a526b,13,.18,-8);
    box(scene,2.8,1.05,1.8,0x8d6549,13,.9,-8,.48);
    drawBox=new T.Group();drawBox.position.set(13,1.65,-8);scene.add(drawBox);
    box(drawBox,1.25,.95,1.25,0x9a704c,0,0,0,.45);
    drawLid=box(drawBox,1.35,.18,1.35,0xc08d5b,0,.52,0,.4);
    const knob=addMesh(drawBox,new T.SphereGeometry(.12,10,8),mat(0xf3d18a),0,.66,.1);
    numberBoard=new T.Mesh(new T.PlaneGeometry(1.8,1.25),new T.MeshBasicMaterial({map:makeTextTexture('抽籤中','#173b59','#ffe29a'),side:T.DoubleSide}));
    numberBoard.position.set(13,3.1,-9.1);scene.add(numberBoard);
  }
  function createDecor(){
    // trees, sidewalk planters, storefronts and campaign pennants
    for(let i=0;i<24;i++){
      const x=(Math.random()-.5)*76,z=(Math.random()-.5)*68;
      if(Math.abs(x)<9||Math.abs(z)<6)continue;
      addMesh(scene,new T.CylinderGeometry(.1,.16,1.25,7),mat(0x79573e),x,.62,z);
      addMesh(scene,new T.SphereGeometry(.8,10,9),mat([0x4b8065,0x5e9068,0x648b72][i%3]),x,1.65,z);
    }
    for(let i=0;i<9;i++){
      const x=-24+i*2.6;
      box(scene,1.55,1.15,1.35,[0xc36d51,0xe0ae5d,0x57939b][i%3],x,.58,-16);
      box(scene,1.7,.14,1.48,0xf5d89a,x,1.22,-16);
      addSign(scene,['小吃','茶飲','星灣市集'][i%3],1.35,x,1.4,-15.3,'#8c4141');
    }
    for(let i=0;i<15;i++){const x=-27+i*3.8;addFlag(x,-11,[0xf05d65,0xf1c45c,0x45a9bb,0x8a79c4][i%4],.8);}
    for(let i=0;i<10;i++){const x=-18+i*4;addFlag(x,-23,[0xf05d65,0xf1c45c,0x45a9bb][i%3],.95);}
    // road lamps
    for(let i=0;i<12;i++){
      const x=-30+i*5;
      addMesh(scene,new T.CylinderGeometry(.045,.065,4,8),mat(0x465767),x,2,-5);
      addMesh(scene,new T.SphereGeometry(.16,10,8),mat(0xffe4a8,.4,.05,{emissive:0xffbd65,emissiveIntensity:.35}),x,4,-5);
    }
  }
  function setup(){
    try{
      scene=new T.Scene();scene.background=new T.Color(0x8bc5df);scene.fog=new T.Fog(0x9bc8d9,85,165);
      addSky();
      camera=new T.PerspectiveCamera(48,1,.1,280);camera.position.set(...locations.city.cam);camera.lookAt(...locations.city.look);
      renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;host.insertBefore(renderer.domElement,host.firstChild);
      clock=new T.Clock();scene.add(new T.HemisphereLight(0xdff5ff,0x53645d,1.35));
      const sun=new T.DirectionalLight(0xffe6c4,2.4);sun.position.set(-35,55,28);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;sun.shadow.bias=-.00025;scene.add(sun);
      const ground=addMesh(scene,new T.PlaneGeometry(190,190),mat(0x78977f),0,0,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
      road(0,0,100,10,true);road(-5,-10,8,82,false);road(13,10,8,78,false);road(0,22,92,8,true);road(-20,0,8,65,false);
      addBuilding(-13,5,9,9,8,0xe0b58d,'競選總部',0x775b53);
      addBuilding(13,-8,10,13,9,0x91b7c9,'選委會',0x536c84);
      addBuilding(-18,-13,11,6,8,0xe5b36f,'星灣夜市',0x9d684d);
      addBuilding(18,13,11,9,9,0x739bb4,'星灣電視台',0x405d79);
      addBuilding(0,-24,18,8,13,0xd2a0a5,'造勢廣場',0x81566d);
      addBuilding(23,-17,11,8,9,0xd5b88b,'海港會館',0x8c7252);
      addBuilding(-25,17,11,8,9,0x8db6a4,'市民政策中心',0x547a70);
      addBuilding(0,25,17,10,11,0x879dbd,'開票中心',0x4f6381);
      for(let i=0;i<27;i++){const x=(Math.random()-.5)*90,z=(Math.random()-.5)*86;if(Math.abs(x)<9||Math.abs(z)<7)continue;addBuilding(x,z,3+Math.random()*4,5+Math.random()*13,3+Math.random()*4,[0xc58e76,0x8da9b2,0xb5a17e,0x8e91b0,0x7b9c87][i%5],'',[0x596b78,0x6d7e8a,0x7a685d][i%3]);}
      createDecor();makeCrowd();createStage();createStudio();createDrawStage();
      for(let i=0;i<30;i++){const p=makePerson([0x4c879c,0xb47e69,0x6d789b,0x829b71,0xb59a5e][i%5],.82);p.position.set((Math.random()-.5)*65,0,(Math.random()-.5)*62);scene.add(p);crowd.push(p);}
      van=makeVan();candidate=createCandidate();
      window.addEventListener('resize',resize);resize();ready=true;document.getElementById('sceneLoading')?.classList.add('done');
      if(!raf){raf=true;requestAnimationFrame(animate);}
    }catch(error){fallback(error);}
  }
  function fallback(error){
    console.error('[CityScene] 建立場景失敗：',error);window.__electionDebug?.('3D 場景建立失敗',error?.stack||String(error));
    try{
      scene=new T.Scene();scene.background=new T.Color(0x9bc8df);camera=new T.PerspectiveCamera(48,1,.1,250);camera.position.set(...locations.city.cam);camera.lookAt(0,0,0);
      renderer=renderer||new T.WebGLRenderer({antialias:true});host.insertBefore(renderer.domElement,host.firstChild);
      scene.add(new T.HemisphereLight(0xffffff,0x65705e,1.5));const sun=new T.DirectionalLight(0xffe4c2,2);sun.position.set(-20,40,20);scene.add(sun);
      const floor=addMesh(scene,new T.PlaneGeometry(150,150),mat(0x77927c));floor.rotation.x=-Math.PI/2;
      road(0,0,80,9,true);for(let i=0;i<12;i++)addBuilding((i-6)*8,-10,5,5+(i%4)*2,6,[0xc58e76,0x8da9b2,0xb5a17e][i%3],'');
      van=makeVan();candidate=createCandidate();resize();ready=true;if(!raf){raf=true;requestAnimationFrame(animate);}
    }catch(e){window.__electionDebug?.('精簡 3D 場景也無法建立',e?.stack||String(e));}
    document.getElementById('sceneLoading')?.classList.add('done');
  }
  function resize(){if(!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  function smoothMove(obj,to,duration=1100){
    return new Promise(resolve=>{if(!obj){resolve();return;}const from=obj.position.clone(),target=v(...to),start=performance.now();
      function tick(now){const p=Math.min((now-start)/duration,1),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;obj.position.lerpVectors(from,target,e);if(p<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);
    });
  }
  function smoothCamera(to,look,duration=1200){
    return new Promise(resolve=>{const from=camera.position.clone(),target=v(...to),startLook=camera.userData.lookAt||v(0,1,0),targetLook=v(...look),start=performance.now();
      function tick(now){const p=Math.min((now-start)/duration,1),e=1-Math.pow(1-p,3);camera.position.lerpVectors(from,target,e);const focus=startLook.clone().lerp(targetLook,e);camera.lookAt(focus);camera.userData.lookAt=focus;if(p<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);
    });
  }
  async function driveRoute(place){
    const origin=van.position.clone(),end=v(place[0]+1.4,0,place[2]+2.8);
    const mid=origin.clone().lerp(end,.5).add(v(0,0,-3.5));
    const start=performance.now(),duration=1900;
    await new Promise(resolve=>{function tick(now){const p=Math.min((now-start)/duration,1),e=p*p*(3-2*p);const a=origin.clone().lerp(mid,e),b=mid.clone().lerp(end,e);van.position.copy(a.lerp(b,e));candidate.position.set(van.position.x,2.35,van.position.z);van.rotation.y=Math.atan2(end.x-origin.x,end.z-origin.z);candidate.rotation.y=van.rotation.y;camera.position.lerpVectors(v(origin.x+7,7,origin.z+9),v(end.x+7,7,end.z+9),e);camera.lookAt(van.position.x,1.6,van.position.z);if(p<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
    van.position.copy(end);candidate.position.set(end.x,2.35,end.z);
    vanWheels.forEach(w=>w.rotation.z+=8);
  }
  async function travelTo(key){
    const place=locations[key]||locations.city;current=key;motion='idle';motionUntil=0;
    try{
      if(!ready){document.getElementById('locationName').textContent=labels[key]||labels.city;return true;}
      const movingCampaign=key==='nightmarket'||key==='rally';
      if(movingCampaign){
        await driveRoute(place.pos);
        await smoothCamera(place.cam,place.look,700);
      }else{
        const target=place.pos;
        await Promise.all([
          smoothMove(van,[target[0]+1.5,0,target[2]+2.6],1250),
          smoothMove(candidate,[target[0]-1.2,2.35,target[2]+2.6],1250),
          smoothCamera(place.cam,place.look,1350)
        ]);
      }
      document.getElementById('locationName').textContent=labels[key]||labels.city;
      document.getElementById('sceneHint').textContent=place.hint;
      const camStatus=document.getElementById('cameraStatus');if(camStatus)camStatus.textContent='CAM: '+key.toUpperCase();
      stageLights.forEach(x=>x.light.intensity=key==='rally'?4.4:2.6);
      if(key==='rally')crowd.forEach(p=>{if(p.position.z>-19&&p.position.z<-12)p.userData.cheer=true;});
      return true;
    }catch(error){console.error('[CityScene] travelTo:',error);window.__electionDebug?.('場景移動失敗',error?.stack||String(error));return false;}
  }
  async function playAction(kind='idle'){
    motion=kind;motionUntil=performance.now()+((kind==='speech'||kind==='draw')?1900:1350);
    if(kind==='rally'){crowd.forEach(p=>p.userData.cheer=true);stageLights.forEach(x=>x.light.intensity=5);}
    if(kind==='debate'){motionUntil=performance.now()+2100;}
    await new Promise(r=>setTimeout(r,kind==='speech'||kind==='debate'?1850:kind==='draw'?1500:1200));
    if(kind==='rally')crowd.forEach(p=>p.userData.cheer=false);
    motion='idle';return true;
  }
  async function drawNumber(){
    if(!drawBox||!numberBoard){await new Promise(r=>setTimeout(r,900));return 1+Math.floor(Math.random()*6);}
    const number=1+Math.floor(Math.random()*6);motion='draw';const start=performance.now();
    await new Promise(resolve=>{function tick(now){const p=Math.min((now-start)/1500,1);drawBox.rotation.y=Math.sin(p*Math.PI*8)*.18;drawLid.rotation.x=-Math.sin(p*Math.PI)*.8;if(candidate){candidate.position.y=2.35+Math.sin(p*Math.PI*5)*.15;candidate.userData.rightArm.rotation.x=-Math.sin(p*Math.PI*8)*.65;}if(p<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
    drawBox.rotation.y=0;drawLid.rotation.x=0;candidate.position.y=2.35;
    numberBoard.material.map.dispose();numberBoard.material.map=makeTextTexture('第 '+number+' 號','#173b59','#ffe29a');numberBoard.material.needsUpdate=true;
    motion='idle';return number;
  }

  function showActionBanner(text,color='#ffe29a'){
    if(!scene)return;
    const cv=document.createElement('canvas');cv.width=640;cv.height=128;const ctx=cv.getContext('2d');
    ctx.fillStyle='rgba(13,38,57,.88)';ctx.fillRect(0,0,640,128);ctx.strokeStyle=color;ctx.lineWidth=5;ctx.strokeRect(4,4,632,120);
    ctx.fillStyle=color;ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,66);
    const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
    const mesh=addMesh(scene,new T.PlaneGeometry(5.4,1.08),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),candidate?candidate.position.x:0,candidate?candidate.position.y+2.25:4,candidate?candidate.position.z:0);
    mesh.userData.baseY=mesh.position.y;worldEffects.push({mesh,life:2.4});
  }
  function cheerCrowd(duration=1900){crowd.forEach(p=>p.userData.cheer=true);setTimeout(()=>crowd.forEach(p=>p.userData.cheer=false),duration);}
  async function performAction(kind='greet'){
    if(kind==='draw'){showActionBanner('公開號次抽籤');return await drawNumber();}
    if(kind==='announce'){showActionBanner('正式宣布參選');cheerCrowd();return await playAction('speech');}
    if(kind==='deposit'){showActionBanner('候選人登記・保證金完成');return await playAction('greet');}
    if(kind==='fundraising'){showActionBanner('募款餐會・支持力量集結');cheerCrowd(1500);return await playAction('greet');}
    if(kind==='parade'){if(current!=='nightmarket')await travelTo('nightmarket');showActionBanner('競選車隊沿街出發','#9de9f1');cheerCrowd(2400);return await playAction('wave');}
    if(kind==='rest'){showActionBanner('總部休息・恢復體力','#a9e7c4');return await playAction('rest');}
    if(kind==='counting'){showActionBanner('星灣市・正式開票');cheerCrowd(1700);return await playAction('counting');}
    if(kind==='debate'){showActionBanner('電視辯論・現場直播','#9de9f1');return await playAction('debate');}
    if(kind==='rally'){showActionBanner('造勢晚會・市民集結');cheerCrowd(2500);return await playAction('rally');}
    if(kind==='speech'){showActionBanner('候選人發表談話','#9de9f1');return await playAction('speech');}
    if(kind==='wave'){showActionBanner('候選人向市民揮手','#9de9f1');cheerCrowd(1800);return await playAction('wave');}
    if(kind==='greet'){showActionBanner('候選人與市民互動','#9de9f1');cheerCrowd(1200);return await playAction('greet');}
    return await playAction(kind);
  }

  function launchFireworks(){
    if(!scene)return;
    for(let i=0;i<18;i++){const color=[0xffd36e,0x7ce6e1,0xff8e9b,0xb5a2ff][i%4];const m=addMesh(scene,new T.SphereGeometry(.13+Math.random()*.1,8,8),new T.MeshBasicMaterial({color}), (Math.random()-.5)*22,7+Math.random()*7,24+(Math.random()-.5)*14);fireworks.push({mesh:m,life:2.1+Math.random()});}
  }
  function celebrate(){launchFireworks();motion='speech';motionUntil=performance.now()+2600;crowd.forEach(p=>p.userData.cheer=true);setTimeout(()=>crowd.forEach(p=>p.userData.cheer=false),2600);}
  function animate(){
    requestAnimationFrame(animate);if(!renderer||!scene||!camera)return;
    const t=clock.getElapsedTime(),dt=Math.min(clock.getDelta(),.05),active=performance.now()<motionUntil;
    crowd.forEach(p=>{p.position.y=p.userData.cheer&&active?Math.abs(Math.sin(t*9+p.userData.phase))*.22:Math.abs(Math.sin(t*3+p.userData.phase))*.025;p.rotation.z=p.userData.cheer&&active?Math.sin(t*8+p.userData.phase)*.08:0;});
    flags.forEach(f=>{const a=f.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setZ(i,Math.sin(t*3+x*3+f.userData.phase)*.12*(x+.7));}a.needsUpdate=true;f.geometry.computeVertexNormals();});
    if(candidate&&active){
      const d=candidate.userData;
      if(motion==='wave'){d.rightArm.rotation.z=-Math.abs(Math.sin(t*7))*.95;candidate.rotation.y=Math.sin(t*2)*.12;}
      else if(motion==='speech'||motion==='debate'){d.rightArm.rotation.z=-.65-Math.sin(t*5)*.22;d.leftArm.rotation.z=.3+Math.sin(t*4)*.12;candidate.rotation.y=Math.sin(t*3)*.08;}
      else if(motion==='greet'){d.rightArm.rotation.x=-.7+Math.sin(t*6)*.15;}
    }else if(candidate){candidate.userData.rightArm.rotation.set(0,0,0);candidate.userData.leftArm.rotation.set(0,0,0);candidate.rotation.y=0;}
    if(van){van.position.y=.025*Math.sin(t*5);vanWheels.forEach(w=>{w.rotation.z+=dt*1.2;});}
    stageLights.forEach((x,i)=>{x.light.target.position.x=Math.sin(t*.8+i)*8;x.light.intensity=current==='rally'?3.7+Math.sin(t*7+i)*1.2:2.4;});
    fireworks=fireworks.filter(f=>{f.life-=dt;f.mesh.position.y+=dt*3.5;if(f.life<=0){scene.remove(f.mesh);f.mesh.geometry.dispose();f.mesh.material.dispose();return false;}return true;});
    worldEffects=worldEffects.filter(e=>{e.life-=dt;e.mesh.position.y=e.mesh.userData.baseY+(2.4-e.life)*.65;e.mesh.material.opacity=Math.max(0,Math.min(1,e.life/.45));if(e.life<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.map.dispose();e.mesh.material.dispose();return false;}return true;});
    renderer.render(scene,camera);
  }
  window.CityScene={travelTo,playAction,performAction,drawNumber,launchFireworks,celebrate,get current(){return current;}};
  try{setup();}catch(error){fallback(error);}
})();