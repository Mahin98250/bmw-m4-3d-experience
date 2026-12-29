// Wrap the fascia and lamp lenses around the corners of the body.
const lamps = new T.MeshBasicMaterial({color:new T.Color(4.2,5,6),side:T.DoubleSide});
const tails = new T.MeshBasicMaterial({color:new T.Color(3.1,.013,.018),side:T.DoubleSide});
const glow = [];
function lampGlow(pos,width,height,color) {
  const light=new T.Sprite(new T.SpriteMaterial({
    map:halo,color,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false
  }));
  light.scale.set(width,height,1);
  light.position.copy(pos);
  car.add(light);
  glow.push(light);
}
const halo=texture(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'white');
  g.addColorStop(.19,'rgba(255,255,255,.46)');
  g.addColorStop(.55,'rgba(255,255,255,.10)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
});
function setLights(on) {
  lamps.color.setRGB(...(on?[4.2,5,6]:[.21,.25,.29]));
  tails.color.setRGB(...(on?[3.1,.013,.018]:[.32,.002,.001]));
  glow.forEach(sprite=>sprite.visible=on);
}
const meshMap=texture(128,112,ctx=>{
  ctx.fillStyle='#030408'; ctx.fillRect(0,0,128,112);
  ctx.strokeStyle='#32343a'; ctx.lineWidth=5;
  for (let i=-1;i<4;i++) for(let j=-1;j<4;j++) {
    ctx.beginPath();
    for(let k=0;k<6;k++) {
      const a=Math.PI*(k+.5)/3;
      ctx.lineTo(64*i+32*(j%2)+37*Math.cos(a),56*j+37*Math.sin(a));
    }
    ctx.closePath();ctx.stroke();
  }
});
meshMap.wrapS=meshMap.wrapT=T.RepeatWrapping;
const honeycomb=new T.MeshStandardMaterial({map:meshMap,side:T.DoubleSide,roughness:.65});
function face(end,z,y,offset=0) {
  const x=2.39*end;
  const fraction=Math.min(1,Math.abs(z)/flank(x,Math.min(y,shoulder(x)),1).z);
  const chin=end===1?.042:.065;
  const curve=chin*bell((y-.335)/.145)-.016*bell((y-.541)/.07);
  return V(sweep(x,fraction)+end*(offset+curve*(1-fraction**4)*(1-smooth(.55,.68,y))),y,z);
}
for(const end of sides) {
  panel(72,30,(u,v)=>{
    const x=end*2.39;
    const top=deck(x,u*2-1);
    const y=mix(.143,top.y,v);
    const z=(2*u-1)*flank(x,Math.min(y,shoulder(x)),1).z;
    return face(end,z,y);
  },paint);
}
// Triangulate in (z,y) space. Subdivide the outline so long edges follow the bumper.
function inlay(end,s,outline,material,offset,radius=0,border=trim) {
  const contour=[];
  for(let i=0;i<outline.length;i++) {
    const [z,y]=outline[i],[z2,y2]=outline[(i+1)%outline.length];
    const count=Math.ceil(Math.hypot(z-z2,y-y2)/.046);
    for(let j=0;j<count;j++) contour.push(new T.Vector2(mix(z,z2,j/count)*s,mix(y,y2,j/count)));
  }
  const mid=contour.reduce((p,v)=>p.add(v),new T.Vector2()).multiplyScalar(1/contour.length);
  const edge=contour.map(p=>face(end,p.x,p.y,offset));
  // A fan of short strips conforms better to the convex face than one flat extrusion.
  const obj=panel(edge.length,9,(u,v)=>{
    const p=mid.clone().lerp(contour[Math.round(u*edge.length)%edge.length],v);
    return face(end,p.x,p.y,offset);
  },material);
  const {position,uv}=obj.geometry.attributes;
  for(let i=0;i<position.count;i++) uv.setXY(i,position.getZ(i)*23,position.getY(i)*23);
  if(radius) line(edge,radius,border,car,true);
  return obj;
}
const nose=(z,y,d)=>face(1,z,y,d);
const grille=[[.026,.707],[.061,.731],[.312,.728],[.372,.691],[.382,.631],
  [.313,.222],[.263,.18],[.073,.177],[.029,.206],[.017,.511]];
for(const s of sides) {
  inlay(1,s,grille,honeycomb,.021,.022,black);
  line(grille.map(([z,y])=>nose(z*s,y,.041)),.0045,darkAlloy,car,true);
  for(let i=0;i<9;i++) {
    const y=.234+.052*i;
    const outer=.286+.064*i/8;
    const p=(t,h,d)=>nose(s*mix(.045,outer,t),y+h+.008*t,d);
    panel(10,2,(u,v)=>p(u,.019*v,.044-.01*v),trim);
    line(sample(6,u=>p(u,.019,.034)),.0027,darkAlloy);
  }
  // Deep outer scoops, diagonal braces and the corner curtains.
  inlay(1,s,[[.36,.186],[.393,.345],[.462,.439],[.756,.499],[.784,.397],
    [.789,.23],[.738,.186]],honeycomb,.012,.012,trim);
  inlay(1,s,[[.81,.283],[.808,.527],[.833,.558],[.852,.337],[.838,.243]],black,.014,.005);
  for(let i=0;i<2;i++) {
    line([[.392,.223],[.49,.253],[.705,.266],[.776,.31]].map(([z,y])=>
      nose(s*z,y+i*.074,.039)),.014,trim);
  }
  line([[.458,.194],[.532,.239],[.703,.456],[.761,.49]].map(([z,y])=>nose(s*z,y,.047)),.018,black);
  // Swept headlamp housings, two light guides and a dark upper eyebrow.
  const lens=[[.382,.655],[.45,.689],[.68,.692],[.881,.681],[.881,.594],
    [.739,.566],[.525,.552],[.432,.578]];
  inlay(1,s,lens,glass,.015,.006,black);
  const eye=(z,y,d=.033)=>nose(s*z,y,d);
  for(const z of [.513,.67]) {
    const bulb=eye(z,.631,.027);
    oval(bulb.x,bulb.y,bulb.z,.014,.026,.034,darkAlloy);
    oval(bulb.x+.01,bulb.y,bulb.z,.011,.021,.026,glass);
    const shift=z>.6?.009:0;
    line([eye(z-.073,.638+shift),eye(z-.035,.585+shift),
      eye(z+.019,.585+shift),eye(z+.064,.628+shift)],.009,lamps);
    line([eye(z-.028,.632+shift,.049),eye(z+.018,.632+shift,.049)],.005,lamps);
    lampGlow(eye(z,.612,.069),.5,.21,0xb6dcff);
  }
  line([eye(.407,.66),eye(.534,.672),eye(.684,.674),eye(.808,.673)],.005,alloy);
  // Give the corner a continuous side return.
  panel(20,5,(u,v)=>{
    const p=flank(mix(2.39,1.9,u),.674+.094*u-(1-u)*v*.075,s,.003);
    return p;
  },glass);
}
const emblem=mesh(new T.PlaneGeometry(.115,.038),mBadge,car,nose(.207,.601,.054));
emblem.rotation.y=Math.PI/2;
panel(60,4,(u,v)=>V(2.455-.25*Math.abs(2*u-1)**3-.21*v,.112+.014*v,.877*(2*u-1)),trim);
line(sample(40,u=>V(2.455-.25*Math.abs(2*u-1)**3,.116,.877*(2*u-1))),.017,black);
