// Tail lamps, boot lip, rear valance and two pairs of exhaust outlets.
const back=(z,y,d)=>face(-1,z,y,d);
const redLens=metal(0x60030c,.42,.22);
const lip=t=>V(-2.398+.138*t*t,.991+.008*t*t,.826*t);
panel(48,6,(u,v)=>{
  const t=u*2-1;
  const p=deck(-2.31,t*.91);
  return p.lerp(lip(t),v);
},trim);
line(sample(36,t=>lip(2*t-1)),.012,trim);
line(sample(36,t=>back(mix(-.66,.66,t),.559+.063*(2*t-1)**6,.003)),.004,black);
badge(-2.395,.813,0,.047,V(-1,0,0));
mesh(new T.PlaneGeometry(.122,.044),mBadge,car,back(.463,.705,.020)).rotation.y=-Math.PI/2;

inlay(-1,1,[[-.776,.167],[-.721,.365],[-.465,.345],[-.381,.39],[.381,.39],
  [.465,.345],[.721,.365],[.776,.167],[.621,.126],[-.621,.126]],black,.016,.014,trim);
const plate=texture(512,120,ctx=>{
  ctx.fillStyle='#14171c';ctx.fillRect(0,0,512,120);
  ctx.fillStyle='#eee';ctx.textAlign='center';ctx.font='bold italic 57px Arial';
  ctx.fillText('M4 Competition',256,81);
});
mesh(new T.PlaneGeometry(.51,.12),new T.MeshBasicMaterial({map:plate}),car,back(0,.661,.012)).rotation.y=-Math.PI/2;
for (const s of sides) {
  inlay(-1,s,[[.305,.825],[.903,.853],[.919,.81],[.915,.726],
    [.54,.744],[.388,.773]],redLens,.012,.007,black);
  const guide=[[.339,.809],[.532,.819],[.799,.836],[.806,.793],[.736,.766],[.563,.768]];
  line(guide.map(([z,y])=>back(s*z,y,.031)),.012,tails);
  line([[.444,.788],[.528,.792],[.711,.8]].map(([z,y])=>back(z*s,y,.035)),.005,tails);
  lampGlow(back(.703*s,.798,.033),.58,.195,0xff2015);
  panel(18,6,(u,v)=>flank(mix(-2.39,-1.841,u),.84+.027*u-(.11-.101*u)*v,s,.006),redLens);
  line(sample(16,u=>flank(mix(-2.39,-1.856,u),.824+.037*u,s,.013)),.008,tails);
  inlay(-1,s,[[.724,.68],[.827,.681],[.831,.373],[.796,.38]],trim,.013);
  line([back(.81*s,.44,.033),back(.802*s,.596,.031)],.009,redLens);
  for (const z of [.405,.558]) {
    const pos=V(-2.42,.218,z*s);
    const pipe=new T.CylinderGeometry(.065,.068,.123,38,1,true).rotateZ(Math.PI/2);
    mesh(pipe,darkAlloy,car,pos);
    mesh(new T.TorusGeometry(.064,.007,8,36).rotateY(Math.PI/2),alloy,car,V(-2.482,.218,s*z));
    mesh(new T.CircleGeometry(.064,38).rotateY(-Math.PI/2),voidMat,car,V(-2.477,.218,s*z));
  }
}
for(let i=-2;i<=2;++i) block(.301,.112,.015,trim,-2.335,.147,i*.139).rotation.z=.14;
