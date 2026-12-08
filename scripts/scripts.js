const $ = id => document.getElementById(id);
let chosen='student',state,interval,paused=false,remaining=8,resolved=false,afterSurprise,returnAction;
let pendingStart=false;
let history=[],currentView=null;
const travelers={student:{goal:80,budget:45,energy:80,time:660,deadline:1200,label:'STUDENT · DAY PASS'},friends:{goal:70,budget:240,energy:75,time:600,deadline:1440,label:'FRIENDS · DAY PASS'},business:{goal:60,budget:160,energy:70,time:720,deadline:1080,label:'PROFESSIONAL · DAY PASS'}};
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
const money=n=>'$'+n.toFixed(2).replace(/\.00$/,'');
const icons={subway:['Boston subway','T'],card:['Postcard','✉'],magnet:['Art magnet','▣'],matcha:['Matcha','🥤'],drink:['Drink','☕'],squirrel:['Squirrel photo','🐿'],sandwich:['Sandwich','🥪'],snack:['Pastry','🥐'],dinner:['Sandwich meal','🥪'],chowder:['Clam Chowder','🥣'],lobster:['Lobster roll','🦞'],boston:['Boston photo','📷'],kitty:['Hello Kitty plush','🎀'],ticket:['Travel ticket','🎫'],whale:['Whale watch','🐋'],rainbow:['Rainbow','🌈'],sunset:['Sunset photo','🌅'],encore:['Encore visit','🏙'],chip:['Casino chip','🎰'],library:['Library stop','📚'],blackjack:['Blackjack win','🃏']};
function sticker(key){if(key==='encore')return '<svg class="sticker" viewBox="0 0 64 64" role="img" aria-label="Gold Encore tower"><rect x="3" y="3" width="58" height="58" rx="12" fill="#fffdf2" stroke="white" stroke-width="4"/><path d="M14 54V18Q31 9 49 17V54Z" fill="#c79a4c" stroke="#645033" stroke-width="2"/><path d="M20 21H44M20 27H44M20 33H44M20 39H44M20 45H44" stroke="#fff0b9" stroke-width="2"/><path d="M28 54V47H36V54" fill="#29392e"/><path d="M50 6L52 11L57 13L52 15L50 20L48 15L43 13L48 11Z" fill="#ecc65b" stroke="#8e6b27"/></svg>';if(key==='subway')return '<svg class="sticker subway-sticker" viewBox="0 0 64 64" role="img" aria-label="Boston subway T"><circle cx="32" cy="32" r="28" fill="white" stroke="white" stroke-width="6"/><circle cx="32" cy="32" r="25" fill="white" stroke="#202420" stroke-width="3"/><path d="M17 18H47V26H36V47H28V26H17Z" fill="#202420"/></svg>';const [name,symbol]=icons[key];return `<svg class="sticker" viewBox="0 0 64 64" role="img" aria-label="${name}"><rect x="4" y="4" width="56" height="56" rx="12" fill="#fffdf2" stroke="#fff" stroke-width="6"/><rect x="6" y="6" width="52" height="52" rx="10" fill="none" stroke="#8b9b7e"/><text x="32" y="43" text-anchor="middle" font-size="34">${symbol}</text></svg>`;}
function collect(key){if(!state.items.includes(key))state.items.push(key);}
function update(){
 $('budget').textContent=state.sealed?'SEALED':money(state.budget);$('clock').textContent=clock(state.time);
 $('discovery-value').textContent=state.sealed?'?':Math.min(100,state.discovery)+'%';$('discovery').classList.toggle('sealed',state.sealed);$('discovery').style.setProperty('--percent',Math.min(100,state.discovery)+'%');
 document.querySelectorAll('#energy i').forEach((x,i)=>x.classList.toggle('empty',i>=Math.ceil(state.energy/20)));
 $('energy').setAttribute('aria-label',`Energy ${state.energy}`);$('sealed-note').hidden=!state.sealed;
 const progress=state.progress||0;$('journey-fill').style.width=progress+'%';$('journey-person').style.left=progress+'%';
 $('go-back').disabled=false;$('go-back').textContent='Back';
}
function apply({cost=0,reward=0,min=0,energy=0,d=0,item,tag,note,allowZeroBalance=false}={}){
 if(cost>state.budget){finish(false,'You do not have enough money for this return journey.');return false;}
 state.budget=Math.round((state.budget-cost+reward)*100)/100;state.time+=min;state.energy=Math.min(100,state.energy+energy);state.discoveryUnits=Math.min(100,(state.discoveryUnits||0)+d);state.discovery=Math.min(100,Math.floor(state.discoveryUnits*state.goal/60));
 if(note&&/subway/i.test(note))collect('subway');if(item)collect(item);if(tag)state.tags[tag]++;if(note)state.log.push(`${clock(state.time)} · ${note}`);update();
 if(state.budget<=0&&!allowZeroBalance){finish(false,'Your budget has run out. You cannot complete the return journey.');return false;}
 if(state.energy<=0){finish(false,'You have run out of energy and cannot continue today.');return false;}
 if(state.role!=='friends'&&state.time>state.deadline){finish(false,state.role==='student'?'You missed your 20:00 bus home.':'You missed the 18:00 airport arrival deadline for your 20:00 flight.');return false;}return true;
}
function option(text,price,run,icon){return{text,price,run,icon:icon||(/subway/i.test(text)?'subway':null)};}
const cardProgress={
 student:{arrival:0,mfa:15,newbury:30,'lunch-plan':38,common:43,supplement:43,transport:55,market:70,'market-budget':70,'after-dinner':78,td:86,return:96},
 friends:{'friend-newbury':0,'friend-common':18,'friend-market':32,'friend-seaport':48,'friend-sunset':62,'friend-evening':76,'friend-casino':86,'friend-bet':86,'friend-return':96},
 business:{'professional-lunch':0,'professional-city':20,'professional-work':38,'professional-library':44,'professional-matcha':56,'professional-last':76,'professional-airport':90}
};
function scene(id,place,title,text,photo,options,visit){
 state.scene=id;state.progress=cardProgress[state.role]?.[id]??state.progress??0;if(visit&&!state.route.includes(visit))state.route.push(visit);
 currentView={id,place,title,text,photo,options,visit};
 $('scene-location').textContent=place;$('scene-title').textContent=title;$('scene-text').textContent=text;$('place-name').textContent=place;$('photo-time').textContent=clock(state.time);
 $('scene-photo').src=photo==='green-line'?'images/green-line.png':'images/'+photo+'.jpg';$('scene-photo').alt=photo==='green-line'?'Boston Green Line train':place+' · Original photograph';$('choices').replaceChildren();$('last-change').textContent=state.feedback||'';state.feedback='';
 options.forEach(o=>{let b=document.createElement('button');b.className='choice';b.innerHTML=`<span class="option-label">${o.icon?sticker(o.icon):''}<span></span></span><span></span>`;b.querySelector('.option-label span').textContent=o.text;b.lastElementChild.textContent=o.price===null?'':money(o.price);
 if(o.price!==null&&o.price>state.budget&&!state.sealed&&!['friend-casino','friend-bet'].includes(id)){b.disabled=true;b.lastElementChild.textContent+=' · Not enough money';}
 b.onclick=()=>{if(state.scene!==id)return;saveCheckpoint();b.disabled=true;o.run();};$('choices').append(b);});update();
}
function showGame(){ $('welcome').hidden=true;$('recap').hidden=true;$('game').hidden=false; }
const roleBriefs={
 student:{title:'Your Boston day trip',summary:'A planned day, a tight budget—and a weakness for souvenirs.',facts:[['budget','$45','Return bus ticket paid. Save enough for your trip back.'],['time','11:00–20:00','Be back at the bus station for your 20:00 bus.'],['goal','Discovery goal: 80%','Build a full day of exploration before your bus home.']],pressure:'Leave enough for meals and your journey back. Extra stops and souvenirs compete for the same budget.'},
 friends:{title:'A day out, together',summary:'Two spontaneous travelers, one shared budget, and different ideas.',facts:[['budget','$120 per person','Shared total: $240. Save enough for your trip back.'],['time','10:00–00:00','Return to the hotel before this one-day trip ends at midnight.'],['goal','Discovery goal: 70%','Explore enough together—or on your own—to complete the day.']],pressure:'Prices cover the selected plan: two people for shared activities, one for solo outings. Agree, compromise, or explore separately—but watch the shared spending.'},
 business:{title:'Before your flight home',summary:'The meeting is over. There is time for Boston—and a family request.',facts:[['budget','$160','For one traveler. Save enough for your airport ride.'],['time','12:00–18:00','Flight at 20:00. Reach Logan Airport by 18:00.'],['goal','Discovery goal: 60%','Fit enough exploration into the time before your flight.']],pressure:'Going straight to the airport may leave Discovery short. Explore enough, but leave room for queues, work, and traffic.'}
};
Object.values(roleBriefs).forEach(brief=>brief.facts.push(['energy','Finish with energy left.','Keep enough energy for your return.']));
const introSymbols={budget:'$',time:'◷',energy:'▰',goal:'◎'};
function start(){
 pendingStart=true;const brief=roleBriefs[chosen];$('role-intro-title').textContent=brief.title;$('role-intro-summary').textContent=brief.summary;
 $('role-intro-facts').innerHTML=brief.facts.map(([type,value,note])=>`<div class="intro-fact ${type==='goal'?'goal-fact':''}"><span class="fact-icon" aria-hidden="true">${introSymbols[type]}</span><div><strong>${value}</strong><p>${note}</p></div></div>`).join('');
 $('role-intro-pressure').textContent=brief.pressure;$('role-intro').showModal();
}
function beginTrip(){
 history=[];currentView=null;clearInterval(interval);const t=travelers[chosen];state={...t,role:chosen,discoveryUnits:0,discovery:0,sealed:false,items:[],route:[chosen==='student'?'Boston bus station':chosen==='friends'?'Hotel':'Downtown'],log:[],tags:{explore:0,collect:0,careful:0},feedback:''};$('traveler-label').textContent=t.label;showGame();if(chosen==='student')arrival();else if(chosen==='friends')friendNewbury();else professionalLunch();
}
function arrival(){scene('arrival','Boston','11:00 · Arriving in Boston','After a few hours on the bus, you are a little tired—but you have been looking forward to the Museum of Fine Arts (MFA). Your lunch is packed, and your bus home leaves at 20:00.','downtown',[
 option('Subway to the Museum of Fine Arts',2.4,()=>{if(apply({cost:2.4,min:35,energy:-5,note:'Took the subway to the MFA'}))mfa();}),
 option('Take the subway to Newbury Street',2.4,()=>{if(apply({cost:2.4,min:30,energy:-5,note:'Started on Newbury Street; did not visit the MFA'}))newbury();})]);}
