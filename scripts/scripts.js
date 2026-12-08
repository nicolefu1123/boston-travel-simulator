const $ = id => document.getElementById(id);
let chosen='student',state,interval,paused=false,remaining=5,resolved=false,afterSurprise,returnAction;
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
const money=n=>'$'+n.toFixed(2).replace(/\.00$/,'');
const icons={card:['Postcard','✉'],magnet:['Art magnet','▣'],matcha:['Matcha','🥤'],drink:['Drink','☕'],squirrel:['Squirrel photo','🐿'],sandwich:['Sandwich','🥪'],snack:['Pastry','🥐'],dinner:['Sandwich meal','🥪'],chowder:['Clam Chowder','🥣'],lobster:['Lobster roll','🦞'],boston:['Boston photo','📷'],kitty:['Hello Kitty plush','🎀'],ticket:['Bus ticket','🎫']};
function sticker(key){const [name,symbol]=icons[key];return `<svg class="sticker" viewBox="0 0 64 64" role="img" aria-label="${name}"><rect x="4" y="4" width="56" height="56" rx="12" fill="#fffdf2" stroke="#fff" stroke-width="6"/><rect x="6" y="6" width="52" height="52" rx="10" fill="none" stroke="#8b9b7e"/><text x="32" y="43" text-anchor="middle" font-size="34">${symbol}</text></svg>`;}
function collect(key){if(!state.items.includes(key))state.items.push(key);}
function update(){
 $('budget').textContent=state.sealed?'SEALED':money(state.budget);$('clock').textContent=clock(state.time);
 $('discovery-value').textContent=state.sealed?'?':Math.min(100,state.discovery)+'%';$('discovery').classList.toggle('sealed',state.sealed);$('discovery').style.setProperty('--percent',Math.min(100,state.discovery)+'%');
 document.querySelectorAll('#energy i').forEach((x,i)=>x.classList.toggle('empty',i>=Math.ceil(state.energy/20)));
 $('energy').setAttribute('aria-label',`Energy ${state.energy}`);$('sealed-note').hidden=!state.sealed;
 const progress=Math.min(100,(state.time-660)/540*100);$('journey-fill').style.width=progress+'%';$('journey-person').style.left=progress+'%';
}
function apply({cost=0,min=0,energy=0,d=0,item,tag,note}={}){
 if(cost>state.budget){finish(false,'You do not have enough money for this return journey.');return false;}
 state.budget=Math.round((state.budget-cost)*100)/100;state.time+=min;state.energy=Math.min(100,state.energy+energy);state.discovery=Math.min(100,state.discovery+d);
 if(item)collect(item);if(tag)state.tags[tag]++;if(note)state.log.push(`${clock(state.time)} · ${note}`);update();
 if(state.budget<=0){finish(false,'Your budget has run out. You cannot complete the return journey.');return false;}
 if(state.energy<=0){finish(false,'You have run out of energy and cannot continue today.');return false;}
 if(state.time>1200){finish(false,'You missed your 20:00 bus home.');return false;}return true;
}
function option(text,price,run,icon){return{text,price,run,icon};}
function scene(id,place,title,text,photo,options,visit){
 state.scene=id;if(visit&&!state.route.includes(visit))state.route.push(visit);
 $('scene-location').textContent=place;$('scene-title').textContent=title;$('scene-text').textContent=text;$('place-name').textContent=place;$('photo-time').textContent=clock(state.time);
 $('scene-photo').src='images/'+photo+'.jpg';$('scene-photo').alt=place+' · Original photograph';$('choices').replaceChildren();$('last-change').textContent=state.feedback||'';state.feedback='';
 options.forEach(o=>{let b=document.createElement('button');b.className='choice';b.innerHTML=`<span class="option-label">${o.icon?sticker(o.icon):''}<span></span></span><span></span>`;b.querySelector('.option-label span').textContent=o.text;b.lastElementChild.textContent=o.price===null?'':money(o.price);
 if(o.price!==null&&o.price>state.budget&&!state.sealed){b.disabled=true;b.lastElementChild.textContent+=' · Not enough money';}
 b.onclick=()=>{if(state.scene!==id)return;b.disabled=true;o.run();};$('choices').append(b);});update();
}
function showGame(){ $('welcome').hidden=true;$('recap').hidden=true;$('game').hidden=false; }
function start(){
 if(chosen!=='student'){$('soon').showModal();return;}
 clearInterval(interval);state={budget:45,energy:85,time:660,discovery:0,sealed:false,items:[],route:['Boston bus station'],log:[],tags:{explore:0,collect:0,careful:0},feedback:''};$('traveler-label').textContent='STUDENT · DAY PASS';showGame();arrival();
}
function arrival(){scene('arrival','Boston','11:00 · Arriving in Boston','After a few hours on the bus, you are a little tired—but you have been looking forward to the MFA. Your lunch is packed, and your bus home leaves at 20:00.','downtown',[
 option('Take the T to the MFA',2.4,()=>{if(apply({cost:2.4,min:35,energy:-5,note:'Took the T to the MFA'}))mfa();}),
 option('Start the day on Newbury Street',2.4,()=>{if(apply({cost:2.4,min:30,energy:-5,note:'Started on Newbury Street; did not visit the MFA'}))newbury();})]);}
