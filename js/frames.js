// Low-GPU mode. Each WebP packs a shaded view above a monochrome mask.
// Values above 128 encode paint intensity, and below 128 encode lit elements.
const frameCache=new Map();
let wantedAngle, lastDraw;
const spans=[
  [.691,.73],[.715,.73],[.818,.73],[.9,.69],[.9,.606],[.9,.543],[.9,.502],
  [.9,.469],[.9,.432],[.9,.408],[.9,.433],[.9,.464],[.9,.488],[.9,.521],
  [.9,.581],[.9,.670],[.834,.73],[.739,.73],[.658,.73]
];
function recolor(context,w,h,finish,lit) {
  const image=context.getImageData(0,0,w,h);
  const data=image.data;
  const mask=context.getImageData(0,h,w,h).data;
  const rgb=finish.slice(1).match(/../g).map(c=>(parseInt(c,16)/242)**2);
  for(let k=0;k<data.length;k+=4) {
    const tone=mask[k]-128;
    if(tone>4 && finish!=='#def226') {
      const intensity=data[k+1];
      const base=Math.max(0,intensity-tone*2)**2;
      const shine=intensity*intensity-base;
      for(let j=0;j<3;j++) data[k+j]=Math.sqrt(base+shine*rgb[j]);
    } else if(tone< -4 && !lit) {
      const dim=Math.max(.06,1+tone/127);
      for(let j=0;j<3;j++) data[k+j]*=dim;
    }
  }
  context.putImageData(image,0,0);
}
function paintFrame(source,finish,lit) {
  const w=source.naturalWidth,h=source.naturalHeight/2;
  const buffer=document.createElement('canvas');
  buffer.width=w;buffer.height=h*2;
  const ctx=buffer.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0);
  if(finish!=='#def226'||!lit) recolor(ctx,w,h,finish,lit);
  const canvas=$('#angles');
  canvas.width=w;canvas.height=h;
  canvas.getContext('2d').drawImage(buffer,0,0);
}
function showFrame([angle,elevation,x,y,width,height],finish,lit) {
  const index=Math.round(wrap(angle)/10)%36;
  wantedAngle=index;
  let source=frameCache.get(index);
  if(!source) {
    source=new Image();
    source.onload=()=>{if(wantedAngle===index) invalidate()};
    source.onerror=()=>{
      frameCache.delete(index);
      if(wantedAngle===index) fallback('Missing turntable image');
    };
    source.src='assets/views/'+index*10+'.webp';
    // Keep enough decoded frames to reverse a short drag on a low-memory phone.
    if(frameCache.size>=6) frameCache.delete(frameCache.keys().next().value);
    frameCache.set(index,source);
  }
  if(!source.naturalWidth) return;
  const key=index+finish+lit;
  if(lastDraw!==key) {
    paintFrame(source,finish,lit);
    lastDraw=key;
  }
  const [span,rise]=spans[Math.min(index,36-index)];
  const size=Math.min(stage.clientWidth*width/span,stage.clientHeight*height*1.5/rise);
  const style=$('#angles').style;
  style.left=x*100+'%';
  style.top=y*100+'%';
  style.width=size+'px';
  $('#loading').hidden=true;
}