function mfa(){scene('mfa','Museum of Fine Arts','At the Museum of Fine Arts','Your student ID gets you into the MFA for free. After the galleries, you stop at the museum shop: a postcard and an art magnet catch your eye.','mfa',[
 option('Visit one more gallery',0,()=>leaveMfa(0,160,25,null,'explore')),
 option('Buy a postcard',3,()=>leaveMfa(3,120,18,'card','collect'),'card'),
 option('Buy the postcard and magnet',11,()=>{collect('magnet');leaveMfa(11,120,18,'card','collect');},'magnet')],'MFA');}
function leaveMfa(cost,min,d,item,tag){if(apply({cost,min,energy:min===160?-30:-23,d,item,tag,note:item?'Visited the MFA and bought souvenirs':'Visited an extra gallery'})){if(apply({min:30,energy:-10}))newbury();}}
function newbury(){scene('newbury','Newbury Street','On Newbury Street','On Newbury Street, you spot the matcha shop you saved. The line is about 30 minutes long. You have brought lunch, but a drink sounds good.','newbury',[
 option('Join the matcha line',8,()=>leaveNewbury(8,35,3,'matcha'),'matcha'),option('Get a drink without the wait',4,()=>leaveNewbury(4,10,3,'drink'),'drink'),option('Keep walking',0,()=>leaveNewbury(0,5,-2,null))],'Newbury Street');}