function mfa(){scene('mfa','MFA','At the MFA','Your student ID gets you into the MFA for free. After visiting your favorite galleries, you still have a little time. On the way out, the museum shop has a postcard and an art magnet you like.','mfa',[
 option('Visit one more gallery',0,()=>leaveMfa(0,110,30,null,'explore')),
 option('Buy a postcard',3,()=>leaveMfa(3,85,20,'card','collect'),'card'),
 option('Buy the postcard and magnet',11,()=>{collect('magnet');leaveMfa(11,85,20,'card','collect');},'magnet')],'MFA');}
function leaveMfa(cost,min,d,item,tag){if(apply({cost,min,energy:-15,d,item,tag,note:item?'Visited the MFA and bought souvenirs':'Visited an extra gallery'})){if(apply({min:30,energy:-8}))newbury();}}
function newbury(){scene('newbury','Newbury Street','On Newbury Street','On Newbury Street, you spot the matcha shop you saved. The line is about 30 minutes long. You have brought lunch, but a drink sounds good.','newbury',[
 option('Join the matcha line',8,()=>leaveNewbury(8,35,3,'matcha'),'matcha'),option('Get a drink without the wait',4,()=>leaveNewbury(4,10,3,'drink'),'drink'),option('Keep walking',0,()=>leaveNewbury(0,5,-2,null))],'Newbury Street');}
function leaveNewbury(cost,min,energy,item){if(apply({cost,min,energy,d:5,item,tag:item?'collect':'careful',note:item?'Bought a drink on Newbury Street':'Walked along Newbury Street'})){if(item==='matcha'){surprise('Worth the wait!','You finally try the matcha you have been looking forward to. One sip, and you are glad you stayed.','matcha','Add to my collection',lunchPlan);}else lunchPlan();}}
function lunchPlan(){scene('lunch-plan','Newbury Street','Time for lunch','It is time for lunch. You could sit down with your packed lunch in Boston Common, or have a quick bite and head straight downtown.','street',[
 option('Have lunch in Boston Common',0,()=>{if(apply({min:20,energy:-6}))common();}),
 option('Eat your packed lunch, then go downtown',0,()=>{state.fullLunch=true;if(apply({min:30,energy:12,note:'Ate packed lunch and went straight downtown'}))transport();})]);}
function common(){scene('common','Boston Common','Lunch in the park','You find a bench and take out your lunch. As you open the bag, a squirrel grabs some food. It has not gone far—you need to react.','common',[
 option('Open your lunch bag',0,emergency)],'Boston Common');}
function emergency(){
 resolved=false;paused=false;remaining=5;$('event-title').textContent='A squirrel grabbed your lunch!';$('emergency').querySelector('p:not(.label)').textContent='It is still nearby. What do you do?';$('event-choices').innerHTML='';
 [['protect','Protect the rest'],['chase','Try to get it back'],['photo','Take a photo']].forEach(([id,text])=>{let b=document.createElement('button');b.className='choice';b.textContent=text;b.onclick=()=>resolveEvent(id);$('event-choices').append(b);});
 $('emergency').querySelector('.timer-footer span').textContent='No answer: lose most of your lunch.';$('pause-timer').textContent='Pause';drawTimer();$('emergency').showModal();interval=setInterval(()=>{if(!paused){remaining--;drawTimer();if(remaining<=0)resolveEvent('timeout');}},1000);
}
function drawTimer(){$('countdown').textContent='00:0'+remaining;$('timer-fill').style.width=remaining/5*100+'%';}
function resolveEvent(kind){if(resolved)return;resolved=true;clearInterval(interval);$('emergency').close();
 const protectedFood=kind==='protect';state.fullLunch=protectedFood;if(!apply({min:protectedFood?25:30,energy:protectedFood?20:-3,d:10,item:kind==='photo'?'squirrel':null,note:protectedFood?'Saved most of your lunch':kind==='photo'?'Photographed the squirrel; lost most of your lunch':'The squirrel took most of your lunch'}))return;
 if(protectedFood){state.feedback='Lunch saved. After a rest, you are ready to move on.';transport();}else supplement();}
