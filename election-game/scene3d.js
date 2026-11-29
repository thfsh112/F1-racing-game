(() => {
  const T = window.THREE, host = document.getElementById('world');
  if (!T || !host) {
    const note='3D 函式庫載入失敗，已切換基本遊戲模式。';console.error(note);window.__electionDebug?.(note,'window.THREE='+String(!!T));document.getElementById('sceneLoading')?.classList.add('done');
    window.CityScene={async travelTo(key){const labels={office:'競選總部',commission:'選委會大樓',nightmarket:'星灣夜市街道',tv:'星灣電視台攝影棚',rally:'大型造勢廣場',fundraiser:'海港會館・募款餐會',newsroom:'市民政策中心',counting:'星灣市開票中心'};const n=document.getElementById('locationName'),h=document.getElementById('sceneHint');if(n)n.textContent=labels[key]||'星灣市';if(h)h.textContent='基本模式：3D 場景未載入';return true;},async playAction(){await new Promise(r=>setTimeout(r,250));return true;},async drawNumber(){return true;},launchFireworks(){},celebrate(){},get current(){return 'city';}};return;
  }
  const locations = {
    city:{label:'星灣市・城市全景',hint:'俯瞰整座虛構城市',pos:[0,0,0],cam:[17,18,24]},
    office:{label:'競選總部',hint:'團隊正在整理競選行程',pos:[-13,0,4],cam:[-7,8,12]},
    commission:{label:'選委會大樓',hint:'候選人登記與號次抽籤',pos:[13,0,-8],cam:[20,8,0]},
    nightmarket:{label:'星灣夜市街道',hint:'與市民面對面交流',pos:[-18,0,-13],cam:[-10,7,-5]},
    tv:{label:'星灣電視台攝影棚',hint:'政策辯論現場',pos:[18,0,13],cam:[12,7,20]},
    rally:{label:'大型造勢廣場',hint:'夜間造勢與群眾互動',pos:[0,0,-24],cam:[8,12,-14]},
    fundraiser:{label:'海港會館・募款餐會',hint:'與支持者交流理念',pos:[23,0,-17],cam:[30,8,-7]},
    newsroom:{label:'市民政策中心',hint:'政策說明與媒體提問',pos:[-25,0,17],cam:[-17,8,25]},
    counting:{label:'星灣市開票中心',hint:'決戰日・即時開票',pos:[0,0,25],cam:[5,9,34]}
  };
  let scene,camera,renderer,clock,candidate,van,people=[],lamps=[],spotlights=[],initialized=false;
  let current='city', action='idle', fireworks=[];
  const material=(color,roughness=.8,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness});
  function addBox(parent,w,h,d,color,x,y,z,rough=.8){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color,rough));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function makePerson(color=0x57889b){
    const g=new T.Group(),body=new T.Mesh(new T.CylinderGeometry(.2,.24,.58,10),material(color)),head=new T.Mesh(new T.SphereGeometry(.17,12,10),material(0xe5bd9d));
    body.position.y=.53;head.position.y=.99;g.add(body,head);
    const legs=material(0x29394a);for(let i=0;i<2;i++){const l=new T.Mesh(new T.BoxGeometry(.12,.38,.13),legs);l.position.set(i?.1:-.1,.19,0);g.add(l);}
    g.userData={phase:Math.random()*6.28,dir:Math.random()*6.28,speed:.2+Math.random()*.45};return g;
  }
  function addBuilding(x,z,w,h,d,color,label){
    const g=new T.Group();g.position.set(x,0,z);scene.add(g);
    addBox(g,w,h,d,color,0,h/2,0);addBox(g,w+.25,.2,d+.25,0x35495d,0,h+.1,0);
    for(let y=1.2;y<h-.5;y+=1.35)for(let xx=-w/2+.55;xx<w/2-.3;xx+=1.15){
      const win=new T.Mesh(new T.BoxGeometry(.46,.52,.035),new T.MeshStandardMaterial({color:0xc6e2e9,emissive:0x608b9a,emissiveIntensity:.18}));
      win.position.set(xx,y,d/2+.025);g.add(win);
    }
    if(label){addBox(g,Math.min(w*.82,5),.56,.12,0x1c4056,0,h*.72,d/2+.09);
      const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#e4f4f5';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillText(label,256,83);
      const tex=new T.CanvasTexture(c);const sign=new T.Mesh(new T.PlaneGeometry(Math.min(w*.82,5),.56),new T.MeshBasicMaterial({map:tex,transparent:true}));sign.position.set(0,h*.72,d/2+.16);g.add(sign);}
    return g;
  }
  function addRoad(x,z,w,d){
    const r=new T.Mesh(new T.BoxGeometry(w,.08,d),material(0x303e4b));r.position.set(x,.04,z);r.receiveShadow=true;scene.add(r);
    if(w>d){for(let xx=x-w/2+2;xx<x+w/2;xx+=4)addBox(scene,1.5,.025,.1,0xd5c9a5,xx,.09,z);}
    else{for(let zz=z-d/2+2;zz<z+d/2;zz+=4)addBox(scene,.1,.025,1.5,0xd5c9a5,x,.09,zz);}
  }
  function createVan(){
    const g=new T.Group();addBox(g,2.8,.58,1.35,0x247e9e,0,.8,0,.38);addBox(g,1.2,.58,1.12,0xc8e5e7,-.18,1.35,0,.3);
    for(const x of [-.9,.9])for(const z of [-.72,.72]){const w=new T.Mesh(new T.CylinderGeometry(.31,.31,.18,14),material(0x202a33));w.rotation.x=Math.PI/2;w.position.set(x,.36,z);g.add(w);}
    addBox(g,1.55,.35,.04,0xf0d18b,.15,1.43,.59);g.position.set(-13,0,8);scene.add(g);return g;
  }
  function fallbackScene(error){
    console.error('[CityScene] 3D 初始化失敗，嘗試建立精簡 3D 城市：',error);
    try {
      if(T){
        if(!scene){scene=new T.Scene();}
        scene.clear();
        scene.background=new T.Color(0x9ebbc8);
        if(!camera){camera=new T.PerspectiveCamera(48,1,.1,250);}
        camera.position.set(...locations.city.cam);camera.lookAt(0,0,0);
        if(!renderer){
          renderer=new T.WebGLRenderer({antialias:true,alpha:false});
          renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
          host.insertBefore(renderer.domElement,host.firstChild);
        }
        if(!clock)clock=new T.Clock();
        scene.add(new T.HemisphereLight(0xd9efff,0x59656c,1.2));
        const sun=new T.DirectionalLight(0xffe5bf,1.8);sun.position.set(-25,40,20);scene.add(sun);
        const ground=new T.Mesh(new T.PlaneGeometry(160,160),material(0x758b7c));ground.rotation.x=-Math.PI/2;scene.add(ground);
        addRoad(0,0,95,9);
        const simpleBuildings=[[-13,4,8,8,7,0xc2a58a],[13,-8,9,12,8,0x879eaf],[-18,-13,10,5,7,0xd2a06b],[18,13,10,8,8,0x627f9c],[0,-24,18,7,12,0x8b879e],[0,25,16,9,10,0x738a9e]];
        simpleBuildings.forEach(([x,z,w,h,d,color])=>{try{addBox(scene,w,h,d,color,x,h/2,z);}catch(itemError){console.warn('[CityScene] 略過故障建築：',itemError);}});
        renderer.setSize(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),false);
        renderer.render(scene,camera);
        initialized=true;
        requestAnimationFrame(animate);
        document.getElementById('sceneLoading')?.classList.add('done');
        return;
      }
    } catch(fallback3DError){console.error('[CityScene] 精簡 3D 城市建立失敗，改用 2D 備援：',fallback3DError);}
    try {
      if(!host.querySelector('canvas.city-fallback')){
        const c=document.createElement('canvas');c.className='city-fallback';c.width=960;c.height=560;c.style.cssText='position:absolute;inset:0;width:100%;height:100%;';
        const ctx=c.getContext('2d');
        if(ctx){const sky=ctx.createLinearGradient(0,0,0,560);sky.addColorStop(0,'#8db8cb');sky.addColorStop(.62,'#d6c2a3');sky.addColorStop(1,'#647c78');ctx.fillStyle=sky;ctx.fillRect(0,0,960,560);
          for(let i=0;i<24;i++){const x=(i*97)%960,w=35+(i*13)%45,h=90+(i*31)%220;ctx.fillStyle=['#6e8795','#87999a','#9c8d86','#718b83'][i%4];ctx.fillRect(x,330-h,w,h);ctx.fillStyle='#f4d99c';for(let yy=350-h;yy<315;yy+=28)for(let xx=x+8;xx<x+w-5;xx+=18)ctx.fillRect(xx,yy,8,12);}
          ctx.fillStyle='#33434d';ctx.fillRect(0,410,960,80);ctx.fillStyle='#e7d5a8';for(let x=0;x<960;x+=70)ctx.fillRect(x,448,36,5);
          ctx.fillStyle='#f7fbff';ctx.font='bold 24px sans-serif';ctx.fillText('星灣市・城市全景',28,48);
        }
        host.insertBefore(c,host.firstChild);
      }
    } catch(fallbackError){console.error('[CityScene] 基本畫面也無法建立：',fallbackError);}
    document.getElementById('sceneLoading')?.classList.add('done');
    initialized=false;
  }
  function setup(){
    try {
    scene=new T.Scene();scene.background=new T.Color(0x9ebbc8);scene.fog=new T.Fog(0x9ebbc8,48,125);
    camera=new T.PerspectiveCamera(48,1,.1,250);camera.position.set(...locations.city.cam);camera.lookAt(0,0,0);
    renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.insertBefore(renderer.domElement,host.firstChild);
    clock=new T.Clock();scene.add(new T.HemisphereLight(0xd9efff,0x59656c,1.15));
    const sun=new T.DirectionalLight(0xffe5bf,2.1);sun.position.set(-28,42,25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;sun.shadow.bias=-.0002;scene.add(sun);
    const ground=new T.Mesh(new T.PlaneGeometry(160,160),material(0x758b7c));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
    addRoad(0,0,95,9);addRoad(-5,-10,8,78);addRoad(13,10,8,74);addRoad(0,22,88,7);addRoad(-20,0,7,60);
    addBuilding(-13,4,8,8,7,0xc2a58a,'競選總部');addBuilding(13,-8,9,12,8,0x879eaf,'選委會');
    addBuilding(-18,-13,10,5,7,0xd2a06b,'星灣夜市');addBuilding(18,13,10,8,8,0x627f9c,'星灣電視台');
    addBuilding(0,-24,18,7,12,0x8b879e,'造勢廣場');addBuilding(23,-17,10,7,8,0xb59b79,'海港會館');
    addBuilding(-25,17,10,7,8,0x789c9a,'市民政策中心');addBuilding(0,25,16,9,10,0x738a9e,'開票中心');
    for(let i=0;i<34;i++){const x=(Math.random()-.5)*88,z=(Math.random()-.5)*88;if(Math.abs(x)<9||Math.abs(z)<7)continue;addBuilding(x,z,3+Math.random()*4,4+Math.random()*12,3+Math.random()*4,[0x8898a2,0x9b9b8c,0x9e8790,0x6f8790][i%4],'');}
    for(let i=0;i<7;i++){const x=-23+i*1.7;addBox(scene,1.3,1.1,1.2,[0xb46c50,0xd7a45c,0x5b8d91][i%3],x,.6,-17);addBox(scene,1.55,.13,1.4,0xe6c58a,x,1.25,-17);}
    for(let i=0;i<30;i++){const x=(Math.random()-.5)*75,z=(Math.random()-.5)*75;if(Math.abs(x)<7&&Math.abs(z)<7)continue;const trunk=new T.Mesh(new T.CylinderGeometry(.12,.18,1.4,7),material(0x735a45));trunk.position.set(x,.7,z);scene.add(trunk);const crown=new T.Mesh(new T.SphereGeometry(.85,9,8),material(0x4c7864));crown.position.set(x,1.8,z);crown.castShadow=true;scene.add(crown);}
    for(let i=0;i<8;i++){const x=-28+i*8;addBox(scene,.12,4,.12,0x34414c,x,2,-4);const lamp=new T.PointLight(0xffd59a,.55,11);lamp.position.set(x,4,-4);scene.add(lamp);lamps.push(lamp);}
    for(let i=0;i<4;i++){const sp=new T.SpotLight(0x9adfff,1.8,48,Math.PI/8,.35,1.5);sp.position.set(-12+i*8,17,-26);sp.target.position.set(0,0,-24);scene.add(sp,sp.target);spotlights.push(sp);}
    for(let i=0;i<40;i++){const p=makePerson([0x5b8b9d,0xb27d6b,0x6d789b,0x8b9a71,0xb39b60][i%5]);p.position.set((Math.random()-.5)*48,0,(Math.random()-.5)*44);scene.add(p);people.push(p);}
    candidate=makePerson(0x2e7f9a);candidate.scale.set(1.15,1.15,1.15);candidate.position.set(-13,0,6);scene.add(candidate);van=createVan();
    window.addEventListener('resize',resize);resize();initialized=true;document.getElementById('sceneLoading')?.classList.add('done');requestAnimationFrame(animate);
    } catch(error) { fallbackScene(error); }
    finally { document.getElementById('sceneLoading')?.classList.add('done'); }
  }
  function resize(){try{if(!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}catch(error){console.warn('[CityScene] resize:',error);}}
  function animate(){requestAnimationFrame(animate);try{if(!renderer||!scene||!camera||!clock)return;const t=clock.getElapsedTime(),dt=Math.min(clock.getDelta(),.05);
    people.forEach(p=>{p.position.x+=Math.cos(p.userData.dir)*p.userData.speed*dt;p.position.z+=Math.sin(p.userData.dir)*p.userData.speed*dt;p.rotation.y=-p.userData.dir;p.position.y=Math.abs(Math.sin(t*4+p.userData.phase))*.025;if(Math.abs(p.position.x)>29||Math.abs(p.position.z)>29)p.userData.dir+=Math.PI;});
    if(candidate){candidate.position.y=Math.abs(Math.sin(t*2))*.035;if(action==='wave')candidate.rotation.z=Math.sin(t*10)*.15;else if(action==='greet')candidate.rotation.x=Math.sin(t*7)*.1;else if(action==='speech')candidate.rotation.y=Math.sin(t*5)*.12;else candidate.rotation.z=0;}
    if(van)van.position.y=.035*Math.sin(t*5);
    spotlights.forEach((s,i)=>{s.target.position.x=Math.sin(t*.8+i)*9;s.target.position.z=-24+Math.cos(t*.7+i)*3;});
    fireworks=fireworks.filter(f=>{f.life-=dt;f.mesh.position.y+=dt*3.8;if(f.life<=0){scene.remove(f.mesh);return false;}return true;});
    renderer.render(scene,camera);
    }catch(error){console.warn('[CityScene] 動畫影格錯誤：',error);}
  }
  function tweenVector(obj,key,to,duration=1500){return new Promise(resolve=>{const from=obj[key].clone(),target=new T.Vector3(...to),start=performance.now();function tick(now){const p=Math.min((now-start)/duration,1),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;obj[key].lerpVectors(from,target,e);if(p<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});}
  async function travelTo(key){
    const place=locations[key]||locations.city;current=key;action='idle';
    try {
      if(!initialized&&renderer&&camera&&candidate&&van)initialized=true;
      if(!initialized){document.getElementById('sceneLoading')?.classList.add('done');document.getElementById('locationName').textContent=place.label;document.getElementById('sceneHint').textContent='基本城市模式';return true;}
      const target=place.pos,cam=place.cam;
      await Promise.race([Promise.all([tweenVector(candidate,'position',[target[0]-1.6,0,target[2]+1.1],1200),tweenVector(van,'position',[target[0]+1.6,0,target[2]+2.8],1200),tweenVector(camera,'position',cam,1300)]),new Promise(resolve=>setTimeout(resolve,5000))]);
      camera.lookAt(target[0],1,target[2]);
      document.getElementById('locationName').textContent=place.label;document.getElementById('sceneHint').textContent=place.hint;
      if(key==='rally')spotlights.forEach(s=>s.intensity=4);else spotlights.forEach(s=>s.intensity=1.8);
      return true;
    } catch(error){console.error('[CityScene] travelTo:',error);document.getElementById('sceneLoading')?.classList.add('done');return false;}
  }
  async function playAction(kind){action=kind||'idle';try{await new Promise(r=>setTimeout(r,650));}finally{action='idle';}}
  function drawNumber(){return new Promise(resolve=>{if(!candidate){resolve();return;}const start=performance.now(),duration=1400;function spin(now){try{const p=Math.min((now-start)/duration,1);candidate.rotation.y=Math.sin(now*.05)*.35;candidate.position.y=.05+Math.abs(Math.sin(now*.025))*.45;if(p<1)requestAnimationFrame(spin);else{candidate.position.y=0;candidate.rotation.y=0;resolve();}}catch(error){console.warn('[CityScene] drawNumber:',error);resolve();}}requestAnimationFrame(spin);});}
  function launchFireworks(){if(!scene||!T)return;try{for(let i=0;i<9;i++){const geo=new T.SphereGeometry(.12+Math.random()*.09,8,8),m=new T.MeshBasicMaterial({color:[0xffd36e,0x7ce6e1,0xff8e9b,0xb5a2ff][i%4]});const mesh=new T.Mesh(geo,m);mesh.position.set((Math.random()-.5)*20,5+Math.random()*8,20+(Math.random()-.5)*12);scene.add(mesh);fireworks.push({mesh,life:1.8+Math.random()});}}catch(error){console.warn('[CityScene] fireworks:',error);}}
  function celebrate(){launchFireworks();action='speech';setTimeout(()=>action='idle',2500);}
  window.CityScene={travelTo,playAction,drawNumber,launchFireworks,celebrate,get current(){return current;}};
  try{setup();}catch(error){fallbackScene(error);}
})();