function leaveNewbury(cost,min,energy,item){if(apply({cost,min,energy,d:10,item,tag:item?'collect':'careful',note:item?'Bought a drink on Newbury Street':'Walked along Newbury Street'})){if(item==='matcha'){surprise('Worth the wait!','You finally try the matcha you have been looking forward to. One sip, and you are glad you stayed.','matcha','Add to my collection',lunchPlan);}else lunchPlan();}}
function lunchPlan(){scene('lunch-plan','Newbury Street','Time for lunch','It is time for lunch. You could eat in Boston Common, a public park, or have your packed lunch and head toward Quincy Market.','street',[
 option('Have lunch in Boston Common park',0,()=>{if(apply({min:20,energy:-6}))common();}),
 option('Eat your packed lunch, then head toward Quincy Market',0,()=>{if(apply({min:30,energy:12,note:'Ate packed lunch and headed toward Quincy Market'}))transport();})]);}
function common(){scene('common','Boston Common (park)','Lunch in the park','You find a bench and take out your lunch. As you open the bag, a squirrel grabs some food. It has not gone far—you need to react.','common',[
 option('Open your lunch bag',0,emergency)],'Boston Common');}
function emergency(){
 resolved=false;paused=false;remaining=8;$('event-title').textContent='A squirrel grabbed your lunch!';$('emergency').querySelector('p:not(.label)').textContent='It is still nearby. What do you do?';$('event-choices').innerHTML='';
 [['protect','Protect the rest'],['chase','Try to get it back'],['photo','Take a photo']].forEach(([id,text])=>{let b=document.createElement('button');b.className='choice';b.textContent=text;b.onclick=()=>resolveEvent(id);$('event-choices').append(b);});
 $('emergency').querySelector('.timer-footer span').textContent='No answer: lose most of your lunch.';$('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();$('event-title').focus({preventScroll:true});interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveEvent('timeout');}},1000);
}
function drawTimer(){$('countdown').textContent='00:0'+remaining;$('timer-fill').style.width=remaining/8*100+'%';}
function resolveEvent(kind){if(state.role==='friends'){resolveFriendSquirrel(kind);return;}if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();
 const protectedFood=kind==='protect';if(!apply({min:protectedFood?25:30,energy:protectedFood?12:-10,d:12,item:kind==='photo'?'squirrel':null,note:protectedFood?'Saved most of your lunch':kind==='photo'?'Photographed the squirrel; lost most of your lunch':'The squirrel took most of your lunch'}))return;
 if(protectedFood){state.feedback='Lunch saved. After a rest, you are ready to move on.';transport();}else supplement();}
function supplement(){scene('supplement','Boston Common','Replacing your lunch','There is not enough food left in your bag. A nearby shop sells sandwiches and pastries, but this was not part of your budget.','common',[
 option('Buy a sandwich',9,()=>{if(apply({cost:9,min:15,energy:15,item:'sandwich',note:'Bought a replacement sandwich'}))transport();},'sandwich'),
 option('Get a pastry for now',5,()=>{if(apply({cost:5,min:10,energy:5,item:'snack',note:'Bought a pastry after losing lunch'}))transport();},'snack')]);}
function transport(){scene('transport','Getting around','Getting to Quincy Market','You have been walking for a while. Head to Quincy Market, or grab a simple dinner before visiting TD Garden.','green-line',[
 option('Walk there',0,()=>{if(apply({min:60,energy:-22,d:10,tag:'explore',note:'Found the Boston sign while walking'})){collect('boston');surprise('An unexpected Boston stop','Along the way, you discover a Boston sign and stop for a photo. An unplanned stop, now part of your day.','boston-sign','Keep this photo',market);}}),
 option('Take the subway',2.4,()=>{if(apply({cost:2.4,min:30,energy:-8,note:'Take the subway to Quincy Market'}))market();}),

 option('Get dinner, then visit TD Garden',8,()=>{if(apply({cost:8,min:55,energy:-5,item:'sandwich',note:'Bought a simple dinner; skipped Quincy Market'}))td();},'sandwich')]);}
function market(){if(state.budget<12){scene('market-budget','Quincy Market','Dinner on a budget','The meals you wanted cost more than you have left. You could get something simple, or save the rest for your journey back.','market',[option('Get a simple bite to eat',5,()=>{if(apply({cost:5,min:30,energy:10,d:18,item:'snack',note:'Chose a cheaper dinner'}))afterDinner();},'snack'),option('Save the bus fare and head back',0,returnScene)],'Quincy Market');return;}scene('market','Quincy Market','Dinner at Quincy Market','After exploring the market, you are ready for dinner. Pick something to eat before your next stop.','market',[
 option('Sandwich meal',12,()=>dinner(12,18,'dinner'),'dinner'),option('Clam chowder with bread',16,()=>dinner(16,20,'chowder'),'chowder'),option('Lobster roll meal',29,()=>dinner(29,21,'lobster'),'lobster')],'Quincy Market');}
function dinner(cost,energy,item){if(apply({cost,min:60,energy,d:18,item,note:'Dinner: '+icons[item][0]}))afterDinner();}
function afterDinner(){scene('after-dinner','Quincy Market','After dinner','There is still time for TD Garden. You could visit, take a rest, or head back for your bus.','market',[
 option('Visit TD Garden for a photo',0,()=>{if(apply({min:20,energy:-6}))td();}),
 option('Rest, then head back',0,()=>{if(apply({min:25,energy:10,note:'Rested after dinner; skipped TD Garden'}))returnScene();}),
 option('Head straight back',0,returnScene)]);}
function td(){scene('td','TD Garden','A stop at TD Garden','You love the Celtics, but game tickets are not in the budget today. Outside TD Garden, another solo visitor asks you to take a photo of him.','td',[
 option('Take a photo for him',0,()=>{if(apply({min:35,energy:-12,d:20,tag:'explore',note:'Visited TD Garden and helped a visitor with a photo'})){collect('kitty');surprise('A Hello Kitty surprise','After the photo, he takes a Hello Kitty plush out of his bag. “Thanks! This one is for you—I have an extra.”','kitty','Thank you!',returnScene);}}),
 option('Politely decline',0,()=>leaveTd('politely declined the photo request')),
 option('Wave and keep walking',0,()=>leaveTd('continued exploring'))],'TD Garden');}
function leaveTd(note){if(apply({min:25,energy:-12,d:20,note:'Visited TD Garden; '+note}))returnScene();}
function surprise(title,text,photo,label,next){$('surprise-title').textContent=title;$('surprise-text').textContent=text;$('surprise-photo').src=photo==='blackjack'?'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNDAwIiB2aWV3Qm94PSIwIDAgODAwIDQwMCI+PHJlY3Qgd2lkdGg9IjgwMCIgaGVpZ2h0PSI0MDAiIHJ4PSIyMCIgZmlsbD0iIzE5M2QzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE5MCA0NSkgcm90YXRlKC0xMiA5MCAxNDUpIj48cmVjdCB3aWR0aD0iMTgwIiBoZWlnaHQ9IjI4MCIgcng9IjE0IiBmaWxsPSIjZmZmZGY1IiBzdHJva2U9IiNkNGJhNzYiIHN0cm9rZS13aWR0aD0iNCIvPjx0ZXh0IHg9IjIyIiB5PSI1NSIgZm9udC1mYW1pbHk9Ikdlb3JnaWEiIGZvbnQtc2l6ZT0iNDIiIGZpbGw9IiMyNjM1MmIiPkE8L3RleHQ+PHRleHQgeD0iOTAiIHk9IjE4MyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSIxMDAiPuKZoDwvdGV4dD48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzYwIDQ1KSByb3RhdGUoMTAgOTAgMTQ1KSI+PHJlY3Qgd2lkdGg9IjE4MCIgaGVpZ2h0PSIyODAiIHJ4PSIxNCIgZmlsbD0iI2ZmZmRmNSIgc3Ryb2tlPSIjZDRiYTc2IiBzdHJva2Utd2lkdGg9IjQiLz48dGV4dCB4PSIyMiIgeT0iNTUiIGZvbnQtZmFtaWx5PSJHZW9yZ2lhIiBmb250LXNpemU9IjQyIiBmaWxsPSIjMjYzNTJiIj5LPC90ZXh0Pjx0ZXh0IHg9IjkwIiB5PSIxODMiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMTAwIj7imaA8L3RleHQ+PC9nPjxyZWN0IHg9IjUzMCIgeT0iMjY1IiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjgwIiByeD0iMTIiIGZpbGw9IiNlY2M2NWIiIHN0cm9rZT0iI2ZmZjlkZiIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHRleHQgeD0iNjMwIiB5PSIzMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJHZW9yZ2lhIiBmb250LXNpemU9IjQ0IiBmb250LXdlaWdodD0iYm9sZCIgZmlsbD0iIzI1MzgyYyI+KyQ1MDA8L3RleHQ+PC9zdmc+':'images/'+photo+'.jpg';$('surprise-photo').alt=title;$('surprise-ok').textContent=label;afterSurprise=next;$('surprise').showModal();update();}
$('surprise-ok').onclick=()=>{$('surprise').close();let next=afterSurprise;afterSurprise=null;if(next)next();};
$('surprise').addEventListener('cancel',e=>{e.preventDefault();$('surprise-ok').click();});
function returnScene(){if(state.role==='friends'){friendReturn();return;}if(state.role==='business'){professionalAirport();return;}state.sealed=true;scene('return','Boston','Back to the bus station','Your bus leaves at 20:00. You could return now, or take one last walk through the neighborhood before catching the subway.','street',[
 option('Take the subway back',2.4,()=>confirmReturn({cost:2.4,min:40,energy:-10,note:'Take the subway back'})),
 option('Get a ride back',22,()=>confirmReturn({cost:22,min:30,energy:-4,note:'Get a ride back'})),
 option('One more walk, then take the subway',2.4,()=>confirmReturn({cost:2.4,min:70,energy:-22,d:5,tag:'explore',note:'Explored one more street, then took the subway back'}))]);}
function confirmReturn(action){returnAction=action;$('return-title').textContent=state.role==='business'?'Head to Logan Airport?':state.role==='friends'?'Back to the hotel?':'Head back to the bus station?';$('return-description').textContent='This will finish your day of exploring.';$('return-dialog').querySelector('p:nth-of-type(3)').textContent='Your final resources and result will be revealed on arrival.';$('cancel-return').textContent='Change my choice';$('confirm-return').textContent='Head back';$('return-dialog').showModal();}
function restoreReturnChoice(){
 discardCancelledReturn();
 if(currentView){const v=currentView;scene(v.id,v.place,v.title,v.text,v.photo,v.options,v.visit);}
}
$('cancel-return').onclick=()=>{$('return-dialog').close();returnAction=null;restoreReturnChoice();};
$('return-dialog').addEventListener('cancel',()=>{returnAction=null;restoreReturnChoice();});
$('confirm-return').onclick=()=>{let a=returnAction;returnAction=null;$('return-dialog').close();if(!a)return;if(a.ride){professionalRide(a.ride.cost,a.ride.min);return;}if(apply({...a,allowZeroBalance:state.role==='friends'})){const destination=state.role==='student'?'Bus station':state.role==='friends'?'Hotel':'Logan Airport';state.route.push(destination);if(state.role!=='friends')collect('ticket');finish(state.discovery>=state.goal,state.discovery>=state.goal?'You reached '+destination+' and completed your day of exploring.':'You reached '+destination+', but did not reach the Discovery target.');}};
function finish(success,reason){
 history=[];currentView=null;clearInterval(interval);document.querySelectorAll('dialog[open]').forEach(x=>x.close());state.scene='recap';state.progress=100;$('game').hidden=true;$('recap').hidden=false;
 $('result-badge').textContent=success?'✓ TRIP SUCCESSFUL':'× TRIP INCOMPLETE';$('result-badge').classList.toggle('failure',!success);$('recap-title').textContent=success?'Your day in Boston, collected.':'This is where the day ends.';$('recap-reason').textContent=reason;
 $('recap-stats').innerHTML=[['ENERGY',Math.max(0,state.energy)],['BUDGET',money(state.budget)],['TIME',clock(state.time)],['DISCOVERY',state.discovery+'%']].map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('');
 $('collection').innerHTML=state.items.map((key,i)=>`<div class="collect-pin" style="--tilt:${i%2?4:-5}deg;--delay:${i*.1}s">${sticker(key)}<span>${icons[key][0]}</span></div>`).join('');
 $('recap-route').textContent=state.route.join(' → ');$('recap-log').replaceChildren();state.log.forEach(x=>{let li=document.createElement('li');li.textContent=x;$('recap-log').append(li);});
 let tag=Object.keys(state.tags).sort((a,b)=>state.tags[b]-state.tags[a])[0];let types={explore:['The Curious Explorer','You made room for extra stops and discoveries beyond your original plan.'],collect:['The Souvenir Collector','Drinks, postcards, and little keepsakes became your own collection of Boston.'],careful:['The Thoughtful Planner','You watched your spending and saved your resources for the experiences you wanted.']};$('personality-title').textContent=types[tag][0];$('personality-text').textContent=types[tag][1];
}
document.querySelectorAll('[data-character]').forEach(b=>{b.onclick=()=>{chosen=b.dataset.character;document.querySelectorAll('[data-character]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');});$('start').textContent='Start your day';};});
$('start').onclick=start;$('replay').onclick=()=>{$('recap').hidden=true;$('welcome').hidden=false;$('traveler-label').textContent='CHOOSE YOUR TRAVELER';};
$('pause-timer').onclick=()=>{paused=!paused;$('pause-timer').textContent=paused?'Resume':'Pause';};$('emergency').addEventListener('cancel',e=>e.preventDefault());
[['open-how-to','how-to-dialog'],['open-about','about-dialog'],['open-behind','behind-dialog']].forEach(([a,b])=>{$(a).onclick=()=>{if(a==='open-how-to'){pendingStart=false;$(b).querySelector('form button').textContent='Got it';}$(b).showModal();};});
$('role-intro').querySelector('form').addEventListener('submit',()=>{if(pendingStart){pendingStart=false;beginTrip();}});
$('role-intro').addEventListener('cancel',()=>{pendingStart=false;});
$('start').textContent='Start your day';$('sealed-note').textContent='Budget and Discovery will be revealed on arrival.';