function supplement(){scene('supplement','Boston Common','Replacing your lunch','There is not enough food left in your bag. A nearby shop sells sandwiches and pastries, but this was not part of your budget.','common',[
 option('Buy a sandwich',9,()=>{if(apply({cost:9,min:15,energy:20,item:'sandwich',note:'Bought a replacement sandwich'}))transport();},'sandwich'),
 option('Get a pastry for now',5,()=>{if(apply({cost:5,min:10,energy:8,item:'snack',note:'Bought a pastry after losing lunch'}))transport();},'snack')]);}
function transport(){scene('transport','Downtown','Getting to Quincy Market','Next is Quincy Market. Your feet could use a break: walk, take the T, or get a ride. You could also skip the market, grab a simple meal, and head to TD Garden.','downtown',[
 option('Walk to Quincy Market',0,()=>{if(apply({min:45,energy:-16,d:10,tag:'explore',note:'Found the Boston sign while walking'})){collect('boston');surprise('An unexpected Boston stop','Along the way, you discover a Boston sign and stop for a photo. An unplanned stop, now part of your day.','boston-sign','Keep this photo',market);}}),
 option('Take the T to Quincy Market',2.4,()=>{if(apply({cost:2.4,min:30,energy:-6,note:'Take the T to Quincy Market'}))market();}),
 option('Get a ride to Quincy Market',16,()=>{if(apply({cost:16,min:25,energy:-2,note:'Get a ride to Quincy Market'}))market();}),
 option('Get a simple meal, then go to TD Garden',8,()=>{if(apply({cost:8,min:55,energy:3,item:'sandwich',note:'Bought a simple dinner; skipped Quincy Market'}))td();},'sandwich')]);}
function market(){if(state.budget<12){scene('market-budget','Quincy Market','Dinner on a budget','The meals you wanted cost more than you have left. You could get something simple, or save the rest for your journey back.','market',[option('Get a simple bite before heading back',5,()=>{if(apply({cost:5,min:30,energy:12,d:15,item:'snack',note:'Chose a cheaper dinner'}))afterDinner();},'snack'),option('Save the bus fare and head back',0,returnScene)],'Quincy Market');return;}scene('market','Quincy Market','Dinner at Quincy Market','After a look around the market, you choose something for dinner. Afterwards, there is still TD Garden—or you could head back early.','market',[
 option('Sandwich meal',12,()=>dinner(12,20,'dinner'),'dinner'),option('Clam chowder with bread',16,()=>dinner(16,22,'chowder'),'chowder'),option('Lobster roll meal',29,()=>dinner(29,24,'lobster'),'lobster')],'Quincy Market');}
function dinner(cost,energy,item){if(apply({cost,min:60,energy,d:15,item,note:'Dinner: '+icons[item][0]}))afterDinner();}
function afterDinner(){scene('after-dinner','Quincy Market','After dinner','TD Garden is still on your list. You have already walked quite a bit, and there is a bus to catch tonight.','foodhall',[
 option('Visit TD Garden for a photo',0,()=>{if(apply({min:20,energy:-6}))td();}),
 option('Rest, then head back',0,()=>{if(apply({min:25,energy:10,note:'Rested after dinner; skipped TD Garden'}))returnScene();}),
 option('Head straight back',0,returnScene)]);}
function td(){scene('td','TD Garden','A stop at TD Garden','You love the Celtics, but game tickets are not in the budget today. Outside TD Garden, another solo visitor asks if you could take his photo.','td',[
 option('Take his photo',0,()=>{if(apply({min:35,energy:-5,d:15,tag:'explore',note:'Visited TD Garden and helped a visitor with a photo'})){collect('kitty');surprise('A Hello Kitty surprise','After the photo, he takes a Hello Kitty plush out of his bag. “Thanks! This one is for you—I have an extra.”','kitty','Thank you!',returnScene);}}),
 option('Politely decline',0,()=>leaveTd('politely declined the photo request')),
 option('Wave and keep walking',0,()=>leaveTd('continued exploring'))],'TD Garden');}
function leaveTd(note){if(apply({min:25,energy:-5,d:15,note:'Visited TD Garden; '+note}))returnScene();}
function surprise(title,text,photo,label,next){$('surprise-title').textContent=title;$('surprise-text').textContent=text;$('surprise-photo').src='images/'+photo+'.jpg';$('surprise-photo').alt=title;$('surprise-ok').textContent=label;afterSurprise=next;$('surprise').showModal();update();}
$('surprise-ok').onclick=()=>{$('surprise').close();let next=afterSurprise;afterSurprise=null;if(next)next();};
$('surprise').addEventListener('cancel',e=>{e.preventDefault();$('surprise-ok').click();});
function returnScene(){state.sealed=true;scene('return','Boston','Back to the bus station','Your bus leaves at 20:00. You could return now, or take one last walk through the neighborhood before catching the T.','street',[
 option('Take the T back',2.4,()=>confirmReturn({cost:2.4,min:40,energy:-5,note:'Take the T back'})),
 option('Get a ride back',22,()=>confirmReturn({cost:22,min:30,energy:-2,note:'Get a ride back'})),
 option('One more walk, then take the T',2.4,()=>confirmReturn({cost:2.4,min:70,energy:-14,d:5,tag:'explore',note:'Explored one more street, then took the T back'}))]);}
