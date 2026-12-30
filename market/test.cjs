const vm = require('node:vm'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const root = fs.existsSync('ui') ? 'ui/' : 'STALZONE/Web/';
const ctx = { localStorage:{getItem:()=>null,setItem:()=>{}}, document: { getElementById: () => null }, window: {}, assert, fs, console, root };
const scripts = ['market', 'items', 'catalog', 'app', 'engine', 'properties','buffs','gear', 'quotes', 'mobile','events','forecast','analysis','donate'];
vm.runInNewContext(
  scripts.map((k) => fs.readFileSync(root + k + '.js', 'utf8')).join('\n') +
    `
assert.equal(market.length,2455);
assert.equal(byID.size,market.length);
assert.equal(Object.keys(groups).length,19);
assert.equal(seed.at(-1).rows.length,1081);
assert.equal(market.filter(i=>i.img).length,2432);
for(let i of market){
 assert(groups[i.group]);assert(i.name);assert(/^[a-z0-9]+$/.test(i.id));
 if(i.img)assert(fs.existsSync(root+i.id+'.webp'));
 if(!i.q)assert(!analyze(i).ok)
}
assert(get('7l127').keys.includes(fold('Аномальная пыль')));
assert(get('kqgy').keys.includes('браслет'));
assert.equal(net(950000)-800000,102500);
assert.equal(net(lossPrice(950000))-800000,57375);
assert.equal(net(100000)-90000,5000);
assert.equal(net(95000)-90000,250);
assert.equal(net(100)-95,0);
assert.equal(net(99)-95,-1);
let runs=0;
for(const f of [0,5,7.23,9.99,99]){
 cfg.fee=f;
 for(const roi of [0,8,12.25,1000]){
  cfg.roi=roi;
  for(const drop of [0,5,33.33,99]){
   cfg.stress=drop;
   for(const sum of [1,50,79,100,3000,224598,950000,950001,999999999,999999999999,1000000000000]){
    const cap=limit(sum),allowed=b=>net(lossPrice(sum))>b&&BigInt(net(sum))*10000n>=BigInt(b)*BigInt(10000+Math.round(roi*100));
    assert(!cap||allowed(cap));assert(!allowed(cap+1));
    const be=breakEven(sum);assert(net(be)>=sum);assert(net(be-1)<sum);
    runs++;
   }
  }
 }
}
cfg={...defaults};
const now=Date.parse('2026-12-28T15:00:00Z'),end=now+hour;
const iso=t=>new Date(t).toISOString();
let series=Array.from({length:7},(_,j)=>[iso(midnight(now)-(7-j)*dayMs),300,100]);
series.push([iso(midnight(now)),1,1]);
let q={loaded:now,scan:iso(now),kind:'general',median:300,weekPrice:300,sales:100,day:{series:[]},week:{series},month:{series},recent:[[50,15000],[100,30000],[100,30000]],offers:[[20000,100,end,1,null,0],[30000,100,end,1,null,0]]};
let run=(over={},max=300000)=>analyze({id:'fixture',group:'resources',q:{...q,...over}},now,max);
assert.equal(run().ok,true);
assert.equal(run().sum,29999);
assert.equal(run().profit,8499);
assert.equal(run().trend,0);assert.equal(run().series.length,7);
assert.equal(run({offers:[[20000,100,end,2,null,0]]}).ok,false);
assert.equal(run({offers:[[20000,100,end,1,null,0]]}).ok,false);
assert.equal(run({offers:[[20000,100,now-1,1,null,0],q.offers[1]]}).ok,false);
assert.equal(run({offers:[[20000,100,now+30000,1,null,0],q.offers[1]]}).ok,false);
assert.equal(run({offers:[[350000,3000,end,1,null,0],...q.offers]}).buy,20000);
assert.equal(run({offers:[[350000,3000,end,1,null,0],...q.offers]}).ok,false);
assert(!run({sales:30}).ok);assert(!run({scan:'bad'}).ok);
assert(!run({loaded:now-1800001}).ok);assert(!run({scan:iso(now-7200001)}).ok);
assert(!run({offers:[]}).ok);assert(!run({recent:[[1,300]]}).ok);
assert(!run({recent:[[100,10000],[100,15000],[100,35000]]}).ok);
assert(!run({median:230}).ok);assert(!run({week:{series:series.slice(-3)}}).ok);
assert(!run({kind:'artefact'}).ok);assert(!run({offers:[[20000,100,end,1,1,4],q.offers[1]]}).ok);
assert(!run({month:{series:series.map((p,j)=>j<3?[p[0],120,p[2]]:p)}}).ok);
assert.equal(run({},19999).ok,false);
assert.throws(()=>normalizeQuote('a',{initialItem:{id:'b'}}));
assert(normalizeQuote('a',{initialItem:{id:'a',on_auction:false}}).absent);
const src=seed.find(i=>i.id==='kqgy');let art=analyze({...get('kqgy'),q:src},src.loaded);
assert(art.restricted);assert(art.variants.length>1);assert(art.active.every(o=>variant(o)===variant(art.selected)));
assert.equal(rarityName(0),'Обычный');
assert.equal(rarityName(2),'Особый');
assert.equal(rarityName(4),'Исключительный');
assert.equal(rarityName(99),'Редкость неизвестна');
assert.equal(variantTitle([0,0,0,1,3,15]),'Редкий · +15');
assert.equal(get('kqgy').rank,undefined);
assert(get('7l127').rank);
const oldSales=run({scan:iso(now-4*hour)});
assert(oldSales.stale&&!oldSales.offersStale&&oldSales.buy>0&&oldSales.profit===null);
assert(run({loaded:now-2*hour}).offersStale);
const offers=[[5,1,end,1,0,0],[15,1,end,1,3,15],[20,1,end,1,3,15]];
variants.set('fixture','3/15');
const rare=run({kind:'artefact',offers});
assert.equal(rare.buy,15);
assert.equal(rare.selected[0],15);
assert.equal(rare.active.length,2);
assert.equal(rare.profit,null);
assert.equal(run({kind:'artefact',offers:offers.slice(0,1)}).buy,0);
variants.clear();
for(const x of seed.slice(0,-1)){let a=analyze({...get(x.id),q:x},x.loaded);assert(!a.ok||a.buy<=a.cap&&a.stress>0&&a.profit>0&&a.similar>0);assert(!analyze({...get(x.id),q:x},x.loaded+31*60000).ok)}
let t={n:31,buy:5000,extra:0,sales:[{n:12,sum:3000,rate:5}]};journal=[t];
assert.equal(account().free,1497850);assert.equal(ledger(t).remaining,19);assert.equal(ledger(t).gain,915);assert.equal(ledger(t).held,3065);
t.sales.push({n:19,sum:4499,rate:5});
assert.equal(account().held,0);assert.equal(account().gain,2124);assert.equal(account().cost,5000);
assert.equal(ledger({n:1,buy:5000,extra:150,rate:5,actual:6000}).gain,550);
assert.equal(ledger({n:2,buy:100,extra:0,sales:[{n:1,sum:51,rate:5},{n:1,sum:49,rate:5}]}).gain,-6);
journal=[];console.log('PASS',runs,'combinations of fee, ROI, stress and amounts, expiry, partial sales, budget, volume and variants');

{
 const id='kqgy', item=get(id), original=item.q;
 const slot={id,q:130,l:10,price:0,manual:{}};
 const sale=(price,qlt=2,ptn=10,t=now)=>({amount:1,price,qlt,ptn,t:iso(t)});
 const lot=(buyout_price,qlt=2,lvl=10,copies=1,end_time=iso(end))=>({amount:1,buyout_price,additional:{qlt},lvl,copies,end_time});
 const stats={kind:'artefact',item_id:id,last_scan_at:iso(now),
   recent_lots:[sale(140),sale(120),sale(99999),sale(1,1),sale(1,2,11),sale(2,2,10,now-dayMs)],
   averages:{2:{'10-14':{avg_price:178.5,lots_used:12},15:{avg_price:500,lots_used:2}},3:{'10-14':{avg_price:700,lots_used:8}}}};
 const data=normalizeQuote(id,{initialItem:{id},initialAuction:{stats,loadedAt:now,
   lots:[lot(180),lot(160,2,10,2),lot(1,1),lot(2,2,11),lot(3,2,10,1,iso(now-1000)),lot(4,null),{...lot(10),amount:2}]}});
 item.q=data;
 assert.deepEqual([85,100,101,115,116,130,131,145,146,160,161,175,176].map(artGrade),[0,0,1,1,2,2,3,3,4,4,5,5,null]);
 const calc=(extra={},time=now)=>artPricing([{...slot,...extra}],time);
 assert.equal(calc().price,140);
 assert.equal(calc().buy,160);
 assert.equal(calc({q:131}).price,700);
 assert.equal(calc({q:131}).buy,0);
 assert.equal(calc({l:14}).price,179);
 assert.equal(calc({l:15}).missing,1);
 assert.equal(calc({price:177}).price,177);
 const multi=artPricing([slot,slot,emptySlot(),slot,slot],now);
 assert.deepEqual(multi.rows.map(r=>r.buy),[160,160,180,null]);
 assert.equal(multi.unavailable,1);
 assert.equal(multi.buy,500);
 assert.equal(calc({},now+31*60000).missing,1);
 assert.equal(calc({},now+31*60000).buy,0);
 failed.add(id);
 assert.equal(calc().price,0);
 assert.equal(calc({price:200}).price,200);
 failed.delete(id);
 item.q={...data,scan:iso(now-3*hour)};
 assert.equal(calc().price,0);
 assert.equal(calc().buy,160);
 item.q=original;
 console.log('PASS artifact price estimates, exact levels, grade boundaries, grouped history, manual overrides, copies and expiry');
}
{
 const node={isConnected:true,textContent:'120',dataset:{count:'cost',amount:'120',digits:'0'}};
 const group={isConnected:true,querySelectorAll:()=>[node]};
 let time=0,next;
 globalThis.performance={now:()=>time};
 globalThis.matchMedia=()=>({matches:false});
 globalThis.requestAnimationFrame=fn=>{next=fn};
 const old=gearAnimation.read(group);
 node.dataset.amount=240;
 gearAnimation.count(group,old);
 assert.equal(node.textContent,'120');
 time=100;
 next();
 assert(+node.textContent>120&&+node.textContent<240);
 const midway=gearAnimation.read(group);
 node.dataset.amount=50;
 gearAnimation.count(group,midway);
 time=450;
 next();
 assert.equal(node.textContent,'50');
 globalThis.matchMedia=()=>({matches:true});
 assert.equal(gearAnimation.read(group).size,0);
 assert.match(gearAnimation.number('speed',12.5),/>12,50</);
 console.log('PASS animated values, interrupted updates and reduced motion');
}
assert.equal(qtyBag(),3);
assert.equal(calculateBuild().danger.length,0);
gear.level=15;assert(Math.abs(calculateBuild().s['Пулестойкость']-304.473)<0.001)
{
 gear.slots=[{...emptySlot(),id:'kqgy',q:130,l:10,extra:{'Скорость передвижения':0.624}}];
 const result=()=>derivedGear(calculateBuild());
 assert.equal(fmtG('',result()['Приведённое здоровье']),'408,50');
 assert.equal(fmtG('Скорость передвижения',result()['Скорость передвижения']),'103,18%');
 assert(Math.abs(result()['Пси-излучение']-5.25)<1e-6);
 assert.equal(result()['Холод'],20);
 gear.slots[0].disabled=true;
 assert.equal(result()['Скорость передвижения'],100);
 assert.equal(calculateBuild().rows.length,1);
 gear.buffs=['964ow'];
 assert.equal(result()['Скорость передвижения'],100.85);
 gear.buffs=[];
 assert(Object.keys(boosts).every(id=>fs.existsSync(root+id+'.webp')));
 console.log('PASS bonus, effects, protection and disabled slots');
}
gear.slots=Array.from({length:7},()=>({...emptySlot(),id:'kqgy'}))
assert(calculateBuild().danger.includes('Пси-излучение'))
for(let i of equipment){
 assert(fs.existsSync(root+i.id+'.webp'))
 if(i.t==='armor')gear.armor=i.id;
 else if(i.t==='artefact')gear.slots[0].id=i.id;
 else gear.bag=i.id;
 assert(Object.values(calculateBuild().s).every(Number.isFinite),i.id)
}
console.log('PASS',market.length,'market items,',equipment.length,'equipment items, commission, lot pricing, stale data, armor, contamination')
` + fs.readFileSync("test-radar.cjs","utf8") + "\n" + fs.readFileSync("test-season.cjs","utf8") + "\n" + fs.readFileSync("test-donate.cjs","utf8"),
  ctx,
);