// Size only the phone photo to the space left by the current story.
function fitPhonePhoto() {
  const app=document.querySelector('.app');
  if(!matchMedia('(max-width:600px) and (orientation:portrait)').matches){app.style.removeProperty('--mobile-photo-width');return;}
  if($('game').hidden)return;
  const layout=document.querySelector('.scene-layout');
  const story=document.querySelector('.story');
  const caption=document.querySelector('.photo-card figcaption');
  const available=layout.clientHeight-story.offsetHeight-caption.offsetHeight-30;
  app.style.setProperty('--mobile-photo-width',Math.max(90,Math.min(340,available*4/3+12))+'px');
}
function fitDesktopStage(){
 const app=document.querySelector('.app');
 if(matchMedia('(max-width:600px)').matches||$('game').hidden){app.classList.remove('needs-space');return;}
 const layout=document.querySelector('.scene-layout'),story=document.querySelector('.story');
 const style=getComputedStyle(app),gameStyle=getComputedStyle($('game'));
 const canvas=Math.min(760,window.innerHeight-36);
 const room=canvas-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-4-document.querySelector('.topbar').offsetHeight-parseFloat(gameStyle.paddingTop)-document.querySelector('.resources').offsetHeight-45-2*parseFloat(gameStyle.rowGap);
 const required=story.offsetHeight+30;
 app.style.setProperty('--stage-min-height',required+'px');
 app.style.setProperty('--desktop-photo-width',Math.max(180,Math.min(layout.clientWidth/2-16,(Math.max(room,required)-88)*4/3))+'px');
 app.classList.toggle('needs-space',required>room+1);
}
// Coalesce resize notifications into one layout pass per animation frame.
let layoutFrame=0;
function scheduleLayoutFit(){
 if(layoutFrame)return;
 layoutFrame=requestAnimationFrame(()=>{
  layoutFrame=0;fitPhonePhoto();fitDesktopStage();
 });
}
const phoneObserver=new ResizeObserver(scheduleLayoutFit);
phoneObserver.observe(document.querySelector('.scene-layout'));
phoneObserver.observe(document.querySelector('.story'));
window.addEventListener('resize',scheduleLayoutFit);
if(document.fonts)document.fonts.ready.then(scheduleLayoutFit);

