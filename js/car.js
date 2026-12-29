// Shared model primitives. +X points towards the grille, Y is up.
const V = (x,y,z)=>new T.Vector3(x,y,z);
const mix = T.MathUtils.lerp;
const smooth = (a,b,x)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1);
const bell = x=>Math.exp(-x*x);
const srgb = hex=>new T.Color(hex).convertSRGBToLinear();
const metal = (color,m=.55,r=.3)=>new T.MeshStandardMaterial({
  color:srgb(color),metalness:m,roughness:r,side:T.DoubleSide
});
const paint = new T.MeshPhysicalMaterial({
  color:srgb(0xdef226),metalness:.62,roughness:.21,clearcoat:1,clearcoatRoughness:.115,
  side:T.DoubleSide
});
// The light reaching the sills falls off close to the floor.
paint.onBeforeCompile=shader=>{
  shader.vertexShader='varying float height;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nheight = position.y;');
  shader.fragmentShader='varying float height;\n'+shader.fragmentShader.replace(
    '#include <tonemapping_fragment>', [
      'gl_FragColor.rgb -= .97*reflectedLight.directSpecular;',
      'gl_FragColor.rgb *= .23 + .97 * smoothstep(.13, .83, height);',
      '#include <tonemapping_fragment>',
      'vec3 c = gl_FragColor.rgb;',
      'gl_FragColor.rgb = min(c,vec3(.66)) + .34*(1. - exp(-max(c-vec3(.66), vec3(0.))*2.94));'
    ].join('\n'));
};
const glass = new T.MeshPhysicalMaterial({
  color:srgb(0x0a141c),metalness:.46,roughness:.12,clearcoat:.41,
  clearcoatRoughness:.14,side:T.DoubleSide,envMapIntensity:.34
});
glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace(
    '#include <tonemapping_fragment>', [
      'gl_FragColor.rgb -= .982 * reflectedLight.directSpecular;',
      'gl_FragColor.rgb = .165 * (1. - exp(-gl_FragColor.rgb * vec3(4.7,5.3,6.3)));'
    ].join('\n'));
};
const black = metal(0x0a0c0f,.32,.53);
const trim = metal(0x15191f,.62,.23);
const rubber = metal(0x131519,0,.85);
const alloy = metal(0xadb1b9,.93,.22);
const darkAlloy = metal(0x424750,.88,.29);
const voidMat = new T.MeshBasicMaterial({color:0x020205,side:T.DoubleSide});
const wheels=[];
const sides=[-1,1];

