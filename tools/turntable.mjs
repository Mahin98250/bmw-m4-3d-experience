// Offline generation only. The site itself has no package manager or build step.
import {createWebGL2Context,WebGL2RenderingContext} from 'webgl-node';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {readFileSync,writeFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {strict as assert} from 'node:assert';
import THREE from '../vendor/three.min.js';

const option=process.argv[2] || '--check';
assert.ok(['--check','--keyframes','--intermediate'].includes(option));
const W=option==='--keyframes'?1440:900, H=W*2/3;
const {canvas:surface,gl}=createWebGL2Context(W,H,{antialias:true,alpha:true});
Object.assign(globalThis,{
  THREE,WebGL2RenderingContext,window:globalThis,devicePixelRatio:1,
  document:{querySelector:()=>surface,createElement:()=>createCanvas(1,1),createElementNS:()=>createCanvas(1,1)}
});
function load(name) {
  const url=new URL('../js/'+name+'.js',import.meta.url);
  runInThisContext(readFileSync(url,'utf8'),{filename:url.pathname});
}
load('parts');
for(const name of ['scene','car',...PARTS]) load(name);
measureCar();
batchParts(car);
wheels.forEach(batchParts);
resizeStage(W,H);
assert.equal(wheels.length,4);
assert.ok(bounds.length>0 && bounds.every(v=>Number.isFinite(v.length())));
const keyframes=[0,40,90,180,230];

function read() {
  drawStage();
  const pixels=new Uint8ClampedArray(W*H*4);
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  assert.equal(gl.getError(),gl.NO_ERROR);
  assert.ok(pixels[4*(W*H/2+W/2)+3]>240,'Car should cover the centre of the frame');
  for(let k=0;k<pixels.length;k+=4) {
    const a=pixels[k+3];
    if(a && a!==255) for(let j=k;j<k+3;j++) pixels[j]=pixels[j]*255/a;
  }
  return pixels;
}
function save(angle,first,second) {
  // Upper half = yellow paint and lamps on. Lower half = difference from black
  // paint and lamps off. A single grayscale channel keeps the mask compressible.
  const packed=new Uint8ClampedArray(2*W*H*4);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){
    const k=4*(j*W+i);
    const a=4*((H-1-j)*W+i);
    const b=a+4*W*H;
    const opacity=first[k+3];
    for(let ch=0;ch<4;ch++) packed[a+ch]=first[k+ch];
    if(opacity<45) packed[a+3]*=Math.min(1,(H-j)/50,j/75,i/48,(W-i)/48);
    let mask=128;
    if(opacity>12) {
      const curve=first[k+1]-second[k+1];
      const diff=Math.max(curve,first[k]-second[k],first[k+2]-second[k+2]);
      if(curve>2 && first[k+1]-first[k+2]>5 && first[k]>first[k+2]) {
        mask=128+Math.min(127,Math.round(curve/2));
      } else if(diff>4) {
        const peak=Math.max(1,first[k],first[k+1],first[k+2]);
        mask=128-Math.min(127,Math.round(127*diff/peak));
      }
    }
    packed[b]=packed[b+1]=packed[b+2]=mask;
    packed[b+3]=255;
  }
  const canvas=createCanvas(W,H*2);
  canvas.getContext('2d').putImageData(new ImageData(packed,W,H*2),0,0);
  writeFileSync(new URL('../assets/views/'+angle+'.webp',import.meta.url),canvas.toBuffer('image/webp',95));
  if(angle===40){
    const thumb=createCanvas(W,H);
    thumb.getContext('2d').drawImage(canvas,0,0);
    writeFileSync(new URL('../assets/m4.webp',import.meta.url),thumb.toBuffer('image/webp',91));
  }
}
for(let angle=0;angle<360;angle+=10) {
  if(keyframes.includes(angle)!==(option!=='--intermediate')) continue;
  const elevation=1.84-.45*Math.cos(angle*Math.PI/90)**8;
  compose(angle,elevation,.5,.45,.9,.73);
  let sx=0,sy=0;
  for(const point of bounds) {
    const projected=point.clone().project(camera);
    sx=Math.max(sx,Math.abs(projected.x));
    sy=Math.max(sy,Math.abs(projected.y-.1));
  }
  assert.ok(sx<=.901 && sy<=.731,'The car should fit in the camera frame');
  paint.color.copy(srgb('#def226'));
  setLights(true);
  const yellow=read();
  paint.color.setRGB(0,0,0);
  setLights(false);
  const unlit=read();
  assert.notDeepEqual(yellow,unlit);
  if(option!=='--check') save(angle,yellow,unlit);
  console.log(angle+'°',sx.toFixed(3),sy.toFixed(3),renderer.info.render.calls+' draw calls');
}