$('close-role-intro').onclick=()=>{pendingStart=false;$('role-intro').close();};

function saveCheckpoint(){
 if(!currentView||state.scene==='recap')return;
 history.push({state:JSON.parse(JSON.stringify(state)),view:currentView});
}
function discardCancelledReturn(){
 const last=history[history.length-1];
 if(last&&last.view.id===state.scene&&JSON.stringify(last.state)===JSON.stringify(state))history.pop();
}
function goBack(){
 if(!state||state.scene==='recap')return;
 if(!history.length){clearInterval(interval);resolved=true;pendingStart=false;currentView=null;returnAction=null;afterSurprise=null;state=null;$('game').hidden=true;$('recap').hidden=true;$('welcome').hidden=false;$('traveler-label').textContent='CHOOSE YOUR TRAVELER';return;}
 clearInterval(interval);resolved=true;paused=false;afterSurprise=null;returnAction=null;
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 const checkpoint=history.pop();state=JSON.parse(JSON.stringify(checkpoint.state));
 const v=checkpoint.view;showGame();scene(v.id,v.place,v.title,v.text,v.photo,v.options,v.visit);
}
$('go-back').onclick=goBack;

function friendNewbury(){scene('friend-newbury','Newbury Street','10:00 · Out of the hotel','You leave the hotel with no fixed plan. Your friend spots a matcha shop with a 30-minute queue; you want to browse nearby shops. You share $240 and need to return before midnight.','newbury',[
 option('Queue together for two matchas',16,()=>friendStart(16,60,'together'),'matcha'),
 option('Look around while your friend queues',8,()=>friendStart(8,45,'apart')),
 option('Suggest coffee instead',8,()=>friendStart(8,25,'coffee'),'drink')],'Newbury Street');}
