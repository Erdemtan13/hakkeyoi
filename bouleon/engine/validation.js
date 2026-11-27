function validate(matches,ids,known=new Set()){const ok=[],errors=[],seen=new Set(known);
 for(const m of matches){let e=null;
  if(!m.id)e='missing match id';else if(seen.has(m.id))e='duplicate match id';
  else if(!m.a||!m.b)e='missing athlete id';else if(!ids.has(m.a)||!ids.has(m.b))e='unknown athlete reference';
  else if(m.a===m.b)e='athlete plays themselves';else if(!/^\d{4}-\d\d-\d\d$/.test(m.d)||isNaN(Date.parse(m.d)))e='invalid date';
  else if(!Number.isInteger(m.sa)||!Number.isInteger(m.sb)||m.sa<0||m.sb<0||m.sa===m.sb)e='invalid score';
  if(e)errors.push(`${m.id||'(no id)'}: ${e}`);else{seen.add(m.id);ok.push(m)}}
 return{ok,errors}}
module.exports={validate};
