// Longitudinal roof profile: x, crown height and the half width at the cant rail.
const roof=[
  [-2.00,.982,.743],[-1.74,1.095,.705],[-1.16,1.327,.628],
  [-.87,1.391,.613],[-.37,1.414,.608],[.027,1.389,.616],
  [.274,1.323,.641],[.74,1.073,.723],[1.022,.917,.79]
];
function crown(x,s) {
  const end=Math.max(smooth(-1.68,-2,x),smooth(.724,1.022,x));
  return V(x-.055*s*s*smooth(.18,1,x),profile(roof,x,1)-(.052+.028*end)*s*s,
    s*profile(roof,x,2));
}
function sill(x,s) {
  const base=deck(x,s*(.907-.04*bell((x+1.74)/.29)));
  base.y-=.006;
  return base;
}
function windowPoint(x,t,s) {
  const p=sill(x,s).lerp(crown(x,s),t);
  p.z+=s*.012*Math.sin(t*Math.PI);
  return p;
}
// Curved glass with a continuous carbon roof and two rain channels.
const canopySections=[[-2,-1.11,glass],[-1.11,.236,trim],[.236,1.022,glass]];
for (const [a,b,material] of canopySections) {
  panel(24,28,(u,v)=>crown(mix(a,b,u),2*v-1),material);
  if(material===glass) {
    for(const x of [a,b]) line(sample(35,u=>crown(x,2*u-1)),.009,black);
  }
}
for(const s of sides) {
  // Leave a body-coloured C-pillar between the quarter light and the rear glass.
  const rearEdge=t=>-1.565+.624*t+.087*bell((t-.12)/.12);
  const frontEdge=t=>.902-.691*t-.01*Math.sin(t*Math.PI);
  const point=(u,v)=>windowPoint(mix(rearEdge(v),frontEdge(v),u),.047+.904*v,s);
  panel(42,16,(u,v)=>point(u,v),glass);
  panel(18,20,(u,v)=>windowPoint(mix(-2,rearEdge(v),u),v,s),paint);
  panel(16,20,(u,v)=>windowPoint(mix(frontEdge(v),1.022,u),v,s),paint);
  panel(42,4,(u,v)=>windowPoint(mix(-1.57,.946,u),v*.057,s),black);
  panel(44,6,(u,v)=>windowPoint(mix(-1.024,.262,u),.942+.058*v,s),paint);
  // Pillars sit directly on the glass instead of floating ahead of it.
  panel(3,16,(u,v)=>{
    const p=windowPoint(-.694-.081*v+.092*u,v,s);
    p.z+=.006*s;
    return p;
  },black);
  const mid=sample(20,t=>windowPoint(-.693-.081*t,t,s));
  line(mid,.006,trim);
  const surround=[...sample(28,t=>point(t,0)),...sample(12,t=>point(1,t)).slice(1),
    ...sample(28,t=>point(1-t,1)).slice(1),...sample(12,t=>point(0,1-t)).slice(1,-1)];
  line(surround,.012,black,car,true);
  line(sample(34,t=>crown(mix(-1.81,.977,t),s)),.022,paint);
  line(sample(30,t=>crown(mix(-1.1,.23,t),.937*s)),.007,black);
  // M-style mirror with split arm, painted cap and repeater strip.
  line([V(.696,.922,.818*s),V(.656,.958,.957*s),V(.678,.996,1.007*s)],.034,trim);
  line([V(.657,1.033,.859*s),V(.667,1.04,.933*s),V(.675,1.02,1.04*s)],.016,trim);
  const mirror=oval(.65,1.012,1.035*s,.103,.061,.157,trim);
  mirror.rotation.y=.29*s;
  oval(.595,1.014,1.053*s,.049,.046,.117,darkAlloy).rotation.y=.29*s;
  line([V(.725,1.004,1.034*s),V(.71,1.002,1.12*s),V(.651,1,1.177*s)],.006,alloy);
}
// Fin aerial.
panel(16,12,(u,v)=>{
  const r=.036*Math.sin(Math.PI*u);
  return V(-1.04+u*.247,1.365+.105*Math.sin(Math.PI*u)*(1-u)*Math.sin(Math.PI*v),r*(v*2-1));
},trim);