function friendStart(cost,min,preference){
 if(!apply({cost,min,energy:-8,d:10,item:preference==='coffee'?'drink':'matcha',note:preference==='apart'?'Explored separately on Newbury Street':'Started the day on Newbury Street'}))return;
 if(preference==='coffee'){friendCommon();return;}
 surprise(preference==='apart'?'Meet you outside':'Worth the wait!',preference==='apart'?'You return as your friend picks up their matcha. They show you the drink; you show them what you found.':'After the 30-minute queue, you get your matchas and find a spot outside for the first sip.','matcha','Keep this moment',friendCommon);
}
function friendCommon(){scene('friend-common','Boston Common (park)','Lunch in Boston Common','You brought sandwiches from the hotel and find a bench in Boston Common park. A squirrel watches from the grass as you set down your bag.','common',[option('Unpack your lunch',0,()=>{if(apply({min:30,energy:-6}))emergency();})],'Boston Common');}
function resolveFriendSquirrel(kind){if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();state.lostLunch=kind!=='protect';if(apply({min:kind==='protect'?20:30,energy:kind==='protect'?10:-10,d:10,item:kind==='photo'?'squirrel':null,note:kind==='protect'?'Saved your shared lunch':'Lost most of your shared lunch'}))friendMarket();}
function friendMarket(){scene('friend-market','Quincy Market','Choosing food together',state.lostLunch?'Most of your lunch is gone, so you need more food. You want a proper meal; your friend wants to try a little of everything.':'After your picnic, you browse Quincy Market. Your friend wants to try several snacks, while you would rather choose one thing.','market',[
 option('Pick a few things to share',18,()=>friendFood(18,50,'share'),'chowder'),
 option('Order separately and meet outside',42,()=>friendFood(42,40,'apart'),'lobster'),
 option('Let your friend choose this time',30,()=>friendFood(30,55,'compromise'),'sandwich')],'Quincy Market');}
function friendFood(cost,min,choice){if(apply({cost,min,energy:20,d:10,item:choice==='apart'?'lobster':choice==='compromise'?'sandwich':'chowder',tag:choice==='share'?'careful':'collect',note:'Food at Quincy Market: '+choice})){if(apply({min:40,energy:-12}))friendSeaport();}}
function friendSeaport(){if(!state.seaportAwarded){state.seaportAwarded=true;if(!apply({d:10}))return;}scene('friend-seaport','Seaport','Whales or the waterfront?','You want to go whale watching. Your friend would rather stay on shore and is worried about seasickness. The boat trip takes most of the afternoon.','seaport',[
 option('Talk your friend into joining you',140,()=>friendBoat(140,false),'whale'),
 option('Go alone; meet at the hotel later',70,()=>friendBoat(70,true),'whale'),
 option('Stay together and explore Seaport',0,()=>{if(apply({min:45,energy:-10,note:'Stayed on shore in Seaport'}))friendSunset();})],'Seaport');}
