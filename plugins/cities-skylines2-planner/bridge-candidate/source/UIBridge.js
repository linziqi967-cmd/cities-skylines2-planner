// CS2MCP_UI_PROTOCOL=2
var dispatchAttempted=false;
function reply(o){o.scriptHash=args.scriptHash;engine.call('CS2MCP_UI_Result',requestId,JSON.stringify(o));}
function reject(error){if(args.operation!=='snapshot')window.__cs2mcpUI=null;reply({error:String(error),dispatched:false,dispatchAttempted:dispatchAttempted,outcome:dispatchAttempted?'unknown':'not_dispatched'});}
function rect(e){var r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}
function visible(e){var r=rect(e),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.x<innerWidth&&r.y<innerHeight&&r.x+r.width>0&&r.y+r.height>0;}
function label(e){return (e.getAttribute('aria-label')||e.getAttribute('title')||e.textContent||'').trim().slice(0,500);}
function scrollContexts(){return Array.from(document.querySelectorAll('[class*=scroll],[class*=Scroll]')).filter(visible).slice(0,60).map(function(e){var s=getComputedStyle(e);return {tag:e.tagName,className:typeof e.className==='string'?e.className:'',rect:rect(e),scrollTop:typeof e.scrollTop==='number'?e.scrollTop:null,scrollHeight:typeof e.scrollHeight==='number'?e.scrollHeight:null,clientHeight:typeof e.clientHeight==='number'?e.clientHeight:null,overflowY:s.overflowY||null,transform:s.transform||null};});}
function visibleText(){
 if(typeof document.body.innerText==='string')return {text:document.body.innerText,method:'innerText',scanTruncated:false};
 var nodes=Array.from(document.querySelectorAll('body *')),parts=[];
 for(var i=0;i<Math.min(nodes.length,10000);i++){
  var el=nodes[i];if(/^(SCRIPT|STYLE|NOSCRIPT|INPUT|TEXTAREA)$/.test(el.tagName)||!visible(el))continue;
  var children=el.childNodes||[];
  for(var n=0;n<children.length;n++)if(children[n].nodeType===3){var value=(children[n].textContent||'').trim();if(value)parts.push(value);}
 }
 return {text:parts.join('\n'),method:'visibleTextNodes',scanTruncated:nodes.length>10000};
}
function controlState(e){return JSON.stringify({value:e.type==='password'?undefined:e.value,checked:e.checked,readOnly:e.readOnly,pressed:e.getAttribute('aria-pressed'),selected:e.getAttribute('aria-selected'),ariaChecked:e.getAttribute('aria-checked')});}
function fresh(){
 var s=window.__cs2mcpUI;
 if(!s||args.token!==s.token||Date.now()-s.time>60000||Date.now()<s.time||s.scriptHash!==args.scriptHash)throw Error('STALE_UI_OBSERVATION: take a fresh snapshot');
 return s;
}
function perform(){
 try {
  if(Date.now()>Number(args.deadlineMilliseconds))throw Error('UI_REQUEST_EXPIRED');
  if(args.operation==='snapshot'){
   var all=Array.from(document.querySelectorAll('button,input,select,textarea,[role=button],[role=tab],[role=checkbox],[role=slider],[tabindex],a,div[class*=button],div[class*=Button],div[class*=page],div[class*=Page],div[class*=arrow],div[class*=Arrow],div[class*=scroll],div[class*=Scroll]')).filter(visible);
   var offset=args.offset===undefined?0:Number(args.offset),limit=args.limit===undefined?2000:Number(args.limit);
   if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>2000)throw Error('Invalid snapshot pagination');
   var elements=all.slice(0,10000),end=Math.min(offset+limit,elements.length),token=requestId;
   window.__cs2mcpUI={token:token,time:Date.now(),scriptHash:args.scriptHash,elements:elements,labels:elements.map(label),rects:elements.map(rect),states:elements.map(controlState),pageStart:offset,pageEnd:end};
   var readable=visibleText(),text=readable.text;
   reply({token:token,viewport:{width:innerWidth,height:innerHeight},text:text.slice(0,32000),textMethod:readable.method,textScanTruncated:readable.scanTruncated,textTruncated:text.length>32000,totalVisible:all.length,scanTruncated:all.length>10000,offset:offset,nextOffset:end<elements.length?end:null,scrollContexts:scrollContexts(),controls:elements.slice(offset,end).map(function(e,j){var i=offset+j,r=rect(e),hit=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,r.x+r.width/2)),Math.max(0,Math.min(innerHeight-1,r.y+r.height/2)));return {id:i,tag:e.tagName,role:e.getAttribute('role'),label:label(e),title:e.getAttribute('title'),ariaLabel:e.getAttribute('aria-label'),type:e.getAttribute('type'),disabled:!!e.disabled||e.getAttribute('aria-disabled')==='true',value:e.type==='password'?undefined:e.value,checked:e.checked,className:typeof e.className==='string'?e.className:'',rect:r,unobscured:hit===e||e.contains(hit),icons:Array.from(e.querySelectorAll('img')).map(function(img){return img.src;}).slice(0,4)};})});
  }else if(args.operation==='trigger'){
   fresh();window.__cs2mcpUI=null;
   var triggerArgs=JSON.parse(args.uiTriggerArguments);
   if(!Array.isArray(triggerArgs))throw Error('Invalid trigger arguments');
   dispatchAttempted=true;engine.trigger.apply(engine,[args.uiTriggerPath].concat(triggerArgs));
   reply({dispatched:true,path:args.uiTriggerPath,verification:'Read bindings, entity state and screenshot; dispatch is not proof of success'});
  }else if(args.operation==='action'){
   var s=fresh(),i=Number(args.id);
   if(!Number.isInteger(i)||i<s.pageStart||i>=s.pageEnd)throw Error('UNOBSERVED_CONTROL: snapshot the page containing this control');
   var e=s.elements[i];
   if(!e||!e.isConnected||!visible(e)||label(e)!==s.labels[i])throw Error('CONTROL_CHANGED: take a fresh snapshot');
   var r=rect(e),old=s.rects[i];
   if(Math.abs(r.x-old.x)>2||Math.abs(r.y-old.y)>2||Math.abs(r.width-old.width)>2||Math.abs(r.height-old.height)>2)throw Error('CONTROL_MOVED: take a fresh snapshot');
   if(e.disabled||e.getAttribute('aria-disabled')==='true')throw Error('CONTROL_DISABLED');
   if(controlState(e)!==s.states[i])throw Error('CONTROL_STATE_CHANGED: take a fresh snapshot');
   var hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   if(hit!==e&&!e.contains(hit))throw Error('CONTROL_OBSCURED');
   window.__cs2mcpUI=null;
   if(args.action==='click'){dispatchAttempted=true;if(typeof e.click==='function')e.click();else e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));}
   else if(args.action==='hover'){
    dispatchAttempted=true;
    e.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
    e.dispatchEvent(new MouseEvent('mouseenter',{bubbles:false,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
   }else if(args.action==='fill'){
    if(!/^(INPUT|TEXTAREA)$/.test(e.tagName)||(e.tagName==='INPUT'&&!/^(text|search|number)$/.test(e.type))||e.readOnly)throw Error('UNSUPPORTED_TEXT_FIELD');
    dispatchAttempted=true;e.focus();var proto=e.tagName==='INPUT'?HTMLInputElement.prototype:HTMLTextAreaElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(e,args.text||'');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
   }else if(args.action==='scroll'){
    var delta=Number(args.delta);
    if(!Number.isFinite(delta)||Math.abs(delta)>1200)throw Error('Invalid scroll delta');
    var target=e;while(target&&!(typeof target.scrollHeight==='number'&&typeof target.clientHeight==='number'&&target.scrollHeight>target.clientHeight))target=target.parentElement;
    if(target){dispatchAttempted=true;target.scrollTop+=delta;}
    else {var wheel=new Event('wheel',{bubbles:true,cancelable:true});wheel.deltaY=delta;wheel.deltaX=0;wheel.deltaMode=0;wheel.clientX=r.x+r.width/2;wheel.clientY=r.y+r.height/2;dispatchAttempted=true;e.dispatchEvent(wheel);}
   }else throw Error('UNSUPPORTED_UI_ACTION');
   reply({dispatched:true,action:args.action,controlId:i,label:s.labels[i],verification:'Reobserve, read state and screenshot; dispatch is not proof of success'});
  }else throw Error('UNSUPPORTED_UI_OPERATION');
 }catch(error){reject(error);}
}
try {
 if(args.operation==='snapshot')perform();
 else if(Date.now()>Number(args.deadlineMilliseconds))reject('UI_REQUEST_EXPIRED');
 else {
  var check=engine.call('CS2MCP_UI_CheckContext',requestId);
  if(!check||typeof check.then!=='function')throw Error('NATIVE_CONTEXT_CHECK_UNAVAILABLE');
  check.then(function(raw){
   try {var gate=typeof raw==='string'?JSON.parse(raw):raw;if(!gate||gate.allowed!==true){reject(gate&&gate.error||'NATIVE_CONTEXT_REJECTED');return;}perform();}
   catch(error){reject(error);}
  }).catch(function(error){reject(error);});
 }
}catch(error){reject(error);}
