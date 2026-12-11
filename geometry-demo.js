/* Educational software-rasterized geometry demo, independent of CrowPSX. */
(() => {
  "use strict";
  const c = document.getElementById("psx-geometry-canvas");
  const status = document.getElementById("psx-geometry-status");
  if (!c || !status) return;
  const angle = document.getElementById("psx-geometry-yaw");
  const snap = document.getElementById("psx-geometry-snap");
  const affine = document.getElementById("psx-geometry-affine");
  const yval = document.getElementById("psx-geometry-yaw-value");
  const sval = document.getElementById("psx-geometry-snap-value");
  const ctx = c.getContext("2d", { alpha: false });
  if (!ctx) { status.textContent = "Canvas isn't available on this device. The guide still applies."; return; }
  const W = c.width, H = c.height;
  const image = ctx.createImageData(W, H);
  const data = image.data;
  const vertices = [[-1.35,-1,0,0],[1.35,-1,1,0],[1.35,1,1,1],[-1.35,1,0,1]];
  const triangles = [[0,1,2],[0,2,3]];
  const edge = (a,b,x,y) => (b.x-a.x)*(y-a.y) - (b.y-a.y)*(x-a.x);
  function project(v, yaw, grid) {
    const depth = 3 + v[0] * Math.sin(yaw);
    let x = W/2 + v[0]*Math.cos(yaw)*1.65*H/2/depth;
    let y = H/2 - v[1]*1.65*H/2/depth;
    if (grid > 0) {
      const step = W/(2*grid);
      x = Math.round(x/step)*step;
      y = Math.round(y/step)*step;
    }
    return {x,y,z:depth,u:v[2],v:v[3]};
  }
  function draw() {
    yval.textContent = angle.value + "°";
    sval.textContent = snap.value === "0" ? "Off" : snap.value + " steps";
    const yaw = Number(angle.value)*Math.PI/180;
    const grid = Number(snap.value);
    const v = vertices.map(p => project(p,yaw,grid));
    for (let i=0;i<data.length;i+=4) {
      data[i]=11; data[i+1]=13; data[i+2]=18; data[i+3]=255;
    }
    for (const [ia,ib,ic] of triangles) {
      const a=v[ia], b=v[ib], d=v[ic];
      const denom=edge(a,b,d.x,d.y);
      if (Math.abs(denom)<1e-6) continue;
      const xmin=Math.max(0,Math.floor(Math.min(a.x,b.x,d.x)));
      const xmax=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,d.x)));
      const ymin=Math.max(0,Math.floor(Math.min(a.y,b.y,d.y)));
      const ymax=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,d.y)));
      for(let y=ymin;y<=ymax;y++) for(let x=xmin;x<=xmax;x++) {
        const w0=edge(b,d,x+.5,y+.5)/denom;
        const w1=edge(d,a,x+.5,y+.5)/denom;
        const w2=1-w0-w1;
        if (w0<0 || w1<0 || w2<0) continue;
        let u,vv;
        if (affine.checked) {
          u=w0*a.u+w1*b.u+w2*d.u; vv=w0*a.v+w1*b.v+w2*d.v;
        } else {
          const inv=w0/a.z+w1/b.z+w2/d.z;
          u=(w0*a.u/a.z+w1*b.u/b.z+w2*d.u/d.z)/inv;
          vv=(w0*a.v/a.z+w1*b.v/b.z+w2*d.v/d.z)/inv;
        }
        const ty=vv*6, row=Math.floor(ty), tx=u*8+(row%2)*.5, col=Math.floor(tx);
        const mortar=(tx-col)<.08 || (ty-row)<.07;
        const tone=((col+row)%3+3)%3;
        const i=(y*W+x)*4;
        data[i]=mortar?34:125+tone*22;
        data[i+1]=mortar?31:62+tone*18;
        data[i+2]=mortar?33:43+tone*10;
      }
    }
    ctx.putImageData(image,0,0);
    status.textContent = affine.checked ? "Affine UV interpolation" : "Perspective-correct UV interpolation";
  }
  let queued=false;
  function schedule() {
    if(queued) return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;draw();});
  }
  for (const input of [angle,snap,affine]) input.addEventListener("input",schedule);
  draw();
})();