function friendBoat(cost,alone){state.wentWhaling=true;if(apply({cost,min:200,energy:-24,d:10,item:'whale',tag:'explore',note:alone?'Went whale watching alone':'Went whale watching together'})){collect('rainbow');surprise('Whales—and a rainbow','A whale surfaces near the boat. Farther out, a rainbow appears over the water. You lift your phone, then notice how much the boat is moving.','whale','Keep this moment',friendSeasick);}}
function friendSeasick(){
 state.scene='friend-seasick';state.progress=62;update();resolved=false;paused=false;remaining=8;$('event-title').textContent='You feel seasick';$('emergency').querySelector('p:not(.label)').textContent='The horizon tilts again. What do you do?';$('event-choices').replaceChildren();
 [['rest','Put the phone away and sit down'],['help','Ask for help'],['photo','Take one last photo']].forEach(([k,t])=>{const b=document.createElement('button');b.className='choice';b.textContent=t;b.onclick=()=>resolveSeasick(k);$('event-choices').append(b);});
 $('emergency').querySelector('.timer-footer span').textContent='No answer: lose extra energy.';$('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();$('event-title').focus({preventScroll:true});interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveSeasick('timeout');}},1000);
}
function resolveSeasick(choice){if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();const loss=choice==='rest'?-6:choice==='help'?-8:-22;
 if(apply({min:15,energy:loss,note:choice==='photo'?'Kept photographing despite seasickness':'Stopped to manage seasickness'})){surprise('Back on land','The boat completes its scheduled trip. You return to the hotel and rest; the remaining sightseeing plans will have to wait.','boat-return','Rest at the hotel',()=>{if(apply({cost:4.8,min:90,energy:20,note:'Returned to the hotel and rested after the boat trip'}))friendEvening();});}}
function friendSunset(){scene('friend-sunset','Seaport','The waterfront at sunset','You decide to spend the afternoon on the waterfront and stay for sunset. There is time to rest, explore, or find somewhere for a drink.','sunset',[
 option('Sit down and watch the sunset',0,()=>friendSunsetChoice(60,8,15,'careful')),
 option('Walk farther for a good photo',0,()=>friendSunsetChoice(65,-18,20,'explore'),'boston'),
 option('Get two drinks and stay a while',12,()=>friendSunsetChoice(60,10,15,'collect',12),'drink')]);}
function friendSunsetChoice(min,energy,d,tag,cost=0){min=Math.max(min,17*60+30-state.time);if(apply({cost,min,energy,d,item:'sunset',tag,note:'Watched the Seaport sunset'}))friendEvening();}
function friendEvening(){state.sealed=false;scene('friend-evening',state.wentWhaling?'Hotel':'Seaport','One more stop?',state.wentWhaling?'Back together at the hotel, you feel better after resting. Your friend shows you Encore on their phone. You missed the rest of your sightseeing plans—are you up for going out again?':'You have finished at the waterfront. Your friend suggests one more stop: Encore. You could go together, or call it a day.','encore',[
 option('Go to Encore together',16,()=>{if(apply({cost:16,min:45,energy:-6,d:15,item:'encore',note:'Visited Encore together'}))friendCasino();},'encore'),
 option(state.wentWhaling?'Stay at the hotel':'Head back to the hotel',state.wentWhaling?0:4.8,()=>confirmReturn({cost:state.wentWhaling?0:4.8,min:state.wentWhaling?0:40,energy:state.wentWhaling?0:-6,note:'Finished the day at the hotel'}))]);}
function friendCasino(){
 state.casinoRounds=0;
 scene('friend-casino','Encore','At Encore','You explore the lobby and stop by the gaming floor. You are both over 21. Your friend stops beside a table: “Just one round?”','encore',[
  option('Just look around, then leave',0,friendReturn),
  option('Set aside $20 to play',20,()=>casinoBet(20),'chip'),
  option('Try $50',50,()=>casinoBet(50),'chip')],'Encore');
}
function casinoBust(){
 const lost=state.budget;state.budget=0;state.time+=90;state.energy=Math.max(0,state.energy-3);
 state.log.push(clock(state.time)+' · Lost the remaining $'+lost.toFixed(2)+' at Encore');collect('chip');update();
 surprise('No money left','The last chips are gone. Your friend checks the balance: there is nothing left for the journey back. Your trip ends here.','encore','See trip recap',()=>finish(false,'Your budget has run out. You cannot complete the return journey.'));
}
function casinoWin(cost){
 if(!apply({cost,reward:500,min:90,energy:-3,item:'blackjack',tag:'collect',note:'Blackjack! Won $500'}))return;
 state.blackjackWon=true;
 surprise('Blackjack!','You win $500. Your friend pulls you away from the table: “We are heading back to the hotel!”','blackjack','Take the winnings and head back',casinoWinnerHome);
}
function casinoWinnerHome(){
 if(!apply({cost:24,min:30,energy:-3,note:'Took a ride back to the hotel with the winnings'}))return;
 state.route.push('Hotel');finish(state.discovery>=state.goal,state.discovery>=state.goal?'You reached Hotel and completed your day of exploring.':'You reached Hotel, but did not reach the Discovery target.');
}
function casinoBet(cost){
 if(cost>=state.budget){casinoBust();return;}
 if(state.previousBet===20&&cost===50&&!state.blackjackWon){casinoWin(cost);return;}
 if(!apply({cost,min:90,energy:-3,item:'chip',tag:'collect',note:'Lost $'+cost+' at Encore'}))return;
 state.casinoRounds=(state.casinoRounds||0)+1;state.previousBet=cost;
 if(state.budget<30&&!state.casinoEmergencySeen){casinoEmergency();return;}
 casinoContinue();
}
function casinoContinue(){
 const round=state.casinoRounds||0;
 const stakes=state.budget<=100||round<2?[20,50]:round<3||state.budget<=200?[50,100]:[100,200];
 const reactions=['The dealer takes your chips. Your friend leans closer: “Another round, or should we leave?”','Another stack disappears. Your friend stops smiling: “We still need to get back.”','You reach for more chips. Your friend puts their phone beside them, showing the time.'];
 scene('friend-bet','Encore','Another round?',reactions[Math.min(round-1,2)]||reactions[0],'encore',[
  option('Stop here and head back',0,friendReturn),
  ...stakes.map(amount=>option('Play $'+amount+(amount>=state.budget?' — risk your remaining money':''),amount,()=>casinoBet(amount),'chip'))]);
 $('scene-title').textContent='Round '+(round+1)+' · Another round?';
}
function casinoEmergency(){
 state.casinoEmergencySeen=true;state.scene='casino-emergency';state.progress=92;update();resolved=false;paused=false;remaining=8;
 $('event-title').textContent='That’s our ride home.';
 $('emergency').querySelector('p:not(.label)').textContent='Your friend checks the balance. Less than $30 left—and you still need to get back to the hotel.';
 $('event-choices').replaceChildren();
 const choices=[['leave','Save the money and leave'],['subway','Keep $4.80 for the subway; bet the rest'],['all','One last bet—all in']];
 choices.forEach(([key,text])=>{const button=document.createElement('button');button.className='choice';button.textContent=text;button.disabled=key==='subway'&&state.budget<=4.8;button.onclick=()=>resolveCasinoEmergency(key);$('event-choices').append(button);});
 $('emergency').querySelector('.timer-footer span').textContent='No answer: save the money and leave.';
 $('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();$('event-title').focus({preventScroll:true});
 interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveCasinoEmergency('leave');}},1000);
}
function resolveCasinoEmergency(choice){
 if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();
 if(choice==='all'){casinoWin(state.budget);return;}
 if(choice==='subway'){
  if(!apply({cost:Math.round((state.budget-4.8)*100)/100,min:45,energy:-3,item:'chip',note:'Lost the last bet; kept $4.80 for the subway'}))return;
  scene('friend-return','Encore','The subway home','You saved exactly enough for two subway fares. The journey takes about an hour; your friend is already checking the route.','green-line',[
   option('Take the subway back to the hotel',4.8,()=>casinoSubwayHome(),'subway')]);return;
 }
 friendReturn();
}
function casinoSubwayHome(){
 if(!apply({cost:4.8,min:60,energy:-4,allowZeroBalance:true,note:'Took the subway back to the hotel'}))return;
 state.route.push('Hotel');
 finish(state.discovery>=state.goal,state.discovery>=state.goal?'You reached Hotel and completed your day of exploring.':'You reached Hotel, but did not reach the Discovery target.');
}
function friendReturn(){state.sealed=true;scene('friend-return','Boston','Back to the hotel','You are ready to head back. Choose how to return; your final resources and discoveries will be revealed on arrival.','street',[
 option('Take the subway together',4.8,()=>confirmReturn({cost:4.8,min:40,energy:-4,note:'Took the subway back to the hotel'})),
 option('Get a ride together',24,()=>confirmReturn({cost:24,min:30,energy:-3,note:'Got a ride back to the hotel'})),
 option('Walk back together',0,()=>confirmReturn({min:75,energy:-25,note:'Walked back to the hotel'}))]);}

function professionalLunch(){scene('professional-lunch','Downtown','12:00 · The meeting is over','Your last meeting ends at noon. You have your bag with you and a 20:00 flight home. You need to reach Logan by 18:00, but there is time to see a little of Boston first.','downtown',[
 option('Sit down for lunch',28,()=>professionalMeal(28,75,15,10),'sandwich'),
 option('Get something to take away',12,()=>professionalMeal(12,25,8,8),'sandwich'),
 option('Leave now; eat later',0,()=>professionalMeal(0,10,-10,0))]);}
function professionalMeal(cost,min,energy,d){if(apply({cost,min,energy,d,item:cost?'sandwich':null,note:cost?'Had lunch after the meeting':'Left the meeting without lunch'}))professionalCity();}
function professionalCity(){scene('professional-city','Downtown','A walk downtown','Walking through downtown, you notice a Boston sign tucked along your route. You could stop for a photo, explore a little farther, or get moving to Newbury Street.','boston-sign',[
 option('Stop for a photo',0,()=>professionalWalk(25,-10,20),'boston'),
 option('Explore a few more streets',0,()=>professionalWalk(60,-18,30),'boston'),
 option('Get a ride to Newbury Street',22,()=>{state.alreadyNewbury=true;if(apply({cost:22,min:25,energy:-3,note:'Skipped the downtown walk and took a ride'}))professionalWork();})],'Downtown');}
