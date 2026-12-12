/* Fit a local planar screenshot to world coordinates using three surveyed landmarks. */
function screenshotTransform(anchors, sx, sz) {
  if (!Array.isArray(anchors) || anchors.length < 4 ||
      anchors.some(p => !p || ![p.x,p.z,p.u,p.v].every(Number.isFinite))) {
    throw Error('需要至少四组世界坐标 x,z 与截图像素 u,v。');
  }
  const [a,b,c] = anchors;
  const du=b.u-a.u, dv=b.v-a.v, eu=c.u-a.u, ev=c.v-a.v;
  const det=du*ev-dv*eu;
  if (Math.abs(det)<1 || Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z))<0.01) throw Error('控制点重合或共线，请扩大控制点间距。');
  function fit(field) {
    const k=((b[field]-a[field])*ev-(c[field]-a[field])*dv)/det;
    const l=(du*(c[field]-a[field])-eu*(b[field]-a[field]))/det;
    return [k,l,a[field]-k*a.u-l*a.v];
  }
  const [i,j,k]=fit('x'), [l,m,n]=fit('z');
  const residual=Math.max(...anchors.slice(3).map(p=>Math.hypot(i*p.u+j*p.v+k-p.x,l*p.u+m*p.v+n-p.z)));
  const dx=sx(1)-sx(0),dz=sz(1)-sz(0);
  return {matrix:[dx*i,dz*l,dx*j,dz*m,sx(k),sz(n)],residual};
}
function renderSurvey(plan,sx,sz) {
  const svg=document.querySelector('#plan-map svg');
  const profiles=document.getElementById('profiles');
  profiles.replaceChildren();
  if (!svg || !plan) return;
  const ns='http://www.w3.org/2000/svg';
  const node=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
  for(const c of plan.corridors||[]){
    if(!Array.isArray(c.points)||c.points.length<2||!c.points.every(p=>p&&[p.x,p.z,p.y].every(Number.isFinite)))continue;
    let distance=0;const samples=c.points.map((p,i)=>{if(i)distance+=Math.hypot(p.x-c.points[i-1].x,p.z-c.points[i-1].z);return {d:distance,y:p.y}});
    if(!distance)continue;
    const low=Math.min(...samples.map(p=>p.y)), span=Math.max(1,Math.max(...samples.map(p=>p.y))-low);
    const chart=node('svg',{viewBox:'0 0 450 72',role:'img','aria-label':'纵断面'});
    const label=node('text',{x:6,y:14,'font-size':11});label.textContent=(c.name||c.id)+' · '+distance.toFixed(0)+' m · 高程 '+low.toFixed(1)+' 至 '+Math.max(...samples.map(p=>p.y)).toFixed(1)+' m';chart.append(label);
    chart.append(node('polyline',{points:samples.map(p=>(8+432*p.d/distance)+','+(64-42*(p.y-low)/span)).join(' '),fill:'none',stroke:'#167c84','stroke-width':2}));profiles.append(chart);
  }
  const draw=(rows,key,color,polygon)=>{
    for(const r of rows||[]){
      if(!Array.isArray(r[key])||!r[key].length||!r[key].every(p=>p&&[p.x,p.z].every(Number.isFinite)))continue;
      const pts=r[key].map(p=>sx(p.x)+','+sz(p.z)).join(' ');
      const shape=node(polygon?'polygon':'polyline',{points:pts,fill:polygon?'#f8cd7a':'none','fill-opacity':.22,stroke:color,'stroke-width':2,'stroke-dasharray':polygon?'5 4':'none'});
      const title=node('title',{});title.textContent=r.name||r.id;shape.append(title);svg.append(shape);
    }
  };
  if(document.getElementById('layer-blocks').checked)draw(plan.blocks,'polygon','#935d26',true);
  if(document.getElementById('layer-utilities').checked)for(const r of plan.utilities||[])draw([r],'points',({electricity:'#e29c15',water:'#007daf',sewage:'#77427d'})[r.mode]||'#555',false);
  const status=document.getElementById('overlay-status');
  status.textContent='';
  if(!plan.design?.image || !document.getElementById('layer-photo').checked)return;
  try{
    const img=plan.design.image;
    if(!/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(img.url)||![img.width,img.height].every(v=>Number.isFinite(v)&&v>0))throw Error('底图须为有效 PNG 或 JPEG。');
    const fit=screenshotTransform(plan.design.calibration,sx,sz);
    const layer=node('image',{href:img.url,width:img.width,height:img.height,transform:'matrix('+fit.matrix.join(' ')+')',opacity:.82});
    svg.insertBefore(layer,svg.firstElementChild.nextSibling);
    status.textContent='独立检查点最大偏差 '+fit.residual.toFixed(2)+' 米。按设施尺度判断是否需要重新校准。';
  }catch(err){status.textContent=err.message}
}
function installSurvey(){
  document.getElementById('survey-zoom').oninput=ev=>{document.getElementById('plan-map').style.width=Number(ev.target.value)*100+'%'};
  const refresh=()=>{if(currentPlan)svgMap(currentPlan)};
  for(const id of ['layer-photo','layer-blocks','layer-utilities'])document.getElementById(id).onchange=refresh;
  document.getElementById('survey-file').onchange=async ev=>{
    const file=ev.target.files[0];if(!file)return;
    const p=currentPlan, status=document.getElementById('overlay-status');
    if(!p){status.textContent='请先载入规划 JSON。';return}
    try{
      if(!['image/png','image/jpeg'].includes(file.type))throw Error('请选择 PNG 或 JPEG 截图。');
      const reader=new FileReader();const url=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
      const img=new Image();img.src=url;await img.decode();
      p.design??={};p.design.image={url,width:img.width,height:img.height};document.getElementById('plan-json').value=JSON.stringify(p,null,2);refresh();
    }catch(err){status.textContent=err.message}
  };
  document.getElementById('export-svg').onclick=()=>{
    const svg=document.querySelector('#plan-map svg');if(!svg)return;
    const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='city-survey.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
}

