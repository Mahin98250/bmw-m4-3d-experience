// Fit the silhouette, including the mirrors and splitter, inside each composition.
let bounds=[];
function measureCar() {
  car.updateMatrixWorld(true);
  car.traverse(node=>{
    if(!node.isMesh) return;
    const pos=node.geometry.attributes.position;
    for(let i=0;i<pos.count;i+=Math.ceil(pos.count/68)) {
      bounds.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld));
    }
  });
}
function compose(angle,elevation,x,y,width,height) {
  const rad=angle*Math.PI/180;
  camera.position.set(8.75*Math.cos(rad),elevation,-8.75*Math.sin(rad));
  camera.lookAt(0,.68,0);
  camera.updateMatrixWorld();
  const eye=new T.Vector3(),box=new T.Box2();
  for(const point of bounds) {
    eye.copy(point).applyMatrix4(camera.matrixWorldInverse);
    eye.multiplyScalar(-1/eye.z);
    box.expandByPoint(eye);
  }
  const size=box.getSize(new T.Vector2()),mid=box.getCenter(new T.Vector2());
  const scale=Math.min(width*camera.aspect/size.x,height/size.y);
  camera.fov=2*Math.atan(.5/scale)*180/Math.PI;
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=1-2*x+mid.x*2*scale/camera.aspect;
  camera.projectionMatrix.elements[9]=2*y-1+mid.y*2*scale;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