function mesh(geometry,material,parent=car,position) {
  const obj=new T.Mesh(geometry,material);
  if(position) obj.position.copy(position);
  parent.add(obj);
  return obj;
}
function block(w,h,d,material,x,y,z,parent) {
  return mesh(new T.BoxGeometry(w,h,d),material,parent,V(x,y,z));
}
function oval(x,y,z,rx,ry,rz,material,parent) {
  const obj=mesh(new T.SphereGeometry(1,24,14),material,parent,V(x,y,z));
  obj.scale.set(rx,ry,rz);
  return obj;
}
// A grid between two contours. Each surface shares normals along its length.
function panel(rows,cols,point,material,parent) {
  const xyz=[],indices=[],uv=[];
  for(let i=0; i<=rows; ++i) {
    for(let j=0; j<=cols; ++j) {
      const u=i/rows,v=j/cols,p=point(u,v);
      xyz.push(p.x,p.y,p.z);
      uv.push(u,v);
      if(i<rows && j<cols) {
        const a=i*(cols+1)+j,b=a+cols+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(g,material,parent);
}
function line(pts,r,mat,parent=car,closed=false) {
  const path=new T.CatmullRomCurve3(pts,closed,'centripetal');
  return mesh(new T.TubeGeometry(path,Math.max(12,pts.length*2),r,6,closed),mat,parent);
}
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function badge(x,y,z,size,normal) {
  const m=mesh(new T.CircleGeometry(size,48),roundel,car,V(x,y,z));
  m.quaternion.setFromUnitVectors(V(0,0,1),normal.normalize());
  return m;
}
const roundel=new T.MeshBasicMaterial({map:texture(256,256,ctx=>{
  ctx.translate(128,128);
  for(const [radius,color] of [[128,'#c8cdd1'],[121,'#0a0b0d'],[82,'white']]) {
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
  }
  for(const a of [0,Math.PI]) {
    ctx.fillStyle='#188adb';ctx.beginPath();ctx.moveTo(0,0);
    ctx.arc(0,0,78,a,a+Math.PI/2);ctx.fill();
  }
  ctx.font='bold 33px Arial';ctx.fillStyle='#fff';ctx.textAlign='center';
  ['B','M','W'].forEach((ch,i)=>{
    ctx.save();ctx.rotate((i-1)*.84);ctx.fillText(ch,0,-89);ctx.restore();
  });
}),toneMapped:false});
const mBadge=new T.MeshBasicMaterial({map:texture(256,90,ctx=>{
  ctx.transform(1,0,-.33,1,31,0);
  ['#63c8ff','#1641a7','#f32139'].forEach((c,i)=>{
    ctx.fillStyle=c;ctx.fillRect(25*i,4,24,80);
  });
  ctx.fillStyle='#eee';ctx.font='900 96px Arial';ctx.fillText('M4',78,80);
}),transparent:true,side:T.DoubleSide});

// Smoothly interpolate ordered cross sections without rounding their endpoints.
function profile(keys,x,col) {
  let i=0;
  while (i<keys.length-2 && x>keys[i+1][0]) ++i;
  const a=keys[i],b=keys[i+1],p=keys[i-1]||a,q=keys[i+2]||b;
  const dx=b[0]-a[0],u=T.MathUtils.clamp((x-a[0])/dx,0,1);
  const m=(b[col]-p[col])/(b[0]-p[0]),n=(q[col]-a[col])/(q[0]-a[0]);
  return mix(a[col],b[col],u*u*(3-2*u))+dx*u*(1-u)*((1-u)*m-u*n);
}
// Station, centreline height, shoulder height, half width.
const stations=[
  [-2.39,.957,.85,.897],[-2.18,.981,.891,.938],[-1.73,1.003,.931,.967],
  [-1.41,1.009,.932,.972],[-.86,.978,.897,.934],[0,.939,.858,.909],
  [.7,.926,.837,.915],[1.16,.905,.853,.942],[1.44,.89,.855,.953],
  [1.83,.853,.824,.942],[2.12,.802,.761,.922],[2.39,.734,.686,.859]
];
const halfWidth=x=>profile(stations,x,3);
const shoulder=x=>profile(stations,x,2);
function sweep(x,v) {
  return x-Math.sign(x)*smooth(1.8,2.39,Math.abs(x))*(x>0?.222:.185)*Math.pow(Math.abs(v),3.25);
}
function arch(x) {
  const dx=Math.abs(Math.abs(x)-1.437);
  if(dx>=.415) return .143;
  if(dx>.39) return mix(.35,.143,(dx-.39)/.025);
  return .35+Math.sqrt(.39*.39-dx*dx);
}
function flank(x,y,s,offset=0) {
  const v=shoulder(x)-y,center=1-smooth(.7,1.3,Math.abs(x));
  const sculpt= .009*bell((v-.04)/.055) - .013*bell((v-.112)/.037)
    - .066*center*bell((y-.355-.045*x)/.135) -.016*bell((y-.23)/.041)
    - .026*smooth(.36,.145,y) +.009*bell((y-.17)/.043);
  const edge=Math.hypot(Math.abs(x)-1.437,y-.35);
  const flare=.022*bell((edge-.407)/.043)*smooth(.05,.19,v);
  return V(sweep(x,1),y,s*(halfWidth(x)+sculpt+flare+offset));
}

for(const s of sides) {
  // Split at the arch boundaries so that the wing never cuts through a tyre.
  const steps=[-2.39,-1.852,-1.047,1.047,1.852,2.39];
  for(let i=1;i<steps.length;i++) {
    panel(i===3?48:66,26,(u,v)=>{
      const x=mix(steps[i-1],steps[i],u);
      return flank(x,mix(arch(x),shoulder(x),v),s);
    },paint);
  }
  for(const axle of sides) {
    const center=axle*1.437;
    panel(18,4,(u,v)=>{
      const x=axle*mix(1.855,2.39,u);
      return flank(x,.108+.043*v,s,-.006+.014*Math.sin(v*Math.PI));
    },black);
    const lip=sample(60,t=>{
      const a=t*Math.PI;
      return flank(center+.39*Math.cos(a),.35+.39*Math.sin(a),s,.002);
    });
    lip.unshift(flank(center+.415,.143,s));
    lip.push(flank(center-.415,.143,s));
    line(lip,.008,paint);
    panel(lip.length-1,1,(u,v)=>{
      const p=lip[Math.round(u*(lip.length-1))].clone();
      p.z-=s*v*.36;
      return p;
    },black);
    mesh(new T.CircleGeometry(.373,56),voidMat,car,V(center,.377,s*.665));
  }
  // Skirt with gloss black lower blade.
  panel(42,6,(u,v)=>{
    const x=mix(-1.034,1.034,u);
    return V(x,.112+.055*v+.02*bell((x+.88)/.2),s*(.945+.019*Math.sin(v*Math.PI)-.036*v));
  },trim);
  line(sample(16,t=>V(mix(-1.045,1.045,t),.107,s*.948)),.016,black);
  // Coupé door, handle and fender gill.
  const seam=[[-.71,.884],[-.735,.772],[-.756,.59],[-.731,.402],[-.66,.244],
    [-.49,.219],[.48,.211],[.765,.223],[.854,.29],[.892,.61],[.865,.838]];
  const edge=new T.CatmullRomCurve3(seam.map(([x,y])=>V(x,y,0)));
  line(sample(78,u=>{
    const p=edge.getPoint(u);
    return flank(p.x,p.y,s,.003);
  }),.0036,black);
  const handle=flank(-.504,.764,s,.007);
  oval(handle.x,handle.y,handle.z,.133,.034,.009,black);
  oval(handle.x,handle.y+.005,handle.z+s*.011,.131,.022,.022,paint);
  const vent=[[.978,.737],[1.13,.74],[1.075,.642],[.938,.362],[.956,.594]];
  panel(8,8,(u,v)=>{
    const y=mix(.386,.734,u);
    return flank(mix(.936+.038*u,.951+.18*u,v),y,s,.006);
  },trim);
  line(vent.slice(0,4).map(([x,y])=>flank(x,y,s,.009)),.006,black);
  const badgePos=flank(1.034,.702,s,.015);
  const logo=mesh(new T.PlaneGeometry(.092,.031),mBadge,car,badgePos);
  logo.rotation.y=s<0?Math.PI:0;
}
block(4.39,.09,1.53,black,0,.161,0);
