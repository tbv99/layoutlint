// Shared by the offline demo and the extension's isolated world.
globalThis.layoutLint = function(root=document.body, {panel=true}={}) {
  if(panel) globalThis.closeLayoutLint?.();
  const results=[], groups=new Map(), W=document.documentElement.clientWidth;
  const style=e=>getComputedStyle(e);
  function path(el){
    const parts=[];
    for(let e=el;e&&e!==document.body;e=e.parentElement){
      if(e.id && document.querySelectorAll('#'+CSS.escape(e.id)).length===1){parts.unshift('#'+CSS.escape(e.id));break;}
      parts.unshift(e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')');
    }
    return parts.join(' > ');
  }
  function background(el){
    for(let e=el;e;e=e.parentElement){
      const s=style(e), c=culori.parse(s.backgroundColor);
      if(s.backgroundImage!=='none'||!c)return null;
      if(c.alpha===0)continue;
      return (c.alpha??1)===1?c:null;
    }
    return null;
  }
  const nodes=root.querySelectorAll('*');
  for(const el of [...nodes].slice(0,5000)){
    if(!(el instanceof HTMLElement))continue;
    const s=style(el), r=el.getBoundingClientRect(), size=parseFloat(s.fontSize);
    if(!r.width||!r.height||s.visibility!=='visible'||s.opacity==='0')continue;
    const add=(type,detail)=>results.push({type,detail,el});
    if(r.right>W+1 && r.left<W && el.parentElement.getBoundingClientRect().right<=W+1)
      add('Viewport',`Extends ${Math.ceil(r.right-W)}px past right edge. Check max-width and wrapping.`);
    if(r.left < -1 && r.right>0 && el.parentElement.getBoundingClientRect().left>=-1)
      add('Viewport',`Extends ${Math.ceil(-r.left)}px past left edge. Check negative margins.`);
    if(el.matches('button,a[href],input:not([type=hidden]),[role=button]') && Math.min(r.width,r.height)<24)
      add('Target',`${Math.round(r.width)} × ${Math.round(r.height)}px. Review spacing or enlarge to 24 × 24px.`);
    const text=[...el.childNodes].filter(n=>n.nodeType===3&&n.data.trim());
    if(!text.length)continue;
    if(el.scrollWidth>el.clientWidth+1 && ['hidden','clip'].includes(s.overflowX))
      add('Clipping',`${el.scrollWidth-el.clientWidth}px hidden. Check truncation or allow wrapping.`);
    const lang=(el.closest('[lang]')?.lang||'').toLowerCase().split('-')[0];
    const simple=text.length===1 && !el.children.length && text[0].length<=500;
    const tightHindi=simple && lang==='hi' && /[\u0900-\u097f]/.test(text[0].data) && parseFloat(s.lineHeight)<size;
    if(!tightHindi && el.scrollHeight>el.clientHeight+1 && ['hidden','clip'].includes(s.overflowY))
      add('Clipping',`${el.scrollHeight-el.clientHeight}px hidden vertically. Review height and line clamp.`);
    const fg=culori.parse(s.color), bg=background(el);
    if(bg && fg && (fg.alpha??1)>0){
      // Composite the text over a known solid surface in sRGB.
      const alpha=fg.alpha??1, ink=culori.rgb(fg), paper=culori.rgb(bg);
      const visible={mode:'rgb'};
      for(const c of ['r','g','b'])visible[c]=alpha*ink[c]+(1-alpha)*paper[c];
      const ratio=culori.wcagContrast(visible,paper), min=size>=24||(size>=18.667&&+s.fontWeight>=700)?3:4.5;
      if(ratio<min)add('Contrast',`${ratio.toFixed(2)}:1 vs ${min}:1. Adjust text or background color.`);
    }
    // Only inspect short, single-node samples. Never infer a locale from a name.
    if(simple){
      const n=text[0], value=n.data;
      const range=document.createRange();
      function point(i,len=1){
        range.setStart(n,i);range.setEnd(n,i+len);return range.getBoundingClientRect();
      }
      function wraps(i,j){return i>=0 && j<value.length && point(j).top>point(i).top+2;}
      if(['ar','he'].includes(lang) && s.direction!=='rtl' && /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(value))
        add('RTL direction',`${lang}: leading RTL text uses LTR layout. Check dir="rtl" or dir="auto".`);
      if(lang==='fr' && /\p{L}[ \t]*[;!?]/u.test(value))
        add('French spacing','Review narrow non-breaking space before ; ! ? for France-style typography.');
      if(lang==='de' && /\p{L}{16,}/u.test(value) && el.clientWidth && el.scrollWidth>el.clientWidth+1)
        add('German compound','Long word exceeds its container. Review hyphens: auto or overflow-wrap.');
      if(tightHindi && ['hidden','clip'].includes(s.overflowY))
        add('Devanagari leading','Tight clipped line box may obscure marks. Review line-height.');
      if(lang==='en' && el.matches('h1,h2,h3,h4,p')){
        const last=/\S+\s*$/.exec(value);
        if(last && value.trim().split(/\s+/).length>=3 && wraps(value.slice(0,last.index).trimEnd().length-1,last.index))
          add('English orphan','Final word starts a new line. Review text-wrap: balance.');
      }
      if(['ja','zh'].includes(lang)){
        for(const m of value.matchAll(/[、。，．！？：；」』）】《（「『【]/gu)){
          const i=m.index, open='《（「『【'.includes(m[0]);
          if(open?wraps(i,i+1):wraps(i-1,i)){
            add('CJK punctuation',`${lang}: punctuation at a restricted line edge. Review line-break: strict.`);break;
          }
        }
      }
      if(lang==='th' && /[ก-๙]/.test(value) && typeof Intl.Segmenter==='function'){
        const words=new Intl.Segmenter('th',{granularity:'word'}).segment(value);
        for(const word of words){
          if(word.isWordLike && wraps(word.index,word.index+word.segment.length-1)){
            add('Thai word break','A dictionary segment spans lines. Check break-all and container width.');break;
          }
        }
      }
    }
    if(el.matches('h1,h2,h3,h4,p') && text.length===1 && !el.children.length){
      const n=text[0], end=n.data.trimEnd().length;
      if(/[가-힣]$/.test(n.data.trimEnd()) && end>1){
        const range=document.createRange();
        function y(i){range.setStart(n,i);range.setEnd(n,i+1);return range.getBoundingClientRect().top;}
        let prev=end-2;while(prev>=0&&/\s/.test(n.data[prev]))prev--;
        if(prev>=0&&y(end-1)>y(prev)+2)add('Hangul orphan','One Korean syllable on final line. Try text-wrap: balance or adjust width.');
      }
    }
    if(el.matches('p,li,button,h2,h3')){
      const key=el.parentElement;
      if(!groups.has(key))groups.set(key,{});
      (groups.get(key)[el.localName]??=[]).push({el,x:Math.round(r.left),y:r.top});
    }
  }
  for(const group of groups.values())for(const row of Object.values(group)){
    if(row.length<3||new Set(row.map(a=>a.y)).size!==row.length)continue;
    const counts=new Map();for(const a of row)counts.set(a.x,(counts.get(a.x)||0)+1);
    const [base,num]=[...counts].sort((a,b)=>b[1]-a[1])[0];
    if(num<=row.length/2)continue;
    for(const {el,x} of row)if(Math.abs(x-base)>1&&Math.abs(x-base)<=12)
      results.push({el,type:'Alignment',detail:`${x-base}px from sibling left edge. Review margin or padding.`});
  }
  const items=results.slice(0,100);
  const findings=items.map(({el,type,detail})=>({type,detail,selector:path(el)}));
  if(!panel)return findings;
  const host=document.createElement('div');document.body.append(host);
  const shadow=host.attachShadow({mode:'closed'});
  shadow.innerHTML=`<style>:host{all:initial}aside{position:fixed;z-index:2147483647;right:14px;top:14px;width:min(350px,calc(100vw - 28px));max-height:88vh;overflow:auto;background:#182423;color:#fff;border-radius:16px;box-shadow:0 12px 40px #0003;font:14px/1.5 system-ui}header{position:sticky;top:0;padding:18px;background:#182423}b{font-size:19px}button,textarea{font:inherit;cursor:pointer;border:0;border-radius:8px;padding:10px;background:#b7f8bc;color:#162922;width:100%;box-sizing:border-box}button.item{text-align:left;background:#233332;color:#edf4f2;margin-bottom:3px;padding:12px 18px}button.item:hover{background:#374e49}strong{display:block;color:#b7f8bc}small{display:block;margin:6px 0 14px;color:#ccd5d4}#close{float:right;width:34px;padding:4px;background:#364743;color:white}i{position:fixed;pointer-events:none;outline:3px solid #ff5834;z-index:2147483646}</style><aside><header><button id="close" aria-label="Close">×</button><b>LayoutLint</b><small></small><button id="copy">Copy AI repair prompt</button><button id="json" style="margin-top:6px;background:#364743;color:white">Save JSON report</button></header><section></section></aside><i hidden></i>`;
  const $=q=>shadow.querySelector(q), mark=$('i');
  let selected;
  function locate(){if(!selected)return;const r=selected.getBoundingClientRect();for(const k of ['left','top','width','height'])mark.style[k]=r[k]+'px';mark.hidden=false;}
  const close=()=>{host.remove();removeEventListener('scroll',locate,true);removeEventListener('resize',locate);};
  globalThis.closeLayoutLint=close;$('#close').onclick=close;
  addEventListener('scroll',locate,true);addEventListener('resize',locate);
  $('small').textContent=`${results.length} findings · ${W}px · review manually${nodes.length>5000?' · first 5000 elements':''}${results.length>100?' · showing 100':''}`;
  for(const item of items){
    const btn=document.createElement('button'), label=document.createElement('strong');
    btn.className='item';label.textContent=item.type;btn.append(label,item.detail);
    btn.onclick=()=>{selected=item.el;selected.scrollIntoView({block:'center',inline:'nearest'});locate();};$('section').append(btn);
  }
  const prompt=`Review these heuristic findings at ${W}px. Verify intent before changing CSS. Keep the visual identity and test mobile and desktop.\n`+findings.map(a=>`${a.selector} | ${a.type}: ${a.detail}`).join('\n');
  $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(prompt);$('#copy').textContent='Copied';}catch{const t=document.createElement('textarea');t.value=prompt;$('header').append(t);t.select();}};
  $('#json').onclick=()=>{
    const report={version:'0.3.0',viewport:W,scanned:Math.min(nodes.length,5000),limited:nodes.length>5000,total:results.length,findings};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    link.download='layoutlint.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  };
  return findings;
};
