const g=__game,r=g.renderer||g.composer.renderer,W=window.__pw||320,H=window.__ph||420,S=__st,out=[];
const RT=new (g.composer.renderTarget1||g.composer.inputBuffer).constructor(W*2,H*2);RT.texture.colorSpace='';const K=MCHeros._.kit();
for(let i=0;i<4;i++){const m=hs[i];S.sc.add(m);m.position.set(0,0,0);m.rotation.y=-.15;const cam=S.cam;cam.fov=24;cam.aspect=W/H;cam.position.set(-1.5,1.7,-5);cam.lookAt(.03,1.02,0);cam.updateProjectionMatrix();
const old=r.getRenderTarget(),cc=new K.Couleur();r.getClearColor(cc);const ca=r.getClearAlpha();r.setRenderTarget(RT);r.setClearColor('#000',0);r.clear();r.render(S.sc,cam);
const w=W*2,h=H*2,buf=new Uint8Array(w*h*4);r.readRenderTargetPixels(RT,0,0,w,h,buf);r.setRenderTarget(old);r.setClearColor(cc,ca);S.sc.remove(m);
const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),id=x.createImageData(w,h);
for(let y=0;y<h;y++)for(let k=0;k<w;k++){const s=((h-1-y)*w+k)*4,d=(y*w+k)*4,a=buf[s+3]/255;for(let q=0;q<3;q++)id.data[d+q]=a?Math.pow(Math.min(1,buf[s+q]/255/a),1/2.2)*255:0;id.data[d+3]=buf[s+3]}
x.putImageData(id,0,0);const e=document.createElement('canvas');e.width=W;e.height=H;const z=e.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(c,0,0,W,H);out.push(e.toDataURL('image/webp',.86))}
return JSON.stringify(out)
