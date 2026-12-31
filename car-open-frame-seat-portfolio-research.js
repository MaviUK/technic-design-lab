/* Research only: exact stock port seat cover search. No structural, geometric, source, CAD or physical acceptance. */
(function(root){const create=function createOpenFrameSeatPlanner() {
  'use strict';
  const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const assert=(x,m)=>{if(!x)throw Error(m)};
  const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
  const cardinal=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isInteger)&&a.reduce((n,x)=>n+Math.abs(x),0)===1;
  const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
  const eq=(a,b)=>a.every((x,i)=>x===b[i]);
  const add=(a,b)=>a.map((x,i)=>x+b[i]||0);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]||0);
  const key=a=>JSON.stringify(a);
  const flags=()=>({physicalFitCertified:false,independentCADAccepted:false,sourceRoleAccepted:false,connectedAssemblyAccepted:false,releaseEligible:false});
  function normalizedSeats(raw){
    assert(Array.isArray(raw)&&raw.length>=1&&raw.length<=24,'Required seat count must be 1–24');
    const ids=new Set(),positions=new Set();
    return raw.map(s=>{assert(typeof s.id==='string'&&s.id.length&&s.id.length<=120&&!ids.has(s.id),'Duplicate or invalid requirement ID');assert(point(s.center)&&cardinal(s.axis)&&typeof s.type==='string'&&s.type.length&&Number.isFinite(s.depth)&&s.depth>0,'Unsupported seat geometry');
      const k=key([s.center,s.axis,s.type,s.depth]);assert(!positions.has(k),'Coincident required ports are ambiguous; inspect the original mate graph');positions.add(k);ids.add(s.id);return {id:s.id,center:[...s.center],axis:[...s.axis],type:s.type,depth:s.depth}});
  }
  function samePort(a,b){return eq(a.center,b.center)&&eq(a.axis,b.axis)&&a.type===b.type&&a.depth===b.depth;}
  function enumerate({seats:raw,stock,providePorts,fits=()=>true,maxOptions=20000}){
    const seats=normalizedSeats(raw);assert(Array.isArray(stock)&&stock.length&&stock.length<=64&&new Set(stock).size===stock.length&&stock.every(x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x)),'Invalid stock portfolio');assert(typeof providePorts==='function'&&typeof fits==='function'&&Number.isInteger(maxOptions)&&maxOptions>=1&&maxOptions<=100000,'Invalid portfolio bound');
    const options=new Map();let anchors=0;
    for(const part of stock)for(const axis of dirs)for(const along of dirs){
      if(dot(axis,along)!==0)continue;
      const model=providePorts(part,[...axis],[...along]);assert(Array.isArray(model)&&model.length<=64&&model.every(p=>point(p.center)&&cardinal(p.axis)&&typeof p.type==='string'&&Number.isFinite(p.depth)&&p.depth>0),'Port provider must return exact oriented stock port metadata');
      for(const s of seats)for(const p of model){
        if(!eq(s.axis,p.axis)||s.type!==p.type||s.depth!==p.depth)continue;
        anchors++;
        const position=sub(s.center,p.center),k=key([part,position,axis,along]);
        if(options.has(k))continue;
        const ports=model.map(q=>({...q,center:add(q.center,position)})),matches=[];
        let ambiguous=false;
        for(const[si,req]of seats.entries()){
          const pi=ports.flatMap((q,i)=>samePort(req,q)?[i]:[]);
          if(pi.length>1){ambiguous=true;break;}
          if(pi.length===1)matches.push({seat:si,id:req.id,port:pi[0]});
        }
        if(ambiguous||!matches.length||new Set(matches.map(x=>x.port)).size!==matches.length)continue;
        const placement={part,position,axis:[...axis],along:[...along]};
        if(!fits(placement,ports,matches.map(x=>seats[x.seat])))continue;
        if(options.size>=maxOptions)throw Error('Exact seat portfolio cap exceeded; narrow stock or fit bounds instead of silently dropping choices');
        options.set(k,{key:k,placement,portCount:ports.length,matches,mask:matches.reduce((v,x)=>v|(1<<x.seat),0)});
      }
    }
    const rows=[...options.values()].sort((a,b)=>b.matches.length-a.matches.length||a.portCount-b.portCount||a.key.localeCompare(b.key));
    return {schema:'exact-seat-portfolio-v1',seats,options:rows,anchors,scope:'Exact provided port centre, orientation, type and depth only. Original mate retention, geometry, connectivity, source visibility and assembly access require separate validation.',...flags()};
  }
  function search(portfolio,{pairAllowed=()=>true,maxRails=4,maxNodes=16000,maxResults=128}={}){
    assert(portfolio?.schema==='exact-seat-portfolio-v1','Use an exact-seat portfolio');
    const seats=normalizedSeats(portfolio.seats),all=(1<<seats.length)-1,options=portfolio.options;
    assert(Array.isArray(options)&&options.every(o=>Number.isInteger(o.mask)&&o.mask>0&&(o.mask&all)===o.mask&&Array.isArray(o.matches)&&new Set(o.matches.map(m=>m.seat)).size===o.matches.length&&o.matches.every(m=>Number.isInteger(m.seat)&&m.seat>=0&&m.seat<seats.length&&m.id===seats[m.seat].id)&&o.mask===o.matches.reduce((m,q)=>m|(1<<q.seat),0)),'Malformed exact seat coverage');
    assert(typeof pairAllowed==='function'&&Number.isInteger(maxRails)&&maxRails>=1&&maxRails<=12&&Number.isInteger(maxNodes)&&maxNodes>=1&&maxNodes<=1000000&&Number.isInteger(maxResults)&&maxResults>=1&&maxResults<=4096,'Invalid search bounds');
    const bySeat=seats.map((_,i)=>options.filter(o=>o.mask&(1<<i))),out=[],seen=new Set();let nodes=0,complete=true;
    function walk(mask,picked){
      if(nodes>=maxNodes||out.length>=maxResults){complete=false;return;}
      nodes++;
      if(mask===all){const signature=picked.map(x=>x.key).sort().join('|');if(!seen.has(signature)){seen.add(signature);out.push({placements:picked.map(x=>x.placement),coverage:picked.flatMap(x=>x.matches.map(m=>m.id)),options:picked.map(x=>x.key)});}return;}
      if(picked.length===maxRails)return;
      let best=null;
      for(let i=0;i<seats.length;i++)if(!(mask&(1<<i))){
        const choices=bySeat[i].filter(o=>!(o.mask&mask)&&picked.every(p=>pairAllowed(p.placement,o.placement)));
        if(!choices.length)return;
        if(best===null||choices.length<best.length)best=choices;
      }
      for(const o of best){walk(mask|o.mask,picked.concat(o));if(!complete)return;}
    }
    walk(0,[]);
    return {schema:'exact-seat-cover-search-v1',results:out,nodes,searchComplete:complete,requiredSeats:seats.length,scope:'Bounded geometric port-cover proposals only; no model is accepted by this search.',...flags()};
  }
  return Object.freeze({enumerate,search});
};const api=create();if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicOpenFrameSeatPlannerResearch=api;})(typeof globalThis==='object'?globalThis:this);
