// The bonnet and rear deck share their outer edge with the shoulder of the wings.
function deck(x,v) {
  const a=Math.abs(v);
  const hood=smooth(.72,1.2,x)*(1-smooth(2.18,2.39,x));
  const rib=.028*bell((a-.365-.065*(x-1))/.092)-.009*bell((a-.61)/.12);
  const fender=.043*bell((a-.868)/.102)*bell((x-1.61)/.81);
  const y=mix(profile(stations,x,1),shoulder(x),a**4.5)
    +(hood*rib+fender)*(1-smooth(.915,1,a));
  return V(sweep(x,v),y,v*flank(x,shoulder(x),1).z);
}
panel(140,64,(u,v)=>deck(mix(-2.39,2.39,u),2*v-1),paint);
for(const s of sides) {
  const contour=sample(46,t=>{
    const x=mix(.91,2.39,t),p=deck(x,s*(.838-.179*t-.194*t**5));
    p.y+=.001;
    return p;
  });
  line(contour,.0036,black);
  line(sample(14,t=>deck(mix(-2.39,-1.82,t),s*(.662+.073*t))),.003,black);
}
line(sample(40,t=>deck(2.374,.937*t-.4685)),.003,black);
const crest=deck(2.249,0);
badge(crest.x,crest.y+.005,0,.054,V(.251,1,0));
