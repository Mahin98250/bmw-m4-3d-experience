// The split spokes and rotor rotate as a unit. The caliper is fixed to the upright.
const rotor=texture(384,384,ctx=>{
  ctx.translate(192,192);
  ctx.fillStyle='#757575';ctx.fillRect(-192,-192,384,384);
  for (let i=81;i<192;i++) {
    ctx.strokeStyle='rgba(240,240,240,'+(.052+.052*Math.sin(i*67))+')';
    ctx.beginPath();ctx.arc(0,0,i,0,Math.PI*2);ctx.stroke();
  }
  ctx.fillStyle='#111';
  for(let i=0;i<28;i++) {
    for(let j=0;j<3;j++) {
      ctx.beginPath();ctx.arc(121+25*j,9*j,3.8,0,Math.PI*2);ctx.fill();
    }
    ctx.rotate(Math.PI/14);
  }
});
const brake=new T.MeshStandardMaterial({map:rotor,roughness:.55,metalness:.73,color:srgb(0x91959c)});
const red=metal(0xde1015,.18,.34);
function wheel(axle,side) {
  const upright=new T.Group(),spin=new T.Group();
  // Local +Z points out at either side of the car.
  upright.rotation.y=side<0?Math.PI:0;
  const scale=axle<0?.861:.842;
  upright.scale.setScalar(scale);
  upright.position.set(1.437*axle,.42*scale,.814*side);
  car.add(upright);
  upright.add(spin);
  spin.userData.side=side;
  wheels.push(spin);
  const disc=(r,z,mat)=>mesh(new T.CircleGeometry(r,64),mat,spin,V(0,0,z));
  const ring=(r,width,z,mat)=>mesh(new T.TorusGeometry(r,width,8,64),mat,spin,V(0,0,z));
  disc(.309,-.022,voidMat);
  disc(.251,.049,brake);
  disc(.12,.054,trim);
  disc(.076,.137,darkAlloy);
  mesh(new T.CylinderGeometry(.303,.303,.24,64,1,true).rotateX(Math.PI/2),trim,spin,V(0,0,.048));
  ring(.3,.014,.163,trim);
  ring(.309,.004,.174,alloy);
  ring(.29,.004,.168,darkAlloy);

  // Five pairs of forked, concave spokes with a machined leading edge.
  for (let i=0;i<5;i++) {
    const a=i*2*Math.PI/5;
    const radial=(r,t,d)=>V(r*Math.cos(a)-t*Math.sin(a),r*Math.sin(a)+t*Math.cos(a),d);
    for(const s of sides) {
      function spoke(u,v,depth) {
        const r=mix(.047,.296,u);
        const t=s*(.017+.108*u-.018*Math.sin(u*Math.PI)+(v-.5)*(.035-.018*u));
        return radial(r,t,.135+.042*Math.sin(u*2.27)+depth);
      }
      panel(9,3,(u,v)=>spoke(u,v,-.009*v),darkAlloy,spin);
      panel(9,2,(u,v)=>spoke(u,0,-.029*v),trim,spin);
      panel(9,2,(u,v)=>spoke(u,1,-.009-.023*v),trim,spin);
      panel(9,2,(u,v)=>spoke(u,v*.218,.002),alloy,spin);
      panel(6,2,(u,v)=>radial(.17+.128*u,s*(.055-.024*u+.016*v),.177-.013*u),trim,spin);
    }
    mesh(new T.CircleGeometry(.009,10),black,spin,radial(.057,0,.155));
  }
  ring(.043,.006,.147,black);
  disc(.039,.154,roundel);
  const caliper=block(.082,.192,.048,red,-.202*side,.012,.088,upright);
  caliper.rotation.z=-side*.098;
  oval(-.197*side,.013,.088,.05,.126,.022,red,upright);
}
for(const axle of sides) for(const s of sides) wheel(axle,s);
