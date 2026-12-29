const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const file=name=>path.resolve(__dirname,'..',name);
const read=name=>readFileSync(file(name),'utf8');
const html=read('index.html');

test('all local resources and navigation targets exist',()=>{
  for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if(url.startsWith('#')) assert.ok(html.includes('id="'+url.slice(1)+'"'),url);
    else assert.ok(existsSync(file(url)),url);
  }
  assert.equal([...html.matchAll(/data-color="/g)].length,5);
  assert.equal([...html.matchAll(/<section /g)].length,5);
});

test('the ordered classic scripts can share a global scope',()=>{
  const parts=vm.runInNewContext(read('js/parts.js')+'\nPARTS');
  const files=['parts','frames','main','scene','car',...parts];
  const code=files.map(name=>read('js/'+name+'.js')).join('\n');
  assert.doesNotThrow(()=>new vm.Script(code));
  assert.equal(require('../vendor/three.min.js').REVISION,'128');
});

test('each turntable angle has a full-height paint and lamp mask',()=>{
  for(let i=0;i<360;i+=10) {
    const data=readFileSync(file('assets/views/'+i+'.webp'));
    assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
    const width=1+data.readUIntLE(24,3),height=1+data.readUIntLE(27,3);
    assert.equal(width*4,height*3);
  }
});

test('paint and headlight masks are independent',()=>{
  const recolor=vm.runInNewContext(read('js/frames.js')+'\nrecolor');
  const data=new Uint8ClampedArray([190,211,35,255, 220,229,241,255, 14,18,24,255]);
  const mask=new Uint8ClampedArray([218,218,218,255, 20,20,20,255, 128,128,128,255]);
  const ctx={getImageData:(x,y)=>({data:y?mask:data}),putImageData(){}};
  recolor(ctx,3,1,'#1854bc',true);
  assert.ok(data[2]>data[0] && data[2]>data[1]);
  assert.deepEqual([...data.slice(4,8)],[220,229,241,255]);
  const blue=[...data.slice(0,4)];
  recolor(ctx,3,1,'#def226',false);
  assert.ok(data[4]<55);
  assert.deepEqual([...data.slice(0,4)],blue);
  assert.deepEqual([...data.slice(8)],[14,18,24,255]);
});
