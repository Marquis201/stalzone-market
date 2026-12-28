const vm = require('node:vm'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const root = fs.existsSync('ui') ? 'ui/' : 'STALZONE/Web/';
const ctx = { document: { getElementById: () => null }, window: {}, assert, fs, console, root };
const scripts = ['market', 'items', 'catalog', 'app', 'engine', 'gear', 'quotes', 'mobile'];
vm.runInNewContext(
  scripts.map((k) => fs.readFileSync(root + k + '.js', 'utf8')).join('\n') +
    `
assert.equal(market.length,2438);
assert.equal(byID.size,market.length);
assert.equal(Object.keys(groups).length,18);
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

assert.equal(qtyBag(),3);
assert.equal(calculateBuild().danger.length,0);
gear.level=15;assert(Math.abs(calculateBuild().s['Пулестойкость']-304.473)<0.001)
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
`,
  ctx,
);
