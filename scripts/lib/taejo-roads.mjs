// Juso TL_SPRD_MANAGE draws the east end of Taejo-ro in Jeonju Hanok
// Village as one 119 m chord. Against the stored footprints it lies 5 to
// 7 m south of the carriageway and its 10.8 m band cuts three hanok.
// Follow OpenStreetMap way 28603023 (ODbL) from the alley junction to
// Girin-daero instead. Estimates: the 6.5 m width (two tagged lanes of
// 3.25 m, no width tag), the last 7 m onto the Girin-daero centreline and
// a bulge of about 2 m south around one stored footprint that OSM does
// not have. The side street from the north now ends on the new line.
const CHORD=[15599.2,194301.8,15484.7,194335.7];
const SIDE=[15516.1,194163.7,15536.2,194320.5];
export const TAEJO_WIDTH=65;
export const TAEJO_LINE=[15596.7,194293.2,15590.6,194295.6,15580,194299.8,15545,194311.3,
  15527,194319.5,15517.5,194322.3,15500,194325.6,15485,194330.3];
export const TAEJO_SIDE_END=[15535.6,194315.6];
export function fitTaejoro(slots){
  const roads=slots.get('31,388')?.roads;
  if(!roads)return false;
  const matches=(p,q)=>p.length===q.length&&q.every((x,i)=>p[i]===x);
  const chord=roads.find(r=>r.c===3&&r.w10===108&&matches(r.pts,CHORD));
  const side=roads.find(r=>r.c===3&&r.w10===58&&matches(r.pts.slice(-4),SIDE));
  if(!chord||!side||chord.fl||side.fl)return false;
  chord.w10=TAEJO_WIDTH;
  chord.pts=[...TAEJO_LINE];
  side.pts.splice(-2,2,...TAEJO_SIDE_END);
  return true;
}
