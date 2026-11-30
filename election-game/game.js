(() => {
  const $ = id => document.getElementById(id);
  const configs = {
    council:{name:'議員選舉',deposit:200000,starting:3200000,days:24,opponent:38,threshold:45},
    mayor:{name:'縣市長選舉',deposit:1500000,starting:8000000,days:30,opponent:46,threshold:50},
    legislator:{name:'立法委員選舉',deposit:2000000,starting:11000000,days:32,opponent:47,threshold:50},
    president:{name:'總統選舉',deposit:15000000,starting:65000000,days:40,opponent:49,threshold:50}
  };
  const state = {level:'mayor',name:'林知遠',support:42,funds:8000000,energy:85,days:30,maxDays:30,opponent:46,phase:'prep',prep:0,number:null,locked:false,started:false,finished:false,events:0,milestones:{},turn:0,depositPaid:false};
  const money=n=>'NT$ '+(Math.max(0,n)/10000).toFixed(0)+'萬';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const news=message=>{$('newsText').textContent=message;};
  let busyWatchdog=null;
  const withTimeout=(promise,ms,label)=>Promise.race([Promise.resolve(promise),new Promise((_,reject)=>setTimeout(()=>reject(new Error(label+' 超時')),ms))]);
  async function sceneCall(method,...args){try{if(!window.CityScene||typeof CityScene[method]!=='function')throw new Error('3D 場景功能尚未就緒');return await withTimeout(CityScene[method](...args),12000,'場景 '+method);}catch(error){console.error('[Game] '+method+' 失敗：',error);news('場景動畫遇到問題，已略過動畫並繼續流程。');return false;}}
  function setBusy(on,message='行程進行中…'){
    if(busyWatchdog){clearTimeout(busyWatchdog);busyWatchdog=null;}
    $('busyOverlay').classList.toggle('hidden',!on);$('busyText').textContent=message;state.locked=on;
    document.querySelectorAll('.action-button,.journey-button,.choice-button,#milestoneContinue').forEach(b=>{b.disabled=on;});
    if(on)busyWatchdog=setTimeout(()=>{console.error('[Game] busy watchdog：強制解除卡住的遮罩');setBusy(false);news('行程等待逾時，已解除鎖定；可以重新操作。');if(state.phase==='prep')showPrep();else if(state.phase==='campaign'&&!state.finished)showJourney();},10000);
  }
  function render(){
    $('candidateName').textContent=state.name;$('candidateMeta').textContent='新世代公民聯盟・星灣市';window.CityScene?.setCandidateName?.(state.name);
    $('supportValue').textContent=state.support+'%';$('supportBar').style.width=state.support+'%';
    $('fundsValue').textContent=money(state.funds);$('fundsBar').style.width=clamp(state.funds/(configs[state.level].starting*1.2)*100,0,100)+'%';
    $('energyValue').textContent=state.energy;$('energyBar').style.width=state.energy+'%';
    $('daysValue').textContent=state.days+' 天';$('daysBar').style.width=(state.days/state.maxDays*100)+'%';
    $('dayLabel').textContent='第 '+(state.maxDays-state.days+1)+' 天';
    $('levelName').textContent=configs[state.level].name;$('numberLabel').textContent='號次：'+(state.number||'尚未抽籤');
    $('phaseBadge').textContent=state.phase==='prep'?'前置期':state.phase==='campaign'?'日常競選':'決戰開票';
    $('stepPrep').classList.toggle('done',state.phase!=='prep');$('stepPrep').classList.toggle('active',state.phase==='prep');
    $('stepCampaign').classList.toggle('active',state.phase==='campaign');$('stepCampaign').classList.toggle('done',state.phase==='election');
    $('stepElection').classList.toggle('active',state.phase==='election');
    if(state.phase==='campaign'){$('actionTitle').textContent='今日行程';$('actionSub').textContent='移動抵達後開啟互動';$('progressNote').textContent='每個行程會消耗一天與體力。體力不足時請先回總部休息；經費不足可舉辦募款餐會。';}
    else if(state.phase==='election'){$('actionTitle').textContent='決戰開票日';$('actionSub').textContent='全市票數即將揭曉';}
    else{$('actionTitle').textContent='前置作業';$('actionSub').textContent='依序完成三個步驟';$('progressNote').textContent='完成參選登記、保證金與號次抽籤，正式展開競選。';}
  }
  function floatChange(text,good=true){const node=document.createElement('div');node.className='float-toast '+(good?'good':'bad');node.textContent=text;node.style.left=(35+Math.random()*30)+'%';node.style.top=(38+Math.random()*18)+'%';$('toastLayer').appendChild(node);setTimeout(()=>node.remove(),1600);}
  function changeStats(changes,reason){
    if(changes.support)state.support=clamp(state.support+changes.support,1,90);
    if(changes.funds)state.funds=Math.max(0,state.funds+changes.funds);
    if(changes.energy)state.energy=clamp(state.energy+changes.energy,0,100);
    if(changes.days)state.days=clamp(state.days+changes.days,0,state.maxDays);
    render();
    if(changes.support)floatChange('人氣 '+(changes.support>0?'+':'')+changes.support+'%',changes.support>0);
    if(changes.funds)floatChange((changes.funds>0?'+':'')+money(changes.funds),changes.funds>0);
    if(changes.energy)floatChange('體力 '+(changes.energy>0?'+':'')+changes.energy,changes.energy>0);
    if(reason)news(reason);
  }
  function showPrep(){
    $('actionArea').classList.remove('hidden');$('journeyArea').classList.add('hidden');$('interactionArea').classList.add('hidden');
    const buttons=[...document.querySelectorAll('[data-prep]')];buttons.forEach((b,i)=>{b.disabled=i!==state.prep;});
  }
  function showJourney(){
    $('actionArea').classList.add('hidden');$('interactionArea').classList.add('hidden');$('journeyArea').classList.remove('hidden');
    $('journeyArea').querySelectorAll('button').forEach(b=>b.disabled=false);
  }
  function startGame(){
    state.level=$('levelSelect').value;state.name=$('nameInput').value.trim()||'林知遠';state.prep=0;state.number=null;state.depositPaid=false;state.finished=false;state.milestones={};state.turn=0;
    const c=configs[state.level];state.funds=c.starting;state.days=c.days;state.maxDays=c.days;state.opponent=c.opponent;state.support=42;state.energy=85;
    state.started=true;$('startModal').classList.add('hidden');render();showPrep();news('星灣市選舉登記開始，候選人 '+state.name+' 宣布投入選戰。');
  }
  async function doPrep(type,button){
    if(state.locked||state.phase!=='prep')return;
    const expected=['announce','deposit','draw'][state.prep];if(type!==expected)return;
    if(type==='deposit'&&state.funds<configs[state.level].deposit){news('競選經費不足以繳交保證金，請重新開始並選擇合適的選舉層級。');return;}
    setBusy(true,type==='draw'?'正在進行 3D 號次抽籤…':'正在完成法定前置程序…');
    try {
    if(type==='announce'){await sceneCall('travelTo','office');await sceneCall('performAction','announce');changeStats({support:2},'候選人 '+state.name+' 正式宣布參選，提出以市民為核心的治理願景。');}
    if(type==='deposit'){await sceneCall('travelTo','commission');await sceneCall('performAction','deposit');state.funds-=configs[state.level].deposit;state.depositPaid=true;render();floatChange('保證金 -'+money(configs[state.level].deposit),false);news('選委會確認候選人登記完成，保證金已繳交。');}
    if(type==='draw'){await sceneCall('travelTo','commission');state.number=await sceneCall('performAction','draw')||1+Math.floor(Math.random()*6);news('號次抽籤完成！'+state.name+' 抽中 '+state.number+' 號。');floatChange('抽中 '+state.number+' 號！',true);}
    state.prep++;setBusy(false);
    if(state.prep>=3){state.phase='campaign';render();showJourney();news('前置作業全數完成！星灣市選戰正式進入日常競選期。');}
    else{render();showPrep();}
    } catch(error){console.error('[Game] 前置流程錯誤：',error);news('前置流程發生錯誤，已解除鎖定，請再試一次。');}
    finally{if(state.locked)setBusy(false);if(state.phase==='prep')showPrep();}
  }
  const activityData={
    office:{title:'競選總部',choices:[['召開策略會議','support',3,'energy',-5,'funds',-80000,'團隊召開策略會議，整合各區市民意見。'],['拍攝政策短片','support',2,'energy',-4,'funds',-120000,'競選團隊發布政策短片，網路討論升溫。']]},
    commission:{title:'選委會大樓',choices:[['參加選務說明','support',1,'energy',-3,'funds',-20000,'候選人出席選務說明會，承諾遵守公平競選規範。'],['抽籤後媒體聯訪','support',2,'energy',-4,'funds',-30000,'候選人完成抽籤後接受媒體聯訪。']]},
    nightmarket:{title:'夜市掃街・現場互動',choices:[['熱情握手','support',5,'energy',-10,'funds',-50000,'夜市掃街人潮熱絡，候選人與市民親切握手。','wave'],['發送競選小物','support',3,'energy',-7,'funds',-180000,'夜市發送環保小物，民眾反應熱烈。','greet'],['跟攤商直播','support',4,'energy',-8,'funds',-90000,'候選人與攤商直播交流，地方議題受到關注。','speech']]},
    tv:{title:'電視台辯論・交叉詰問',choices:[['提出交通改善方案','support',5,'energy',-12,'funds',-80000,'辯論中提出具體交通改善方案，獲得正面評價。','speech'],['追問公共建設財務','support',4,'energy',-13,'funds',-70000,'候選人針對公共建設財務提出追問，討論熱烈。','greet'],['聚焦青年居住政策','support',6,'energy',-15,'funds',-90000,'青年居住政策成為辯論焦點，支持度上揚。','speech']]},
    rally:{title:'大型造勢廣場・現場互動',choices:[['發表主題演說','support',7,'energy',-17,'funds',-350000,'大型造勢晚會順利舉行，主題演說引起共鳴。','speech'],['與志工擊掌','support',4,'energy',-10,'funds',-150000,'志工團隊展現凝聚力，現場氣氛熱烈。','wave']]},
    fundraiser:{title:'募款餐會・資源募集',choices:[['舉辦小額募款餐會','support',2,'energy',-5,'funds',650000,'募款餐會順利完成，收到多筆小額支持。','greet'],['公開競選財務報告','support',3,'energy',-4,'funds',420000,'候選人公開財務報告，透明作法獲得肯定。','speech']]},
    rest:{title:'競選總部・恢復體力',choices:[['完整休息半日','support',0,'energy',35,'funds',0,'候選人回到總部休息，體力逐漸恢復。','idle'],['團隊簡報與補給','support',1,'energy',22,'funds',-20000,'團隊完成補給與簡報，候選人恢復精神。','greet']]},
    newsroom:{title:'市民政策中心・政策說明',choices:[['提出社區安全計畫','support',4,'energy',-9,'funds',-90000,'政策說明會公布社區安全計畫，獲得市民關注。','speech'],['舉辦市民問答','support',3,'energy',-8,'funds',-50000,'市民問答直接回應地方需求，現場互動良好。','greet']]}
  };
  const milestones=[
    {ratio:.76,id:'policy',title:'政見發表會',text:'各候選人正式發表核心政見。請在鏡頭前清楚說明城市願景，並接受市民檢視。',loc:'newsroom',gain:3},
    {ratio:.53,id:'cross',title:'電視交叉詰問',text:'電視台舉行交叉詰問，候選人需要展現政策準備與臨場應對。',loc:'tv',gain:4},
    {ratio:.28,id:'poll',title:'選前民調封關',text:'選前民調正式封關。各陣營進入最後衝刺，民調結果僅供遊戲情境參考。',loc:'commission',gain:2},
    {day:2,id:'eve',title:'選前之夜大型造勢',text:'選前之夜登場，團隊與志工在廣場完成最後集結。',loc:'rally',gain:5}
  ];
  async function runMilestone(m){
    state.milestones[m.id]=true;setBusy(true,'前往重要競選里程碑…');await sceneCall('travelTo',m.loc);setBusy(false);
    $('milestoneTitle').textContent=m.title;$('milestoneText').textContent=m.text;$('milestoneModal').classList.remove('hidden');
    $('milestoneContinue').onclick=async()=>{if(state.locked)return;$('milestoneModal').classList.add('hidden');setBusy(true,'完成里程碑活動…');try{await sceneCall('performAction',m.loc==='rally'?'rally':m.loc==='tv'?'debate':'speech');changeStats({support:m.gain,energy:-6},m.title+'圓滿完成，支持度有所提升。');}catch(error){console.error('[Game] 里程碑錯誤：',error);}finally{setBusy(false);showJourney();}};
  }
  function checkMilestones(){
    const next=milestones.find(m=>!state.milestones[m.id]&&state.days<=(m.day??Math.ceil(state.maxDays*m.ratio)));
    if(next){runMilestone(next);return true;}return false;
  }
  function randomEvent(){
    if(Math.random()>.32)return;
    const events=[
      {text:'午後突降大雨，戶外行程受到影響。',change:{support:-1,energy:-4,funds:-30000}},
      {text:'網路出現未經證實的爆料，團隊迅速查證並說明。',change:{support:-2,energy:-3,funds:-20000}},
      {text:'錯誤訊息經查證後澄清，市民肯定透明回應。',change:{support:2,energy:-2}},
      {text:'志工自發協助整理街區活動，地方好感增加。',change:{support:2,energy:2,funds:-25000}},
      {text:'競選車輛臨時保養，行程支出增加。',change:{energy:-2,funds:-70000}}
    ];
    const e=events[Math.floor(Math.random()*events.length)];changeStats(e.change,'突發新聞：'+e.text);
  }
  async function goTo(destination){
    if(state.locked||state.phase!=='campaign'||state.finished)return;
    if(destination!=='rest'&&state.energy<13){news('體力不足！請先返回競選總部休息，恢復體力後再安排活動。');floatChange('體力不足，請休息',false);return;}
    const data=activityData[destination];if(!data)return;
    setBusy(true,'前往'+data.title+'…');$('interactionArea').classList.add('hidden');
    try{await sceneCall('travelTo',destination);}catch(error){console.error('[Game] 前往場景失敗：',error);}finally{setBusy(false);}
    $('interactionArea').classList.remove('hidden');$('interactionArea').innerHTML='<h3>'+data.title+'</h3><div class="choice-grid">'+data.choices.map((c,i)=>'<button class="choice-button" data-choice="'+i+'">'+c[0]+'<small>選擇這項現場行動</small></button>').join('')+'</div>';
    $('interactionArea').querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>chooseAction(destination,Number(b.dataset.choice))));
    $('journeyArea').classList.add('hidden');
  }
  async function chooseAction(destination,index){
    if(state.locked||state.phase!=='campaign')return;
    const c=activityData[destination].choices[index];if(!c)return;
    if(state.energy<Math.abs(c[4])&&destination!=='rest'){news('體力不足以完成這項活動，請先回總部休息。');return;}
    if(state.funds+c[6]<0){news('經費不足，請前往募款餐會募集資源，或選擇低成本行程。');return;}
    setBusy(true,'正在進行現場互動…');try{
    if(destination==='nightmarket')await sceneCall('performAction',c[8]==='greet'?'wave':c[8]||'parade');
    else if(destination==='fundraiser')await sceneCall('performAction','fundraising');
    else if(destination==='rally')await sceneCall('performAction','rally');
    else if(destination==='tv')await sceneCall('performAction','debate');
    else if(destination==='rest')await sceneCall('performAction','rest');
    else if(destination==='newsroom')await sceneCall('performAction','speech');
    else if(destination==='commission')await sceneCall('performAction','deposit');
    else await sceneCall('performAction',c[8]||'greet');
    state.turn++;changeStats({support:c[2],energy:c[4],funds:c[6],days:-1},c[7]);
    $('interactionArea').classList.add('hidden');randomEvent();}catch(error){console.error('[Game] 現場互動錯誤：',error);news('互動動畫發生問題，已解除鎖定。');}finally{setBusy(false);}
    if(state.days<=0){await startElection();return;}
    if(checkMilestones())return;
    showJourney();
  }
  async function startElection(){
    state.phase='election';render();$('journeyArea').classList.add('hidden');$('interactionArea').classList.add('hidden');$('actionArea').classList.add('hidden');
    setBusy(true,'前往星灣市開票中心…');try{await sceneCall('travelTo','counting');await sceneCall('performAction','counting');}finally{setBusy(false);}
    $('resultsPanel').classList.remove('hidden');$('resultTitle').textContent='決戰開票中心';$('resultSubtitle').textContent='全市票數陸續開出';$('resultBadge').textContent='開票中';
    const myFinal=clamp(state.support+(Math.random()*10-5),5,85),rivalFinal=clamp(state.opponent+(Math.random()*8-4),5,88),total=myFinal+rivalFinal,me=myFinal/total*100,them=rivalFinal/total*100;
    let tick=0;const timer=setInterval(()=>{tick++;const p=Math.min(tick/22,1),shownMe=me*p+(Math.random()-.5)*2,shownThem=them*p+(Math.random()-.5)*2;$('myVote').textContent=clamp(shownMe,0,100).toFixed(1)+'%';$('rivalVote').textContent=clamp(shownThem,0,100).toFixed(1)+'%';$('myVoteBar').style.width=clamp(shownMe,0,100)+'%';$('rivalVoteBar').style.width=clamp(shownThem,0,100)+'%';if(tick>=22){clearInterval(timer);finishElection(me,them);}},140);
  }
  function finishElection(me,them){
    state.finished=true;const won=me>them,threshold=configs[state.level].threshold;const refund=me>=threshold&&state.depositPaid;
    $('resultBadge').textContent=won?'當選！':'未能當選';$('resultTitle').textContent=won?'恭喜當選！':'選舉結果揭曉';
    $('resultSubtitle').textContent='最終得票率：'+me.toFixed(1)+'%';$('resultDetails').textContent=(won?'恭喜 '+state.name+' 在星灣市選舉中勝出！':'本次選舉由對手周以安勝出，感謝你完成整段選戰。')+' '+(refund?'得票達到遊戲設定門檻，保證金可退還。':'未達遊戲設定的保證金退還門檻，保證金不予退還。')+' 這是一場虛構模擬，結果不代表任何現實選舉。';
    if(refund){const deposit=configs[state.level].deposit;state.funds+=deposit;floatChange('保證金退還 '+money(deposit),true);}
    if(won)sceneCall('celebrate');else sceneCall('performAction','speech');news(won?'開票結果：'+state.name+' 當選星灣市'+configs[state.level].name+'！':'開票結果：周以安勝出，星灣市選舉落幕。');
    render();$('restartButton').textContent='再玩一次 ↻';
  }
  function restart(){location.reload();}
  $('startButton').addEventListener('click',startGame);
  document.querySelectorAll('[data-prep]').forEach(b=>b.addEventListener('click',()=>doPrep(b.dataset.prep,b)));
  document.querySelectorAll('[data-destination]').forEach(b=>b.addEventListener('click',()=>goTo(b.dataset.destination)));
  $('restartButton').addEventListener('click',restart);
  $('soundToggle').addEventListener('click',()=>{const b=$('soundToggle');b.textContent=b.textContent==='♫'?'♪':'♫';news('本版本以 3D 場景動畫呈現，尚未加入背景音樂。');});
  window.addEventListener('error',event=>{console.error('[Game] 未捕捉錯誤：',event.error||event.message);window.__electionDebug?.('[Game] '+(event.message||'未捕捉錯誤'),event.error?.stack||'');if(state.locked)setBusy(false);});
  window.addEventListener('unhandledrejection',event=>{console.error('[Game] 未處理的非同步錯誤：',event.reason);window.__electionDebug?.('[Game] 非同步錯誤',event.reason?.stack||String(event.reason));if(state.locked)setBusy(false);});
  try{setBusy(false);showPrep();render();window.__electionGameReady=true;window.__electionDebug?.('遊戲邏輯已啟動。','前置作業按鈕已解除鎖定；目前模式：'+(window.THREE?'3D':'基本介面'));}catch(startError){console.error('[Game] 啟動初始化錯誤：',startError);window.__electionDebug?.('遊戲啟動初始化錯誤',startError?.stack||String(startError));const overlay=$('busyOverlay');if(overlay)overlay.classList.add('hidden');}
})();