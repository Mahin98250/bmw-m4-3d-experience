// Combine fixed meshes by material, keeping the wheels and lights independently controllable.
// All of the generated surfaces have positions, normals and one UV channel.
function batchParts(parent) {
  const groups=new Map();
  for(const part of parent.children) {
    if(!part.isMesh || part.material.transparent) continue;
    if(!groups.has(part.material)) groups.set(part.material,[]);
    groups.get(part.material).push(part);
  }
  for(const [material,parts] of groups) {
    if(parts.length<2) continue;
    const merged=new T.BufferGeometry(),indices=[];
    const count=parts.reduce((sum,p)=>sum+p.geometry.attributes.position.count,0);
    const position=new Float32Array(3*count),normal=new Float32Array(3*count),uv=new Float32Array(2*count);
    let offset=0;
    for(const part of parts) {
      part.updateMatrix();
      const geom=part.geometry.clone().applyMatrix4(part.matrix);
      const attrs=geom.attributes;
      position.set(attrs.position.array,offset*3);
      normal.set(attrs.normal.array,offset*3);
      uv.set(attrs.uv.array,offset*2);
      if(geom.index) {
        for(const index of geom.index.array) indices.push(index+offset);
      } else {
        for(let j=0;j<attrs.position.count;j++) indices.push(offset+j);
      }
      offset+=attrs.position.count;
      parent.remove(part);
    }
    merged.setAttribute('position',new T.BufferAttribute(position,3));
    merged.setAttribute('normal',new T.BufferAttribute(normal,3));
    merged.setAttribute('uv',new T.BufferAttribute(uv,2));
    merged.setIndex(indices);
    mesh(merged,material,parent);
  }
}
