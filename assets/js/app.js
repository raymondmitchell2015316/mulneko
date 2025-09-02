/* Mulenco Interactivity & Animations (v2) */
const CONFIG = {
  leadWebhook: "", // e.g. "https://api.yourbot.example/lead"
  telegram: {
    botToken: "", // e.g. "123456:ABC..."
    chatId: ""    // e.g. "-1001234567890" (channel/group) or "123456789" (user)
  },
  sliderIntervalMs: 6000
};

// Menu toggle
const menuBtn = document.getElementById('menuBtn');
const navlinks = document.querySelector('.navlinks');
if (menuBtn) menuBtn.addEventListener('click', () => navlinks.classList.toggle('open'));

// Active link
(function(){
  const current = document.body.dataset.page || '';
  document.querySelectorAll('.navlinks a').forEach(a=>{
    const slug = a.dataset.slug || '';
    if (slug === current) a.classList.add('active');
  });
})();

// Toast
function toast(msg, ok=true){
  let t = document.createElement('div');
  t.textContent = msg;
  t.style.position='fixed';
  t.style.left='50%';
  t.style.bottom='24px';
  t.style.transform='translateX(-50%)';
  t.style.padding='12px 16px';
  t.style.border='1px solid #e2e8f0';
  t.style.borderRadius='10px';
  t.style.background= ok ? '#ffffff' : '#fee2e2';
  t.style.color= ok ? '#0b1220' : '#7f1d1d';
  t.style.boxShadow='0 10px 30px rgba(0,0,0,.10)';
  t.style.zIndex='1000';
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), 2600);
}

// Contact form -> webhook or Telegram
const contactForm = document.querySelector('#contactForm');
if (contactForm){
  contactForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(contactForm).entries());
    const payload = {
      source: "mulenco-site",
      time: new Date().toISOString(),
      ...data
    };
    let sent = false, err = null;

    // 1) Telegram if configured
    if (CONFIG.telegram.botToken && CONFIG.telegram.chatId){
      const text =
        `📩 *New Contact Lead*` +
        `\n• *Name:* ${data.name || "-"}` +
        `\n• *Email:* ${data.email || "-"}` +
        `\n• *Subject:* ${data.subject || "-"}` +
        `\n• *Message:* ${data.message || "-"}`;
      try{
        const tg = await fetch(`https://api.telegram.org/bot${CONFIG.telegram.botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: CONFIG.telegram.chatId, text, parse_mode: "Markdown" })
        });
        if (tg.ok) sent = true;
      }catch(e){ err = e; }
    }

    // 2) Fallback webhook
    if (!sent && CONFIG.leadWebhook){
      try{
        const res = await fetch(CONFIG.leadWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (res.ok) sent = true;
      }catch(e){ err = e; }
    }

    if (sent){
      toast('Thanks — your message was sent!');
      contactForm.reset();
    }else{
      console.error(err);
      toast('Could not send right now. Check bot/webhook config.', false);
    }
  });
}

// IntersectionObserver reveal
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  })
},{ threshold: .15 });
document.querySelectorAll('.reveal').forEach(el=> io.observe(el));

// Button shine span injection
document.querySelectorAll('.btn').forEach(b=>{
  const span=document.createElement('span'); span.className='shine'; b.appendChild(span);
});

// Tilt
document.querySelectorAll('.tilt').forEach(card=>{
  const strength = 8;
  card.addEventListener('mousemove', (e)=>{
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width/2;
    const cy = rect.top + rect.height/2;
    const dx = (e.clientX - cx) / (rect.width/2);
    const dy = (e.clientY - cy) / (rect.height/2);
    card.style.transform = `rotateY(${dx*strength}deg) rotateX(${ -dy*strength}deg)`;
  });
  card.addEventListener('mouseleave', ()=>{
    card.style.transform = 'rotateY(0) rotateX(0)';
  });
});

// --- Hero slider ---
(function(){
  const slider = document.querySelector('.slider');
  if(!slider) return;
  const slides = Array.from(slider.querySelectorAll('.slide'));
  const dotsWrap = slider.querySelector('.slider-dots');
  const prevBtn = slider.querySelector('[data-prev]');
  const nextBtn = slider.querySelector('[data-next]');

  let i = 0, timer = null;
  function go(n){
    slides[i].classList.remove('active');
    dotsWrap.children[i].classList.remove('active');
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('active');
    dotsWrap.children[i].classList.add('active');
  }
  function next(){ go(i+1) }
  function prev(){ go(i-1) }

  // build dots
  slides.forEach((_, idx)=>{
    const b = document.createElement('button');
    if (idx===0) b.classList.add('active');
    b.addEventListener('click', ()=>{ go(idx); restart() });
    dotsWrap.appendChild(b);
  });

  function start(){
    timer = setInterval(next, CONFIG.sliderIntervalMs);
  }
  function stop(){ if(timer){ clearInterval(timer); timer=null; } }
  function restart(){ stop(); start(); }

  // controls
  nextBtn.addEventListener('click', ()=>{ next(); restart(); });
  prevBtn.addEventListener('click', ()=>{ prev(); restart(); });

  // swipe support
  let sx=0, sy=0;
  slider.addEventListener('touchstart', (e)=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; stop(); }, {passive:true});
  slider.addEventListener('touchend', (e)=>{
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)){
      if (dx<0) next(); else prev();
    }
    start();
  }, {passive:true});

  start();
})();
