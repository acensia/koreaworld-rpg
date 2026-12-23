// Taejo-ro east end, Jeonju Hanok Village: the stored carriageway follows
// OpenStreetMap way 28603023 and stays clear of the stored footprints.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {readPacks} from '../scripts/lib/regional-packs.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {decodeCrossingSlot} from '../scripts/lib/korea-crossings.mjs';
import {fitTaejoro,TAEJO_LINE,TAEJO_WIDTH,TAEJO_SIDE_END} from '../scripts/lib/taejo-roads.mjs';

const same=(p,q)=>p.length===q.length&&q.every((x,i)=>p[i]===x);
const toLine=(x,z,p)=>{
  let best=Infinity;
  for(let i=0;i+3<p.length;i+=2){
    const u=p[i+2]-p[i],v=p[i+3]-p[i+1],t=Math.max(0,Math.min(1,((x-p[i])*u+(z-p[i+1])*v)/(u*u+v*v)));
    best=Math.min(best,Math.hypot(x-p[i]-t*u,z-p[i+1]-t*v));
  }
  return best;
};

// The fit replaces exactly the address chord and trims the side street. A second run is a no-op.
const chord={c:3,fl:0,w10:108,pts:[15599.2,194301.8,15484.7,194335.7]};
const side={c:3,fl:0,w10:58,pts:[15495.3,194046.3,15516.1,194163.7,15536.2,194320.5]};
const other={c:3,fl:0,w10:86,pts:[15599.2,194301.8,15632.2,194288.7]};
const sample=new Map([['31,388',{tx:31,tz:388,roads:[other,chord,side]}]]);
assert.equal(fitTaejoro(sample),true);
assert.ok(same(chord.pts,TAEJO_LINE)&&chord.w10===TAEJO_WIDTH&&chord.c===3);
assert.ok(same(side.pts,[15495.3,194046.3,15516.1,194163.7,...TAEJO_SIDE_END]));
assert.ok(same(other.pts,[15599.2,194301.8,15632.2,194288.7]));
assert.equal(fitTaejoro(sample),false);
assert.equal(fitTaejoro(new Map()),false);

// The stored pack already holds the fitted line.
const slots=readPacks('public/korea',[0,12]);
assert.equal(fitTaejoro(slots),false);
const east=slots.get('31,388').roads,west=slots.get('30,388').roads;
const road=east.find(r=>same(r.pts,TAEJO_LINE));
assert.ok(road&&road.c===3&&road.w10===TAEJO_WIDTH&&!road.fl);
assert.ok(!east.some(r=>same(r.pts,[15599.2,194301.8,15484.7,194335.7])));
assert.ok(east.some(r=>same(r.pts.slice(-2),TAEJO_SIDE_END)));
assert.ok(toLine(...TAEJO_SIDE_END,TAEJO_LINE)<.1);

// Both ends rest on the centreline of the street they meet.
const girin=east.find(r=>r.c===1&&toLine(TAEJO_LINE[0],TAEJO_LINE[1],r.pts)<.1);
const alley=west.find(r=>toLine(...TAEJO_LINE.slice(-2),r.pts)<.1);
assert.ok(girin&&alley);

// OpenStreetMap way 28603023 (ODbL), nodes 891514016, 394747258, 14351685195 and 4245918688 as lon, lat.
// The line keeps within 2.5 m of it. Only the estimated last stretch onto Girin-daero leaves it.
const tiles=createKoreaTiles(process.cwd());
const osm=[[127.153462,35.8149804],[127.1540403,35.8151237],[127.1545688,35.8152626],[127.1546888,35.8153003]]
  .flatMap(([lon,lat])=>tiles.xz(lon,lat));
for(let i=2;i<TAEJO_LINE.length;i+=2)assert.ok(toLine(TAEJO_LINE[i],TAEJO_LINE[i+1],osm)<2.5,String(i));
assert.ok(toLine(TAEJO_LINE[0],TAEJO_LINE[1],osm)<7);

// No stored footprint within the carriageway plus a 0.3 m kerb margin.
tiles.around(15540,194315);
tiles.around(15480,194315);
let checked=0;
for(const {P} of tiles.bldsNear(15540,194315,90)){
  for(let i=0;i<P.length;i+=2){
    const a=P[i],b=P[i+1],c=P[(i+2)%P.length],d=P[(i+3)%P.length],n=Math.ceil(Math.hypot(c-a,d-b)*4);
    for(let j=0;j<=n;j++){
      assert.ok(toLine(a+(c-a)*j/n,b+(d-b)*j/n,TAEJO_LINE)>TAEJO_WIDTH/20+.3,[a,b,c,d].join());
      checked++;
    }
  }
}
assert.ok(checked>2000);

// The marked crossing at OSM node 14351685195 sits on the new line with its width.
const marks=decodeCrossingSlot(inflateRawSync(readFileSync('public/korea/xw_0_12.bin')),31,388);
let found=0;
for(let i=0;i<marks.length;i+=6){
  const [x,z,ux,uz,half,c]=marks.slice(i,i+6);
  if(Math.hypot(x+ux*1.8-osm[4],z+uz*1.8-osm[5])>1)continue;
  assert.ok(toLine(x+ux*1.8,z+uz*1.8,TAEJO_LINE)<.1&&Math.abs(half-TAEJO_WIDTH/20)<.06&&c===3);
  found++;
}
assert.equal(found,1);
console.log('PASS Taejo-ro east end follows the mapped carriageway, joins both ends and clears '+checked+' footprint samples');
