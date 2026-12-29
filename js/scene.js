// A transparent render above the studio backdrop. All distances are in metres.
const T = window.THREE;
const canvas = document.querySelector('#gl');
const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true});
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.LinearToneMapping;
renderer.toneMappingExposure = .66;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
const car = new T.Group();
scene.add(car);

// The car reflects long strips of light rather than a single point source.
function studio() {
  const room = new T.Scene();
  room.background = new T.Color(0x16191f).convertSRGBToLinear();
  function panel(x, y, z, w, h, power, tint=0xffffff) {
    const lamp = new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(power),side:T.DoubleSide}));
    lamp.position.set(x,y,z);
    lamp.lookAt(0,0,0);
    room.add(lamp);
  }
  panel(0, 8, -1, 14, 5, 1.1);
  panel(0, 5, -6, 12, 1.05, 4.1);
  panel(3, 2, -9, 9, .18, 3.5);
  panel(-6, 3, -8, 2.4, 6, 1.7, 0xc4dfff);
  panel(-7, 4, 1, 10, 2, 4.5);
  panel(0, 3.5, 7, 16, 1.7, 3.9, 0xd3e5ff);
  panel(0, 1, 8, 12, .25, 2);
  panel(8, 4, 0, 7, 1.4, 4);
  panel(10, 1, 4, 1, 8, 1.4);
  panel(-3, 1, -9, 8, 1.35, .36, 0xb4c7df);
  panel(1, 1, -9, 8, .13, 1.9);
  panel(0,-6,0, 24, 24, .095, 0xb3c2d0);
  const generator = new T.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room,.02).texture;
  generator.dispose();
  for (const mesh of room.children) {
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
  scene.add(new T.HemisphereLight(0xf4f8ff,0x9ca3aa,.42));
  function light(x,y,z,color,power) {
    const beam = new T.DirectionalLight(color,power);
    beam.position.set(x,y,z);
    scene.add(beam);
  }
  light(3,6,-4,0xfff8ed,1.15);
  light(-2,3,4,0xe4f0ff,2.2);
  light(-5,2,-3,0xebf2ff,.28);
}
studio();

// Soft contact patches follow the actual wheel positions in every view.
function texture(width,height,draw) {
  const node = document.createElement('canvas');
  node.width = width;
  node.height = height;
  draw(node.getContext('2d'),width,height);
  const map = new T.CanvasTexture(node);
  map.encoding = T.sRGBEncoding;
  map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  return map;
}
const shadeMap = texture(256,256,ctx=>{
  const ramp = ctx.createRadialGradient(128,128,2,128,128,128);
  ramp.addColorStop(0,'#000');
  ramp.addColorStop(.5,'rgba(0,0,0,.86)');
  ramp.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=ramp;
  ctx.fillRect(0,0,256,256);
});
function shadow(x,z,length,width,opacity) {
  const m = new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity});
  const patch = new T.Mesh(new T.PlaneGeometry(length,width),m);
  patch.rotation.x=-Math.PI/2;
  patch.position.set(x,.001,z);
  scene.add(patch);
}
shadow(0,0,7.4,3.65,.72);
shadow(0,0,6.3,2.7,.93);
for (const s of [-1,1]) {
  shadow(s*1.45,0,2.6,2.58,.86);
  for (const z of [-.82,.82]) shadow(s*1.44,z,1.04,.62,.98);
}

// Mirror the world about the floor into a small, antialiased-by-filtering target.
// Composite only the reflected car, with increasing blur away from the tyres.
const mirror = new T.WebGLRenderTarget(1,1);
const reflected = new T.PerspectiveCamera();
const overlay = new T.Scene();
const flatCamera = new T.OrthographicCamera(-1,1,1,-1,0,2);
const reflection = new T.ShaderMaterial({
  transparent:true, depthTest:false, depthWrite:false,
  uniforms:{photo:{value:mirror.texture}, horizon:{value:0}, amount:{value:1}},
  vertexShader:'varying vec2 pos; void main(){pos=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:[
    'uniform sampler2D photo; uniform float horizon,amount; varying vec2 pos;',
    'void main(){',
    ' float depth=max(0.,horizon-pos.y); vec4 sum=vec4(0.);',
    ' for (int i=-4;i<=4;i++){',
    '  float t=float(i); sum+=texture2D(photo,pos+vec2(sin(t*9.)*.003,t*(.002+.027*depth)));',
    ' }',
    ' sum/=9.; gl_FragColor=vec4(sum.rgb/max(.001,sum.a),sum.a*.23*exp(-10.*depth)*amount);',
    '}'
  ].join('\n')
});
overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),reflection));
renderer.autoClear=false;
function resizeStage(w,h) {
  const dpr=Math.min(devicePixelRatio,2,Math.sqrt(3000000/(w*h)));
  renderer.setPixelRatio(dpr);
  renderer.setSize(w,h,false);
  mirror.setSize(Math.round(w*.36),Math.round(h*.36));
  camera.aspect=w/h;
}
function drawStage() {
  reflected.copy(camera);
  reflected.matrixAutoUpdate=false;
  reflected.matrix.makeScale(1,-1,1).multiply(camera.matrixWorld);
  reflected.matrixWorldNeedsUpdate=true;
  reflection.uniforms.horizon.value=(1+new T.Vector3(0,0,0).project(camera).y)/2;
  renderer.setRenderTarget(mirror);
  renderer.clear();
  renderer.render(scene,reflected);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(overlay,flatCamera);
  renderer.render(scene,camera);
}
