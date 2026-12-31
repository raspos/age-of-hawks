/* policy globe and map. Classic script, deterministic in master time. */
(()=>{
'use strict';
const DEG=Math.PI/180, TAU=Math.PI*2, DAY=86400000;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const RED='#ec594b',BLUE='#659dd9',SILVER='#acb9c9',INK='#090a0c',WHITE='#edf0f1';
const font="'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
// Approximate central bank city locations [longitude, latitude]. Euro area at Frankfurt.
const cities={
  AU:[151.21,-33.87], BR:[-47.88,-15.79], CA:[-75.70,45.42], CH:[8.54,47.37],
  CL:[-70.65,-33.45], CN:[116.38,39.91], CO:[-74.07,4.71], CZ:[14.42,50.08],
  DK:[12.57,55.68], GB:[-.09,51.51], HK:[114.16,22.28], HU:[19.05,47.5],
  ID:[106.82,-6.18], IL:[35.21,31.77], IN:[72.88,18.93], IS:[-21.94,64.15],
  JP:[139.77,35.68], KR:[126.98,37.56], KW:[47.98,29.38], MA:[-6.84,34.02],
  MK:[21.43,41.99], MX:[-99.14,19.43], MY:[101.69,3.15], NO:[10.75,59.91],
  NZ:[174.77,-41.28], PE:[-77.03,-12.05], PH:[120.98,14.58], PL:[21.01,52.23],
  RO:[26.10,44.43], RS:[20.46,44.81], RU:[37.62,55.76], SA:[46.68,24.71],
  SE:[18.07,59.33], TH:[100.50,13.76], TR:[32.86,39.93], US:[-77.04,38.89],
  XM:[8.70,50.11], ZA:[28.19,-25.75], TW:[121.52,25.03]
};
const vector=(lon,lat)=>[Math.sin(lon*DEG)*Math.cos(lat*DEG),Math.sin(lat*DEG),Math.cos(lon*DEG)*Math.cos(lat*DEG)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const loc=Object.fromEntries(Object.entries(cities).map(([code,pos])=>[code,vector(...pos)]));
const sheets=new WeakMap();
function library(data){
  if(!sheets.has(data)){
    const year=Number(data.moves[0]?.effective?.slice(0,4))||2026;
    const t0=Date.UTC(year,0,1),span=(Date.UTC(year+1,0,1)-t0)/DAY;
    const events=data.moves.map(r=>({...r,day:(Date.parse(r.effective)-t0)/DAY})).sort((a,b)=>a.day-b.day);
    const areas=data.countries.filter(d=>cities[d.area]);
    sheets.set(data,{year,t0,span,events,areas,lookup:Object.fromEntries(areas.map(d=>[d.area,d]))});
  }
  return sheets.get(data);
}
function status(t,data){
  const db=library(data);
  const day=clamp(t>=40?(t-40)/40:(t-22)/12)*db.span;
  const now=Math.min(db.span-1,Math.floor(day));
  const date=new Date(db.t0+now*DAY).toISOString().slice(0,10);
  const by={}, events=[];
  let hikes=0,cuts=0;
  for(const item of db.events){
    if(item.day>now)break;
    const q=by[item.area]??={up:0,down:0};
    if(item.change_bp>0){if(!q.up)hikes++;q.up+=Number(item.change_bp)}
    if(item.change_bp<0){if(!q.down)cuts++;q.down-=item.change_bp}
    q.last=item;
    events.push(item)
  }
  return {date,hikes,cuts,changed:Object.keys(by).length,events,day,by,db}
}
let targets=[];
const point=code=>{
  const p=targets.find(x=>x.code===code);
  return p?{x:p.x,y:p.y}:null
};
function hit(x,y){
  let near=null,best=Infinity;
  for(const p of targets){
    const fromBase=Math.hypot(x-p.x,y-p.y);
    const fromBar=p.top!=null?Math.hypot(x-p.x,y-clamp(y,p.top,p.bottom))+1:Infinity;
    const d=Math.min(fromBase,fromBar);
    if(d<=p.radius&&d<best){near=p.code;best=d}
    if(p.box&&x>=p.box[0]&&x<=p.box[2]&&y>=p.box[1]&&y<=p.box[3])return p.code
  }
  return near;
}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function circle(c,x,y,r,color,stroke=0){
  if(!(r>0))return;
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
function line(c,x,y,u,v,col,sw=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=sw;c.stroke()
}
function halo(c,x,y,r,col,alpha=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'b5');g.addColorStop(.26,col+'48');g.addColorStop(1,col+'00');
  const prev=c.globalAlpha;c.globalAlpha*=alpha;
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=prev;
}
function label(c,str,x,y,size,color=WHITE,weight=500,align='left',family=font){
  c.font=weight+' '+size+'px '+family;c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;
  c.fillText(str,x,y)
}
function material(){return window.HawksLand?.naturalWidth?window.HawksLand:null}
const DIST=3.2, D2=DIST*DIST-1,F=Math.sqrt(D2);
function camera(lon,lat,x,y,r){
  const z=vector(lon,lat),u=vector(lon+90,0),v=vector(lon,lat+90);
  return {x,y,r,basis:[...u,...v,...z],project:(p,height=1)=>{
    const depth=dot(p,z)*height;
    const k=r*F*height/(DIST-depth);
    return {x:x+k*dot(p,u),y:y-k*dot(p,v),depth,visible:depth>1/DIST}
  }}
}
// Intersect a perspective viewing ray with a unit sphere. Geographic conversion
// and light are in the same basis as projections used for the pulse markers.
const VERT='attribute vec2 p;varying vec2 q;uniform vec2 shift,scale;void main(){gl_Position=vec4(p,0.,1.);q=p*scale+shift;}';
const FRAG=`precision highp float;
varying vec2 q;
uniform mat3 basis;
uniform sampler2D atlas;
uniform float pixel;
float relief(vec2 uv){return texture2D(atlas,uv).r;}
void main(){
  float k=dot(q,q);
  if(k>=1.){gl_FragColor=vec4(0.);return;}
  float mu=sqrt(1.-k);
  float d=(3.2-mu)/(1.+k/9.24);
  vec3 n=vec3(q*d/sqrt(9.24),3.2-d), g=basis*n;
  vec3 view=normalize(vec3(0.,0.,3.2)-n);
  vec3 sun=normalize(vec3(.72,.60,.17));
  float insolation=dot(n,sun),day=smoothstep(-.15,.67,insolation);
  vec2 uv=vec2(.5+atan(g.x,g.z)/6.2831853,.5-asin(clamp(g.y,-1.,1.))/3.14159265);
  // The atlas contains real Natural Earth shaded relief and coastline coverage.
  // Differentiate it in the local east/north basis to relight fine ridges.
  vec2 tx=vec2(1./3600.,0.),ty=vec2(0.,1./1800.);
  float b=relief(uv),land=smoothstep(.04,.15,b);
  float east=relief(uv+tx)-relief(uv-tx);
  float north=relief(uv-ty)-relief(uv+ty);
  vec3 e=normalize(vec3(g.z,0.,-g.x)+vec3(.000001,0.,0.));
  vec3 norm=normalize(g-(east*e+north*cross(g,e))*.92);
  float incidence=dot(norm,basis*sun);
  float albedo=clamp(b+(b-.45)*.48,.06,.98);
  vec3 sea=mix(vec3(.007,.014,.030),vec3(.038,.128,.205),day);
  vec3 rock=mix(vec3(.10,.17,.27),vec3(.72,.83,.89),day)*albedo;
  rock*=.83+.41*incidence;
  float glint=pow(max(0.,dot(n,normalize(view+sun))),48.);
  sea+=vec3(.74,.91,1.)*(glint*.34+.09*pow(1.-mu,3.)*day);
  vec3 earth=mix(sea,rock,land);
  // Atmospheric path length is greatest on grazing rays, lit from the upper right.
  float haze=(.11+.89*day)*(.49*pow(1.-mu,2.6)+.75*pow(1.-mu,9.));
  earth+=vec3(.34,.69,1.)*haze+vec3(1.,.73,.46)*.052*exp(-42.*insolation*insolation);
  float a=smoothstep(0.,pixel*2.,1.-k);
  gl_FragColor=vec4(earth*a,a);
}`;
function gpuRenderer(image){
  const cv=canvas(1,1);
  const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
  if(!gl||!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision)return null;
  // Bound the raster cost on software WebGL so queued globe frames do not
  // hold up the first live-action frames. Offline capture waits for each frame.
  const fixedCapture=new URLSearchParams(location.search).has('export');
  const info=fixedCapture?null:gl.getExtension('WEBGL_debug_renderer_info');
  const software=!!info&&/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  window.hawksSoftwareGL=software;
  if(software)return null;
  const limit=fixedCapture?1200:512;
  function make(type,src){
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,make(gl.VERTEX_SHADER,VERT));gl.attachShader(program,make(gl.FRAGMENT_SHADER,FRAG));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const ptr=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(ptr);gl.vertexAttribPointer(ptr,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
  const target=image.naturalWidth>gl.getParameter(gl.MAX_TEXTURE_SIZE)?canvas(1800,900):image;
  if(target!==image)target.getContext('2d').drawImage(image,0,0,1800,900);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,target);
  const loc=Object.fromEntries(['basis','shift','scale','pixel'].map(k=>[k,gl.getUniformLocation(program,k)]));
  return (c,cam,w,h)=>{
    if(gl.isContextLost())throw Error('WebGL context lost');
    const {r,x,y}=cam;
    // Use a fixed-size backing surface even during zoom to avoid reallocating GPU buffers.
    const side=Math.min(limit,Math.ceil(Math.min(Math.max(w,h)*1.12,h*1.45)));
    if(cv.width!==side){cv.width=side;cv.height=side;gl.viewport(0,0,side,side)}
    const span=Math.min(r*2,Math.max(w,h)*1.2);
    const cx=clamp(x-span*.5,Math.min(0,w-span),Math.max(0,w-span));
    const cy=clamp(y-span*.5,Math.min(0,h-span),Math.max(0,h-span));
    const left=span<Math.max(w,h)?x-r:cx,top=span<Math.max(w,h)?y-r:cy;
    gl.uniformMatrix3fv(loc.basis,false,cam.basis);gl.uniform1f(loc.pixel,span/(side*r));
    gl.uniform2f(loc.scale,.5*span/r,.5*span/r);
    gl.uniform2f(loc.shift,(left+.5*span-x)/r,(y-.5*span-top)/r);
    gl.drawArrays(gl.TRIANGLES,0,3);
    c.drawImage(cv,left,top,span,span);
  }
}
// CPU path for blocked WebGL or unsupported hardware. Geometry is cached and
// each longitude is sampled from the same atlas; nothing is requested online.
function cpuRenderer(image) {
  const src=canvas(1800,900),s=src.getContext('2d',{willReadFrequently:true});
  s.drawImage(image,0,0,1800,900);
  const terrain=s.getImageData(0,0,1800,900).data;
  const n=448,cv=canvas(n,n),ct=cv.getContext('2d'),frame=ct.createImageData(n,n);
  const basis=new Float32Array(n*n*5);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(2*x+1)/n-1,v=1-(2*y+1)/n,k=u*u+v*v;
    if(k>=1)continue;
    const d=(DIST-Math.sqrt(1-k))/(1+k/D2),a=u*d/F,b=v*d/F,z=DIST-d;
    const l=ease((a*.72+b*.60+z*.17+.145)/.78),edge=1-Math.sqrt(1-k);
    basis.set([a,b,z,l,(.11+.89*l)*(125*edge**2.6+192*edge**9)],(y*n+x)*5)
  }
  let last='';
  return(c,cam)=>{
    const m=cam.basis,key=m.map(x=>Math.round(x*175)).join(',');
    if(key!==last){
      const out=frame.data;
      for(let i=0,j=0;i<basis.length;i+=5,j+=4){
        const a=basis[i],b=basis[i+1],z=basis[i+2];if(!z)continue;
        const X=m[0]*a+m[3]*b+m[6]*z,Y=m[4]*b+m[7]*z,Z=m[2]*a+m[5]*b+m[8]*z;
        const x=clamp((900+Math.atan2(X,Z)*900/Math.PI)|0,0,1799),y=clamp((450-Math.asin(clamp(Y,-1,1))*900/Math.PI)|0,0,899);
        const L=basis[i+3],haze=basis[i+4],raw=terrain[(1800*y+x)*4];
        const v=raw>18?Math.max(17,1.42*raw-48)*(.14+.74*L):0;
        const sea=raw>18?0:1;
        out[j]=2+9*L*sea+v*.83+haze*.34;
        out[j+1]=4+28*L*sea+v*.94+haze*.69;
        out[j+2]=9+44*L*sea+v+haze;out[j+3]=255
      }
      ct.putImageData(frame,0,0);last=key
    }
    c.drawImage(cv,cam.x-cam.r,cam.y-cam.r,2*cam.r,2*cam.r)
  }
}
let sphere=null,openingSphere=null;
function earth(c,cam,w,h,opening=false){
  const {x,y,r}=cam;
  // A thinner near limb, then the softer outer scattering along the sunward edge.
  const a=c.createRadialGradient(x,y,r*.995,x,y,r*1.18);
  a.addColorStop(0,'#77b2f277');a.addColorStop(.09,'#508cd046');a.addColorStop(.35,'#365e901b');a.addColorStop(1,'#213b5c00');
  c.fillStyle=a;c.fillRect(x-r*1.18,y-r*1.18,r*2.36,r*2.36);
  c.save();c.globalCompositeOperation='lighter';
  halo(c,x+r*.724,y-r*.65,r*.51,'#458fca',.43);
  halo(c,x+r*.724,y-r*.65,r*.17,'#b4deff',.62);
  c.restore();
  circle(c,x,y,r,'#0b1623');
  const image=material();if(!image)return;
  try {
    // Avoid sharing a graphics queue with the video decoder at the handoff.
    if(opening&&!new URLSearchParams(location.search).has('export')){
      if(!openingSphere)openingSphere=cpuRenderer(image);
      openingSphere(c,cam,w,h)
    }else{
      if(!sphere)sphere=gpuRenderer(image)||cpuRenderer(image);
      sphere(c,cam,w,h)
    }
  }catch(e){sphere=cpuRenderer(image);sphere(c,cam,w,h)}
  const rim=c.createLinearGradient(x-r*.75,y+r*.75,x+r*.75,y-r*.75);
  rim.addColorStop(0,'#40556d20');rim.addColorStop(.6,'#789fc084');rim.addColorStop(1,'#d6f1ffdc');
  circle(c,x,y,r-.5,rim,1.15);
}
function pulse(c,x,y,scale,color,p,low){
  if(!low&&p>=0&&p<1){
    const old=c.globalAlpha;c.globalAlpha*=1-p;
    halo(c,x,y,(12+30*p)*scale,color);
    circle(c,x,y,(4+24*p)*scale,color,1.7*(1-p)+.4);
    c.globalAlpha=old
  }
}
function intro(c,w,h,t,db,low){
  const portrait=w<h*1.05;
  const a0=low?1:ease((t-6)/2.5);
  const r=Math.min(w*(portrait?.46:.325),h*.381)*(low?1:lerp(.68,1,a0))*(low?1:1+.09*ease((t-23)/10));
  // Bogotá, where the first rise in the sample took effect, faces the camera in early February.
  const lon=low?32:lerp(127,-35,ease((t-6)/16))+lerp(0,146,ease((t-23)/12));
  const cam=camera(lon,low?29:26+10*Math.sin(t*.21),w*(portrait?.5:.65),h*.4,r);
  c.globalAlpha*=low?1:ease((t-6)/1.3);
  earth(c,cam,w,h,true);
  const phase=t<12?0:t<17?1:t<22?2:3;
  const rate=status(t,db);
  for(const item of rate.db.areas){
    const p=cam.project(loc[item.area]);
    if(!p.visible)continue;
    const state=rate.by[item.area];
    const total=phase===3?(state?state.up-state.down:0):Number(item.phases?.[phase]);
    if(!Number.isFinite(total))continue;
    const elapsed=phase===3?(state?(rate.day-state.last.day)*12/rate.db.span:2):(t-[6,12,17][phase]);
    const col=total>0?RED:total<0?BLUE:SILVER;
    const mag=clamp(r/270,.56,1.65)*clamp(p.depth*1.25,.5,1);
    const old=c.globalAlpha;
    c.globalAlpha*=ease((p.depth-1/DIST)/.15)*(total?.98:.36);
    if(total){
      halo(c,p.x,p.y,18*mag,col,.8);
      pulse(c,p.x,p.y,mag,col,elapsed/1.8,low);
      circle(c,p.x,p.y,3.2*mag,col);
      circle(c,p.x,p.y,1.2*mag,'#fff')
    }else circle(c,p.x,p.y,1.5*mag,SILVER);
    c.globalAlpha=old;
    targets.push({x:p.x,y:p.y,radius:14,code:item.area})
  }
}
function slerp(start,end,p){
  const theta=Math.acos(clamp(dot(start,end),-1,1)),s=Math.sin(theta);
  return start.map((x,k)=>(x*Math.sin((1-p)*theta)+end[k]*Math.sin(p*theta))/s)
}
function pinpoint(c,w,h,cam,id,alpha){
  const a=cam.project(loc[id]);if(!a.visible||alpha<=0)return;
  const sz=clamp(w/65,13,20);
  // Leave the great-circle path unobstructed when Washington sits near the limb.
  const left=a.x>w-sz*(id==='US'?8:5);
  const dx=left?-1:1;
  const txt=id==='US'?'워싱턴 D.C.':'서울';
  const X=clamp(a.x+dx*22,left?sz*6:18,w-(left?18:sz*6)),Y=clamp(a.y+(id==='US'&&left?32:-28),h*.18,h*.67);
  c.save();c.globalAlpha*=alpha;
  halo(c,a.x,a.y,24,RED);
  circle(c,a.x,a.y,8,RED,1.2);circle(c,a.x,a.y,3.8,'#ffe6d5');
  line(c,a.x,a.y+8*Math.sign(Y-a.y),X,Y,'#f0c7c0',1);
  c.shadowColor='#000';c.shadowBlur=8;
  label(c,txt,X+dx*6,Y,sz,WHITE,700,left?'right':'left');
  c.restore();
  targets.push({x:a.x,y:a.y,radius:18,code:id})
}
function journey(c,w,h,t,low){
  const direct=t<200;
  const k=clamp((t-(direct?170:240))/(direct?10:11)),p=ease((k-.04)/.88);
  const mobile=w<h*1.05;
  const r=Math.min(w*(mobile?.47:.36),h*.385);
  if(direct){
    const cam=camera(low?-77:lerp(-34,-77.04,p),low?39:lerp(22,38.89,p),w*(mobile?.5:.56),h*.414,r*(low?1.15:1+2.65*p**3));
    earth(c,cam,w,h);pinpoint(c,w,h,cam,'US',low?1:ease(k*4));return
  }
  // A schematic geodesic between the two policy cities, not a capital-flow estimate.
  const g=slerp(loc.US,loc.KR,low?.5:p),lon=Math.atan2(g[0],g[2])/DEG,lat=Math.asin(g[1])/DEG;
  const cam=camera(lon,lat-7,w*.5,h*.42,r*(low?.98:1.50-.53*Math.sin(p*Math.PI)));
  earth(c,cam,w,h);
  let prev=null;
  const limit=low?1:p;
  for(let i=0;i<=120;i++){
    const frac=i/120, v=slerp(loc.US,loc.KR,frac),height=1+Math.sin(frac*Math.PI)*.145;
    const pos=cam.project(v,height);
    const visible=pos.visible||Math.hypot(pos.x-cam.x,pos.y-cam.y)>cam.r;
    if(visible&&prev){
      const passed=frac<=limit;
      line(c,prev.x,prev.y,pos.x,pos.y,passed?'#ec594b48':'#aec4de75',passed?6:1);
      if(passed)line(c,prev.x,prev.y,pos.x,pos.y,'#ffad91',1.5);
      if(!low&&Math.abs(frac-limit)<1/240){halo(c,pos.x,pos.y,20,RED);circle(c,pos.x,pos.y,3,'#fff')}
    }
    prev=visible?pos:null;
  }
  pinpoint(c,w,h,cam,'US',low?1:1-ease((p-.54)/.30));
  pinpoint(c,w,h,cam,'KR',low?1:ease((p-.27)/.34))
}
let tiles={};
function baseTile(c,key,frame){
  const {x,y,w,h,x0,x1,y0,y1,project}=frame;
  if(!material())return;
  const scale=clamp(c.getTransform?.().a||1,1,2);
  const sig=[x,y,w,h,scale].join();
  if(!tiles[key]||tiles[key].sig!==sig){
    const tile=canvas(Math.ceil(w*scale),Math.ceil(h*scale)),q=tile.getContext('2d');
    q.scale(scale,scale);
    const a=material();
    const ocean=q.createRadialGradient(.52*w,.33*h,h*.1,.52*w,.38*h,.55*w);
    ocean.addColorStop(0,'#14202f');ocean.addColorStop(1,INK);
    q.fillStyle=ocean;q.fillRect(0,0,w,h);
    // Crop and repeat the equirectangular atlas at the antimeridian.
    const fullW=360*w/(x1-x0),fullH=180*h/(y1-y0);
    const left=(-180-x0)*w/(x1-x0),top=(y1-90)*h/(y1-y0);
    q.globalCompositeOperation='lighter';q.globalAlpha=.51;
    q.drawImage(a,left,top,fullW,fullH);
    if(x1>180)q.drawImage(a,left+fullW,top,fullW,fullH);
    q.globalAlpha=1;q.globalCompositeOperation='source-over';
    q.globalCompositeOperation='multiply';q.fillStyle='#b6d6f4';q.fillRect(0,0,w,h);q.globalCompositeOperation='source-over';
    const spacing=key==='inset'?10:30;
    for(let lon=Math.ceil(x0/spacing)*spacing;lon<x1;lon+=spacing){
      const p=project([lon,0]);line(q,p.x-x,0,p.x-x,h,'#a6bdcf22',.7)
    }
    for(let lat=Math.ceil(y0/spacing)*spacing;lat<y1;lat+=spacing){
      const p=project([0,lat]);line(q,0,p.y-y,w,p.y-y,lat===0?'#a6bdcf48':'#a6bdcf22',.7)
    }
    const shade=q.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,INK);shade.addColorStop(.1,INK+'00');shade.addColorStop(.89,INK+'00');shade.addColorStop(1,INK);
    q.fillStyle=shade;q.fillRect(0,0,w,h);
    const edges=q.createLinearGradient(0,0,w,0);edges.addColorStop(0,INK);edges.addColorStop(.044,INK+'00');edges.addColorStop(.956,INK+'00');edges.addColorStop(1,INK);
    q.fillStyle=edges;q.fillRect(0,0,w,h);
    tiles[key]={sig,tile}
  }
  c.drawImage(tiles[key].tile,x,y,w,h)
}
function frame(x,y,w,h,x0,x1,y0,y1){
  return {x,y,w,h,x0,x1,y0,y1,project:([lon,lat])=>({x:x+w*(lon-x0)/(x1-x0),y:y+h*(y1-lat)/(y1-y0)})}
}
function prism(c,x,y,delta,perBp,sw,col){
  if(!delta)return;
  const ht=-delta*perBp,side=sw*.67;
  const g=c.createLinearGradient(0,y,0,y+ht);
  g.addColorStop(0,col+'80');g.addColorStop(.93,col);g.addColorStop(1,delta>0?'#ffb79d':'#b8dbff');
  c.fillStyle=g;c.fillRect(x-sw*.5,y,sw,ht);
  c.beginPath();c.moveTo(x+sw*.5,y);c.lineTo(x+sw*.5+side,y-side*.7);c.lineTo(x+sw*.5+side,y+ht-side*.7);c.lineTo(x+sw*.5,y+ht);c.closePath();
  c.fillStyle=delta>0?'#822925':'#365e8b';c.fill();
  const top=y+Math.min(0,ht);
  c.beginPath();c.moveTo(x-sw*.5,top);c.lineTo(x+sw*.5,top);c.lineTo(x+sw*.5+side,top-side*.7);c.lineTo(x-sw*.5+side,top-side*.7);c.closePath();
  c.fillStyle=delta>0?'#ffcab7':'#ccdefc';c.fill()
}
const major=['KR','US','XM','JP','AU','BR','CO','ID','GB','IN','MX','CA','NZ','ZA','NO','CH','CN','RU'];
function marks(c,view,t,s,compact,low,kind){
  const W=view.w,H=view.h, inset=kind==='inset';
  const size=clamp(W/91,compact?11:12,16),sx=clamp(W/440,1.75,3.8);
  const limit=compact?(inset?4:5):11;
  const perBp=H/(inset?790:1390);
  const dt=t>=80?1+(t-80):0;
  const list=[];
  for(const a of s.db.areas){
    const code=a.area,pos=cities[code];
    if(pos[0]<=view.x0||pos[0]>=view.x1||pos[1]<=view.y0||pos[1]>=view.y1)continue;
    if(inset&&(code==='MA'||code==='IL'))continue;
    const {x,y}=view.project(pos);
    const q=s.by[code],age=q?(s.day-q.last.day)*40/s.db.span+dt:100;
    const up=q?.up||0,down=q?.down||0;
    const live=age<1.1;
    const change=q?.last?.change_bp||0;
    const col=change>0?RED:change<0?BLUE:SILVER;
    const priority=major.indexOf(code);
    const rank=live?age:priority<0?65+age:5+priority;
    list.push({x,y,code,name:a.ko,up,down,col,age,live,rank,change,q})
  }
  list.sort((a,b)=>b.rank-a.rank);
  for(const row of list){
    const {x,y,up,down,col,age,live,change}=row;
    const grow=low?1:ease(age/.13);
    pulse(c,x,y,compact?.63:1.12,col,age/1.2,low);
    if(up+down>0){
      line(c,x,y,x-(up+down)*perBp*.32,y+(up+down)*perBp*.12,'#00000050',sx*1.35);
      halo(c,x,y,sx*(live?8:5),col,live?1:.47)
    }
    circle(c,x,y,sx+1.35,INK);
    circle(c,x,y,sx,col);
    const width=Math.max(2,sx*1.68);
    if(up)prism(c,x,y,up-Math.max(change,0)*(1-grow),perBp,width,RED);
    if(down)prism(c,x,y,-down-Math.min(change,0)*(1-grow),perBp,width,BLUE);
    if(live)circle(c,x,y,sx+3.4,col,1.1);
    row.target={x,y,code:row.code,radius:compact?12:Math.max(10,1.1*size)};
    row.target.top=y-up*perBp;row.target.bottom=y+down*perBp;
    if(inset)targets.unshift(row.target);else targets.push(row.target);
  }
  const used=list.map(r=>[r.x-4,r.target.top-3,r.x+4,r.target.bottom+3]);
  const acceptable=B=>B[0]>=view.x+1&&B[1]>=view.y+3&&B[2]<=view.x+W-1&&B[3]<=view.y+H-1&&used.every(b=>b[0]>B[2]||b[1]>B[3]||b[2]<B[0]||b[3]<B[1]);
  let count=0;
  for(const row of list.reverse()){
    if(count>=limit&&!row.live)break;
    if(!inset&&!row.live&&!major.includes(row.code))continue;
    const {x,y,live,up,down,col,change}=row;
    const detail=!compact&&!inset&&t>=78.7&&up+down;
    const num=live?change:detail?up-down:0;
    const txt=row.name+(num?'  '+(num>0?'+':'−')+Math.abs(num)+'bp':'');
    const len=live?size+1:size;
    c.font=(live?700:500)+' '+len+'px '+font;
    const wide=c.measureText(txt).width,high=len+3;
    const targetY=clamp(change<0?row.target.bottom:row.target.top,y-10,y+10);
    const options=[[10,-2],[-10-wide,-2],[-wide*.5,-high-3],[-wide*.5,high+4],[15,-high-6],[-wide-15,-high-6],[16,high+7],[-wide-16,high+7],[24,-2*high-3],[-wide-24,-2*high-3]];
    let located=false;
    for(const [dx,dy] of options){
      const xx=x+dx,yy=targetY+dy;
      const box=[xx-2,yy-high*.58,xx+wide+2,yy+high*.58];
      if(!acceptable(box))continue;
      used.push(box);row.target.box=box;
      if(Math.abs(dy)>high&&Math.abs(dx)>12)line(c,x,targetY,clamp(x,xx,xx+wide),yy,col+'ab',.8);
      c.save();c.shadowBlur=4;c.shadowColor='#02050b';
      label(c,txt,xx,yy,len,live?'#ffffff':detail?'#e4eaf1':'#bac7d3',live?700:500);
      c.restore();
      count++;located=true;break
    }
    if(!located&&live)circle(c,x,y,3.5,'#eee')
  }
}
function map(c,w,h,t,data,low){
  const s=status(t,data),portrait=h>w*1.26,compact=w<720||h<460;
  const scale=clamp(Math.min(w/1050,h/690),.68,1.24);
  const pad=.055*w;
  const mw=Math.min(w*(portrait?.989:.96),h*1.76),mh=Math.min(h*.49,mw*.435);
  const view=frame((w-mw)/2,portrait?h*.235:h*.465-mh/2,mw,mh,-172,192,-62,85);
  baseTile(c,'world',view);
  marks(c,view,t,s,compact,low,'world');
  if(portrait){
    const y1=view.y+mh+10,y2=h*.692;
    const ih=Math.min(y2-y1,w*.44),iw=Math.min(w*.92,ih*1.85);
    const inset=frame(w/2-iw/2,(y1+y2-ih)/2,iw,ih,-17,48,33,67);
    if(ih>72){
      baseTile(c,'inset',inset);
      marks(c,inset,t,s,true,low,'inset');
      label(c,'유럽 확대',inset.x+4,inset.y+7,10,'#a5b3c3',600)
    }
  }
  const fs=clamp(15*scale,11.5,17),y=h*.158;
  const txt=s.date.replaceAll('-','.');
  label(c,txt,pad,y,clamp(31*scale,17,37),WHITE,500,'left','Consolas,monospace');
  const tally='누적 인상  '+s.hikes+' / '+s.db.areas.length+'곳';
  label(c,tally,w-pad,y,clamp(20*scale,13,23),'#ff887e',700,'right');
  const u=h*.731;
  const words=compact?['↑ 누적 인상','↓ 누적 인하','• 미변동']:['↑ 누적 인상 폭','↓ 누적 인하 폭','• 미변동'];
  const colors=['#ff8b7e','#89bded',SILVER];
  const dx=compact?Math.min(119,w*.275):Math.min(225,w*.20);
  words.forEach((v,i)=>label(c,v,w*.5+dx*(i-1),u,fs,colors[i],600,'center'));
}
function draw(ctx,w,h,t,data,lowMotion=false){
  targets=[];
  if(!ctx||!w||!h||!data?.countries||!data?.moves)return;
  ctx.save();
  try{
    if(t>=6&&t<35)intro(ctx,w,h,t,data,lowMotion);
    else if(t>=40&&t<83)map(ctx,w,h,t,data,lowMotion);
    else if((t>=170&&t<180)||(t>=240&&t<251))journey(ctx,w,h,t,lowMotion);
  }finally{ctx.restore()}
}
window.HawksGeo={draw,hit,point,status};
})();

