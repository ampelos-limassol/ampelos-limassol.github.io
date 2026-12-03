(function(){
  var doc=document, root=doc.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- language (EN / EL) ---------- */
  var EL=window.AMPELOS_EL||{};
  var nodes=[].slice.call(doc.querySelectorAll('[data-i18n]'));
  nodes.forEach(function(n){n.setAttribute('data-en',n.innerHTML)});
  var attrNodes=[].slice.call(doc.querySelectorAll('[data-i18n-attr]'));
  attrNodes.forEach(function(n){
    n.getAttribute('data-i18n-attr').split('|').forEach(function(p){
      var a=p.split(':')[0]; n.setAttribute('data-en-'+a,n.getAttribute(a)||'');
    });
  });
  /* ---------- days until opening (April 12) ---------- */
  function countDays(){
    var now=new Date(), today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    var open=new Date(now.getFullYear(),3,5); if(open<today)open=new Date(now.getFullYear()+1,3,5);
    var n=Math.round((open-today)/864e5);
    [].forEach.call(doc.querySelectorAll('.cd-n'),function(b){b.textContent=n});
  }
  var titleEn=doc.title;
  function setLang(l,save){
    root.lang=l==='el'?'el':'en';
    nodes.forEach(function(n){
      var k=n.getAttribute('data-i18n');
      n.innerHTML=(l==='el'&&EL[k])?EL[k]:n.getAttribute('data-en');
    });
    attrNodes.forEach(function(n){
      n.getAttribute('data-i18n-attr').split('|').forEach(function(p){
        var s=p.split(':'),a=s[0],k=s[1];
        n.setAttribute(a,(l==='el'&&EL[k])?EL[k]:n.getAttribute('data-en-'+a));
      });
    });
    var tk=doc.body.getAttribute('data-title-key');
    doc.title=(l==='el'&&tk&&EL[tk])?EL[tk]:titleEn;
    [].forEach.call(doc.querySelectorAll('.lang button'),function(b){
      b.setAttribute('aria-pressed',String(b.getAttribute('data-lang')===l));
    });
    if(save){try{localStorage.setItem('ampelos-lang',l)}catch(e){}}
    countDays();
  }
  [].forEach.call(doc.querySelectorAll('.lang button'),function(b){
    b.addEventListener('click',function(){setLang(b.getAttribute('data-lang'),true)});
  });

  /* ---------- full-screen menu ---------- */
  var burger=doc.querySelector('.burger'), overlay=doc.getElementById('overlay');
  function setMenu(open){
    overlay.classList.toggle('open',open);
    burger.setAttribute('aria-expanded',String(open));
    overlay.setAttribute('aria-hidden',String(!open));
    [].forEach.call(overlay.querySelectorAll('a,button'),function(c){c.tabIndex=open?0:-1});
    doc.body.style.overflow=open?'hidden':'';
  }
  if(burger&&overlay){
    setMenu(false);
    burger.addEventListener('click',function(){setMenu(!overlay.classList.contains('open'))});
    var bl=doc.querySelector('.burger-label');if(bl)bl.addEventListener('click',function(){burger.click()});
    doc.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&overlay.classList.contains('open')){setMenu(false);burger.focus()}
    });
    [].forEach.call(overlay.querySelectorAll('a'),function(a){a.addEventListener('click',function(){setMenu(false)})});
  }

  /* ---------- reveal ---------- */
  var rv=[].slice.call(doc.querySelectorAll('.rv'));
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
    },{threshold:.1,rootMargin:'0px 0px -5% 0px'});
    /* illustrations replay every time the block scrolls into view */
    var io2=new IntersectionObserver(function(es){
      es.forEach(function(e){e.target.classList.toggle('in',e.isIntersecting)});
    },{threshold:.15});
    rv.forEach(function(n){(n.hasAttribute('data-replay')?io2:io).observe(n)});
  }else{rv.forEach(function(n){n.classList.add('in')})}

  /* ---------- parallax: the photo drifts while the words stay still ---------- */
  var par=[].slice.call(doc.querySelectorAll('[data-parallax]'));
  if(par.length&&!reduce){
    var tick=false;
    var upd=function(){
      tick=false;
      par.forEach(function(n){
        var r=n.getBoundingClientRect(), vh=window.innerHeight;
        if(r.bottom<-200||r.top>vh+200)return;
        var off=(r.top+r.height/2-vh/2);
        var f=parseFloat(n.getAttribute('data-parallax'));if(isNaN(f))f=.38;n.style.translate='0 '+(off*f).toFixed(1)+'px';
      });
    };
    window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
    window.addEventListener('resize',upd);
    upd();
  }

  /* ---------- hero dims a little as the paper sheet slides over it ---------- */
  var heroImg=doc.querySelector('.hero>img');
  if(heroImg&&!reduce&&!window.matchMedia('(max-width:760px)').matches){
    var ht=false;
    window.addEventListener('scroll',function(){
      if(ht)return; ht=true;
      requestAnimationFrame(function(){
        ht=false;
        heroImg.style.setProperty('--dim',Math.min(1,Math.max(0,window.scrollY/window.innerHeight)).toFixed(3));
      });
    },{passive:true});
  }

  /* ---------- menu book: scroll scrubs a frame sequence, text appears on the pages ---------- */
  var bk=doc.querySelector('.bk'), cv=bk&&bk.querySelector('canvas');
  if(bk&&cv){
    var N=76, imgs=[], ctx=cv.getContext('2d'), shown=-1, target=0, cur=0, raf=0, loaded=0;
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    var mobile=window.matchMedia('(max-width:1000px),(max-aspect-ratio:5/4)');
    var okImg=function(im){return im&&im.complete&&im.naturalWidth};
    var nearest=function(i){
      for(var d=0;d<N;d++){var a=imgs[i-d],b=imgs[i+d];if(okImg(a))return a;if(okImg(b))return b}
      return null;
    };
    /* draws a blend of two neighbouring frames, so slow scrolling stays smooth instead of stepping */
    var draw=function(f){
      f=Math.max(0,Math.min(N-1,f));
      var i0=Math.floor(f), i1=Math.min(N-1,i0+1), a=f-i0;
      var A=okImg(imgs[i0])?imgs[i0]:nearest(i0);
      if(!A)return;
      if(f===shown)return; shown=f;
      ctx.globalAlpha=1; ctx.drawImage(A,0,0,cv.width,cv.height);
      if(a>.03&&okImg(imgs[i1])){ctx.globalAlpha=a;ctx.drawImage(imgs[i1],0,0,cv.width,cv.height);ctx.globalAlpha=1}
    };
    var calc=function(){
      var r=bk.getBoundingClientRect(), span=bk.offsetHeight-window.innerHeight;
      var p=span>0?Math.min(1,Math.max(0,-r.top/span)):0;
      target=Math.min(1,Math.max(0,(p-.04)/.64));
      bk.classList.toggle('moved',target>.02);
    };
    var step=function(){
      raf=0;
      cur+=(target-cur)*.25; if(Math.abs(target-cur)<.002)cur=target;
      draw(cur*(N-1));
      bk.classList.toggle('open',cur>=.97);
      if(cur!==target)raf=requestAnimationFrame(step);
    };
    var onScroll=function(){calc();if(!raf)raf=requestAnimationFrame(step)};
    var started=false, seen=false;
    var start=function(){
      seen=true;
      if(mobile.matches){bk.classList.add('open');return}
      if(started)return; started=true;
      bk.classList.remove('open');
      /* load the first and last frame at once, then the rest a few at a time */
      var q=[0,N-1],act=0,k;
      for(k=1;k<N-1;k++)q.push(k);
      var pump=function(){
        while(act<4&&q.length){
          (function(i){
            act++;
            var im=new Image();
            im.onload=im.onerror=function(){
              act--;loaded++;shown=-1;
              if(reduce){if(i===N-1)draw(N-1)}else if(i===0||i===N-1||loaded===N)onScroll();
              pump();
            };
            im.src='video/f/'+String(i+1).padStart(3,'0')+'.webp';
            imgs[i]=im;
          })(q.shift());
        }
      };
      pump();
      if(reduce){target=cur=1;bk.classList.add('open');return}
      window.addEventListener('scroll',onScroll,{passive:true});
      window.addEventListener('resize',onScroll);
      onScroll();
    };
    if('IntersectionObserver' in window){
      var so=new IntersectionObserver(function(es){if(es[0].isIntersecting){so.disconnect();start()}},{rootMargin:'1200px 0px'});
      so.observe(bk);
    }else start();
    /* window resized from phone width to desktop: start the frame sequence then */
    var onMq=function(){if(!mobile.matches&&seen&&!started)start()};
    if(mobile.addEventListener)mobile.addEventListener('change',onMq);else if(mobile.addListener)mobile.addListener(onMq);
  }

  /* ---------- booking form (demo: nothing is sent) ---------- */
  var form=doc.getElementById('book-form');
  if(form){
    var date=form.elements.date;
    var now=new Date(), y=now.getFullYear();
    var open=new Date(y,3,5); if(open<new Date(now.getFullYear(),now.getMonth(),now.getDate()))open=new Date(y+1,3,5);
    var iso=function(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
    date.min=iso(open);
    var check=function(f){var ok=f.checkValidity(),box=f.closest('.field');if(box)box.classList.toggle('bad',!ok);return ok};
    [].forEach.call(form.querySelectorAll('input,select'),function(f){
      f.addEventListener('blur',function(){check(f)});
      f.addEventListener('input',function(){var b=f.closest('.field');if(b&&b.classList.contains('bad')&&f.checkValidity())b.classList.remove('bad')});
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(form.elements.website&&form.elements.website.value)return; /* spam trap: real visitors never fill this field */
      var good=true,first=null;
      [].forEach.call(form.querySelectorAll('input,select'),function(f){if(!check(f)){good=false;if(!first)first=f}});
      if(!good){first.focus();return}
      var done=doc.getElementById('book-done');
      doc.getElementById('done-name').textContent=form.elements.name.value.split(' ')[0];
      form.style.display='none';done.classList.add('show');done.focus();
    });
  }

  countDays();
  var saved=null;try{saved=localStorage.getItem('ampelos-lang')}catch(e){}
  if(saved==='el')setLang('el',false);
})();