function professionalWalk(min,energy,d){if(apply({min,energy,d,item:'boston',tag:'explore',note:'Explored downtown and photographed the Boston sign'}))professionalWork();}
function professionalWork(){
 state.scene='professional-work';state.progress=38;update();resolved=false;paused=false;remaining=8;
 $('event-title').textContent='Urgent message from work';
 $('emergency').querySelector('p:not(.label)').textContent='A colleague needs a corrected file this afternoon. Work here, find a seat at Boston Public Library, or reply now and finish it later?';
 $('event-choices').replaceChildren();
 [['here','Handle it here · $0'],['library','Go to Public Library · $18'],['later','Reply now; finish later · $0']].forEach(([key,text])=>{
  const button=document.createElement('button');button.className='choice';button.textContent=text;button.onclick=()=>resolveWork(key);$('event-choices').append(button);
 });
 $('emergency').querySelector('.timer-footer span').textContent='No answer: reply now and finish the file later.';
 $('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();$('event-title').focus({preventScroll:true});
 interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveWork('later');}},1000);
}
function resolveWork(choice){
 if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();
 if(choice==='library')professionalTask(18,75,-12,25,false);
 else if(choice==='here')professionalTask(0,25,-14,0,false);
 else professionalTask(0,5,-3,0,true);
}
function professionalTask(cost,min,energy,d,pending){
 state.pendingWork=pending;
 if(!apply({cost,min,energy,d,item:cost?'library':null,note:pending?'Postponed the work task':cost?'Worked at Boston Public Library':'Handled the file where you were'}))return;
 if(cost>0){
  state.route.push('Boston Public Library');state.alreadyNewbury=false;
  scene('professional-library','Boston Public Library','A seat at the library','You find a seat in the reading room, open your laptop, and send the corrected file. Before leaving, you take a moment to look around.','library',[
   option('Pack up and continue to Newbury Street',0,professionalAfterWork)
  ]);
 }else professionalAfterWork();
}
function professionalAfterWork(){
 const move=state.alreadyNewbury?{min:5,energy:-2}:{cost:18,min:25,energy:-4};
 if(apply(move))professionalMatcha();
}
function professionalMatcha(){scene('professional-matcha','Newbury Street','A message from home','A family member sends a video of a matcha shop: “Aren’t you nearby? Try it for me!” You find the shop, but the queue is about 30 minutes long.','newbury',[
 option('Wait and try the matcha',8,()=>professionalDrink(8,35,3,8,'matcha'),'matcha'),
 option('Send a photo; save it for next time',0,()=>professionalDrink(0,5,-2,3,null),'boston'),
 option('Try a drink without the queue',6,()=>professionalDrink(6,10,3,5,'drink'),'drink')],'Newbury Street');}
function professionalDrink(cost,min,energy,d,item){if(apply({cost,min,energy,d,item,note:item?'Sent home a photo of your drink':'Sent home a photo of the shop'})){if(item==='matcha')surprise('Worth the wait!','You send a photo home before taking your first sip. The reply arrives almost immediately: “Next time, take me too.”','matcha','Keep this moment',professionalLastStop);else professionalLastStop();}}
function professionalLastStop(){state.sealed=true;scene('professional-last','Back Bay','Before the airport','You check the time. There is one more place you would like to see, but leaving for Logan now would give you a bigger buffer.','street',[
 option('Walk around Copley Square',0,()=>{if(apply({min:30,energy:-18,d:12,tag:'explore',note:'Explored Copley Square'}))professionalAirport();}),
 option('Get a ride, then take a short park walk',18,()=>{if(apply({cost:18,min:40,energy:-12,d:15,tag:'explore',note:'Visited the park before the airport'}))professionalAirport();}),
 option('Go to Logan Airport now',0,professionalAirport)]);}
function professionalAirport(){state.sealed=true;scene('professional-airport','Boston','Getting to Logan','You request a ride. One driver is farther away, while another is close by at a higher fare. Your airport arrival deadline is 18:00.','logan-airport',[
 option('Wait for the lower fare',28,()=>confirmAirportRide(28,65)),
 option('Book the nearby driver',48,()=>confirmAirportRide(48,45)),
 option('Walk to an easier pickup point',35,()=>confirmAirportRide(35,55))]);}
function confirmAirportRide(cost,min){confirmReturn({ride:{cost,min}});$('confirm-return').textContent='Go to Logan';}
function professionalRide(cost,min){state.airportTravelMinutes=min;if(apply({cost,energy:-4,note:'Booked a ride to Logan'})){if(state.pendingWork){state.pendingWork=false;if(!apply({min:20,energy:-10,note:'Finished the work task during pickup delays'}))return;}professionalTraffic();}}
function professionalTraffic(){
 state.scene='professional-traffic';state.progress=96;update();resolved=false;paused=false;remaining=8;$('event-title').textContent='Traffic is building';$('emergency').querySelector('p:not(.label)').textContent='The driver asks whether to follow a suggested detour.';$('event-choices').replaceChildren();
 [['detour','Take the detour · $18'],['stay','Stay on this route · $0'],['driver','Let the driver choose · $0']].forEach(([k,t])=>{let b=document.createElement('button');b.className='choice';b.textContent=t;b.onclick=()=>resolveTraffic(k);$('event-choices').append(b);});
 $('emergency').querySelector('.timer-footer span').textContent='No answer: stay on the current route.';$('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();$('event-title').focus({preventScroll:true});interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveTraffic('stay');}},1000);
}
function resolveTraffic(choice){if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();const travelMinutes=state.airportTravelMinutes??55;const action=choice==='detour'?{cost:18,min:Math.max(20,travelMinutes-20),energy:-4}:choice==='driver'?{min:travelMinutes+25,energy:-6}:{min:travelMinutes+40,energy:-8};
 if(apply({...action,note:'Airport traffic: '+choice})){state.route.push('Logan Airport');collect('ticket');finish(state.discovery>=state.goal,state.discovery>=state.goal?'You reached Logan on time, with a day in Boston to remember.':'You reached Logan on time, but did not reach the Discovery target.');}}
