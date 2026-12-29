(()=>{const C={k:'#1b1f3b',w:'#eef2ff',b:'#38d1ff',g:'#8b93b8',y:'#ffcc33',r:'#e0475b'};
const draw=(id,rows)=>{const el=document.getElementById(id);if(el)el.innerHTML='<svg viewBox="0 0 12 '+rows.length+'" width="100%" shape-rendering="crispEdges">'+rows.map((r,y)=>[...r].map((c,x)=>C[c]?`<rect x="${x}" y="${y}" width="1" height="1" fill="${C[c]}"/>`:'').join('')).join('')+'</svg>'};
draw('robot',['.....yy.....','..kkkkkkkk..','..kwwwwwwk..','..kwkkkkwk..','..kwkbbkwk..','..kwkkkkwk..','..kkkkkkkk..','.kkggggggkk.','.k.gggggg.k.','...kk..kk...','..kkk..kkk..']);
draw('gift',['..kk....kk..','.kyyk..kyyk.','.kyyykkyyyk.','kkkkkyykkkkk','krrrryyrrrrk','kkkkkyykkkkk','.krrryyrrrk.','.krrryyrrrk.','.krrryyrrrk.','.krrryyrrrk.','.kkkkkkkkkk.'])})();