function confirmReturn(action){returnAction=action;$('return-title').textContent='Head back to the bus station?';$('return-description').textContent='This will finish your day of exploring.';$('return-dialog').querySelector('p:nth-of-type(3)').textContent='Your final resources and result will be revealed on arrival.';$('cancel-return').textContent='Keep thinking';$('confirm-return').textContent='Head back';$('return-dialog').showModal();}
$('cancel-return').onclick=()=>{$('return-dialog').close();returnAction=null;returnScene();};
$('return-dialog').addEventListener('cancel',()=>{returnAction=null;returnScene();});
$('confirm-return').onclick=()=>{let a=returnAction;returnAction=null;$('return-dialog').close();if(!a)return;if(apply(a)){state.route.push('Bus station');collect('ticket');finish(state.discovery>=60,state.discovery>=60?'You caught your bus home and completed your day of exploring.':'You caught your bus, but did not reach the Discovery target.');}};
function finish(success,reason){
 clearInterval(interval);document.querySelectorAll('dialog[open]').forEach(x=>x.close());state.scene='recap';$('game').hidden=true;$('recap').hidden=false;
 $('result-badge').textContent=success?'✓ TRIP SUCCESSFUL':'× TRIP INCOMPLETE';$('result-badge').classList.toggle('failure',!success);$('recap-title').textContent=success?'Your day in Boston, collected.':'This is where the day ends.';$('recap-reason').textContent=reason;
 $('recap-stats').innerHTML=[['ENERGY',Math.max(0,state.energy)],['BUDGET',money(state.budget)],['TIME',clock(state.time)],['DISCOVERY',state.discovery+'%']].map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('');
 $('collection').innerHTML=state.items.map((key,i)=>`<div class="collect-pin" style="--tilt:${i%2?4:-5}deg;--delay:${i*.1}s">${sticker(key)}<span>${icons[key][0]}</span></div>`).join('');
 $('recap-route').textContent=state.route.join(' → ');$('recap-log').replaceChildren();state.log.forEach(x=>{let li=document.createElement('li');li.textContent=x;$('recap-log').append(li);});
 let tag=Object.keys(state.tags).sort((a,b)=>state.tags[b]-state.tags[a])[0];let types={explore:['The Curious Explorer','You made room for extra stops and discoveries beyond your original plan.'],collect:['The Souvenir Collector','Drinks, postcards, and little keepsakes became your own collection of Boston.'],careful:['The Thoughtful Planner','You watched your spending and saved your resources for the experiences you wanted.']};$('personality-title').textContent=types[tag][0];$('personality-text').textContent=types[tag][1];
}
document.querySelectorAll('[data-character]').forEach(b=>{b.onclick=()=>{chosen=b.dataset.character;document.querySelectorAll('[data-character]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');});$('start').textContent=chosen==='student'?'Start your day':'Continue with this traveler';};});
$('start').onclick=start;$('replay').onclick=()=>{$('recap').hidden=true;$('welcome').hidden=false;$('traveler-label').textContent='CHOOSE YOUR TRAVELER';};
$('pause-timer').onclick=()=>{paused=!paused;$('pause-timer').textContent=paused?'Resume':'Pause';};$('emergency').addEventListener('cancel',e=>e.preventDefault());
[['open-how-to','how-to-dialog'],['open-about','about-dialog'],['open-behind','behind-dialog']].forEach(([a,b])=>{$(a).onclick=()=>$(b).showModal();});
$('how-to-dialog').querySelector('ul').innerHTML='<li><strong>Choose your traveler.</strong> Each traveler has different resources, priorities, and a way to finish the day.</li><li><strong>Make your own itinerary.</strong> Choose where to go, what to eat, and how to get around. Prices are shown; time and energy change after each action.</li><li><strong>Explore and make it back.</strong> Reach 60% Discovery and your destination on time, with money and energy remaining.</li><li><strong>Expect surprises.</strong> Discoveries become keepsakes. Timed emergencies need a quick decision; you can pause the countdown.</li><li><strong>Trust your judgment.</strong> Budget and Discovery are hidden for the final decisions, then revealed in your Trip Recap.</li>';
$('start').textContent='Start your day';$('sealed-note').textContent='Budget and Discovery will be revealed on arrival.';
