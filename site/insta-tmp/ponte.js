(async()=>{
  const destino='https://www.instagram.com';
  const nomes=(new URLSearchParams(location.search).get('f')||'').split(',').filter(x=>/^[a-z0-9-]+$/.test(x));
  document.title='ponte '+(window.opener?'com':'sem')+' janela de origem';
  for(let i=0;i<nomes.length;i++){
    try{
      const r=await fetch('/insta-tmp/'+nomes[i]+'.jpg',{cache:'no-store'});
      const buf=await r.arrayBuffer();
      if(window.opener)window.opener.postMessage({lilla:1,i,nome:nomes[i],status:r.status,buf},destino);
    }catch(e){if(window.opener)window.opener.postMessage({lilla:1,i,nome:nomes[i],erro:String(e)},destino);}
  }
  document.title+=' | '+nomes.length+' arquivos';
})();
