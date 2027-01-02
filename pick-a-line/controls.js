/* Hands and feet. Touch, keys, a controller (pad.js) and a phone across the room (phone.js) come in; steering, gas, brake and buttons go out.
   Two rules shape it: a thumb never has to look for anything, and nothing needs a third hand. */
"use strict";
const ICON={
  flame:'<path d="M12 2.500c.8 3.500 5 5.200 5 9.700a5 5 0 0 1-10 0c0-2.2 1-3.700 2.200-4.900.2 1.500.9 2.300 1.700 2.400C11.800 8 11 5 12 2.500zM5 18.500l14 3M19 18.500l-14 3"/>',
  wrench:'<path d="M5.5 18.5l7-7"/><path d="M12 9.2a4.5 4.5 0 0 1 6.2-5l-2.8 2.9 1.5 1.5 2.9-2.8a4.5 4.5 0 0 1-5 6.2"/>',
  log:'<path d="M6.300 8.300h12c1.600 0 2.900 1.900 2.900 4.200s-1.300 4.200-2.900 4.200h-12"/><ellipse cx="6.300" cy="12.500" rx="3" ry="4.200"/><path d="M6.300 11.100c.6 0 1 .6 1 1.400s-.4 1.400-1 1.400"/><path d="M14.200 8.300c.8 1.100 1.200 2.500 1.200 4.200s-.4 3.100-1.200 4.200"/>',
  rotor:'<path d="M12.9 4.6a8.1 8.1 0 1 0 6.9 8.9M11.6 9.9a2.7 2.7 0 1 0 0 5.4a2.7 2.7 0 0 0 0-5.4"/><path d="M14.2 2.9c3.7 1 6.3 3.6 7.1 7.2l-3.9 1.3c-.5-2.2-2-3.8-4.2-4.5z"/><path d="M7.2 8.6h.01M5.6 13h.01M8 17.4h.01M12.6 18.6h.01M16.3 15.9h.01" stroke-width="2.2"/>',helm:'<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8a8.4 8.4 0 0 0 0-16.8M12 9.7a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 0 0 0-4.6"/><path d="M9.8 12.5l-6 1.1M14.2 12.5l6 1.1M12 14.4v5.9"/>',rad:'<path d="M4.6 8.6h14.8v9.4H4.6zM8.3 8.6V18M12 8.6V18M15.7 8.6V18"/><path d="M3.6 6.4h16.8v2.2H3.6zM3.6 18h16.8v2.2H3.6zM14.6 6.2V4.1h3.2v2.1"/>',sawn:'<path d="M5.3 4.2l1.9 3h9.6l1.9-3M7.2 7.2C4.4 8.6 3.4 11.2 3.6 14.2c.2 2.5 1.3 4 3.4 4.4h10c2.1-.4 3.2-1.9 3.4-4.4.2-3-.8-5.6-3.6-7"/><path d="M7.9 9.9c-1.2 1.1-1.6 2.5-1.5 4.2.1 1.2.6 1.8 1.6 1.9h8c1-.1 1.5-.7 1.6-1.9.1-1.7-.3-3.1-1.5-4.2M7 18.6v2.2M12 18.6v2.2M17 18.6v2.2"/>',cog:'<path d="M10.3 5.7L10.4 2.9L13.6 2.9L13.7 5.7L15.3 6.4L17.3 4.5L19.5 6.7L17.6 8.7L18.3 10.3L21.1 10.4L21.1 13.6L18.3 13.7L17.6 15.3L19.5 17.3L17.3 19.5L15.3 17.6L13.7 18.3L13.6 21.1L10.4 21.1L10.3 18.3L8.7 17.6L6.7 19.5L4.5 17.3L6.4 15.3L5.7 13.7L2.9 13.6L2.9 10.4L5.7 10.3L6.4 8.7L4.5 6.7L6.7 4.5L8.7 6.4z"/><circle cx="12" cy="12" r="2.7"/>',boot:'<path d="M8.5 3.5h5.2v9.3l5 2.3c1 .5 1.6 1.4 1.6 2.6v2.8H5.6v-4.2c1.9-1.1 2.9-3 2.9-5.2z"/><path d="M5.6 17.6h14.7M10.8 7.4h2.9"/>',cab:'<path d="M4 19.5v-8l3.4-6.5h9.2l3.4 6.5v8z"/><path d="M4 11.5h16M12 5v6.5M7.5 15.5h3"/>',saw:'<path d="M3 14.5h6.5v5H3zM9.5 15.8h11.2l-1 2.6H9.5M4.5 14.5l1.8-4h3.4l1 4"/>',shovel:'<path d="M14.5 3.5l6 6M17.6 6.6l-8 8M11 12l3 3-3.6 4.6c-1.5 1.7-4.2 2-6.4 1.4-.6-2.2-.3-4.9 1.4-6.4z"/>',boards:'<path d="M4 8l12-3.5 4 2.5L8 10.6zM4 8v3l4 2.6v-3M20 7v3L8 13.6M4 14.5v3L8 20l12-3.5v-3"/>',gauge:'<path d="M4.5 17.5a8.5 8.5 0 1 1 15 0"/><path d="M12 13.5l3.4-4.2M7 13.5h1M16 13.5h1M12 7.5v1"/>',radio:'<path d="M7 9h10v11H7zM15 9V3.5M9.5 12h5M9.5 15h1.6M13 15h1.6M9.5 17.5h1.6M13 17.5h1.6"/>',moon:'<path d="M19 14.2A7.8 7.8 0 1 1 9.8 5a6.3 6.3 0 0 0 9.2 9.2z"/>',drop:'<path d="M12 3.6c3.3 4 5.4 7 5.4 9.9a5.4 5.4 0 0 1-10.8 0c0-2.9 2.1-5.9 5.4-9.9z"/>',bolt:'<path d="M13.4 3L6 13.2h5L10.4 21 18 10.6h-5.2z"/>',belt:'<circle cx="7" cy="8" r="2.6"/><circle cx="16.6" cy="14.8" r="3.8"/><path d="M8.4 5.8l10.7 6M5.3 10l8.4 7.6"/>',rails:'<path d="M8.2 3.5v17M15.8 3.5v17M8.2 6.4h7.6M8.2 12h7.6M8.2 17.6h7.6"/>',stand:'<path d="M3 6.5h18v3.4H3zM12 9.9v4M7.6 20.5l4.4-6.6 4.4 6.6M6 20.5h12M9.6 17.4h4.8"/>',tire:'<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3.6v5M12 15.4v5M3.6 12h5M15.4 12h5"/>',shaft:'<path d="M3.5 9.5v5M6 8v8M6 12h12M18 8v8M20.5 9.5v5"/>',temp:'<path d="M10 4.6a2 2 0 0 1 4 0v8.8a4 4 0 1 1-4 0z"/><path d="M12 9v7.4M16.6 6h2.4M16.6 9.4h2.4"/>',marker:'<path d="M12 20.5V10M8 20.5h8"/><path d="M12 3.5l5 3.2-5 3.3z" fill="currentColor"/>',crate:'<path d="M4 8.5h16v11H4zM4 8.5l2-4h12l2 4M10 8.5v3.4h4V8.5"/>',drumi:'<ellipse cx="12" cy="5.8" rx="6" ry="2.3"/><path d="M6 5.8v12.4c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3V5.8M6 10c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3M6 14.2c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3"/>',person:'<circle cx="12" cy="6.6" r="3"/><path d="M6 20.5v-3.6a6 6 0 0 1 12 0v3.6"/>',
  flip:'<path d="M5 12.5a7 7 0 1 0 2.3-5.2"/><path d="M6.6 3.4v4.4H11"/>',
  rear:'<path d="M6 4.5v4M18 4.5v4M12 6.5v9" opacity=".45"/><path d="M6 14.5v6M18 14.5v6M6 17.5h12"/><circle cx="12" cy="17.5" r="2.4" fill="currentColor"/>',
  front:'<path d="M6 15.5v4M18 15.5v4M12 8.5v9" opacity=".45"/><path d="M6 3.5v6M18 3.5v6M6 6.5h12"/><circle cx="12" cy="6.5" r="2.4" fill="currentColor"/>',
  up:'<path d="M6 14.5l6-6 6 6"/>',down:'<path d="M6 9.5l6 6 6-6"/>',
  four:'<path d="M6 3.8v5M18 3.8v5M6 15.2v5M18 15.2v5M6 6.3h12M6 17.7h12M12 6.3v11.4"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/>',
  range:'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l3.6-5.6"/>',
  hook:'<path d="M12 3.5v7.2a4.6 4.6 0 1 1-4.6 4.6"/><path d="M9.2 3.5h5.6"/>',
  in:'<path d="M12 4v10.5M7.2 10l4.8 4.8L16.8 10M5 20h14"/>',out:'<path d="M12 15.5V5M7.2 9.5L12 4.7l4.8 4.8M5 20h14"/>',
  lever:'<path d="M6 20.5h12M9.6 20.5L7.6 7.4M14.4 20.5l2-13.1"/><circle cx="7.3" cy="5.2" r="2.1"/><circle cx="16.7" cy="5.2" r="2.1"/>',
  garage:'<path d="M3.5 20V9.4L12 4l8.5 5.4V20"/><path d="M7 20v-7.6h10V20M7 15h10M7 17.5h10"/>',hitch:'<circle cx="12" cy="7.4" r="3.4"/><path d="M12 10.8v3.4M7 14.2h10M5 20h14M12 14.2V20"/>',
  camera:'<path d="M4 8.5h3.2L9 5.8h6l1.8 2.7H20v10H4z"/><circle cx="12" cy="13.2" r="3.2"/>',
  drone:'<circle cx="5.6" cy="6.4" r="2.7"/><circle cx="18.4" cy="6.4" r="2.7"/><circle cx="5.6" cy="17.6" r="2.7"/><circle cx="18.4" cy="17.6" r="2.7"/><path d="M7.6 8.4l2.6 2.4M16.4 8.4l-2.6 2.4M7.6 15.6l2.6-2.4M16.4 15.6l-2.6-2.4"/><rect x="9.6" y="9.8" width="4.8" height="4.4" rx=".6"/>',
  drop:'<path d="M12 3.2c3.6 4.3 6 7.4 6 10.6a6 6 0 0 1-12 0c0-3.2 2.4-6.3 6-10.6z"/><path d="M9.2 14.2a2.9 2.9 0 0 0 2.6 2.7"/>',
  truck:'<path d="M2.5 16.5v-5h10.5v-5h4.2l3 5h1.3v5h-1.6M14.6 16.5H9.4M4.4 16.5H2.5"/><circle cx="6.9" cy="17" r="2.4"/><circle cx="17.1" cy="17" r="2.4"/>',
  sliders:'<path d="M4 7.5h8M17 7.5h3M4 16.5h3M12 16.5h8"/><circle cx="14.5" cy="7.5" r="2.3"/><circle cx="9.5" cy="16.5" r="2.3"/>',
  pause:'<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>',
  morning:'<path d="M3 19.5h18M6.5 19.5a5.5 5.5 0 0 1 11 0M12 10V4M9.4 6.4L12 3.8l2.6 2.6M4.7 13.6l1.5.9M19.3 13.6l-1.5.9"/>',
  midday:'<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
  evening:'<path d="M3 19.5h18M6.5 19.5a5.5 5.5 0 0 1 11 0M12 4v6M9.4 7.6L12 10.2l2.6-2.6M4.7 13.6l1.5.9M19.3 13.6l-1.5.9"/>',
  night:'<path d="M19.4 14.3A7.9 7.9 0 1 1 9.7 4.6a6.4 6.4 0 0 0 9.7 9.7z"/><path d="M17.2 4.4v3.2M15.6 6h3.2"/>',
  dawn:'<path d="M3 19.5h18M6.5 19.5a5.5 5.5 0 0 1 11 0M12 10V4M9.4 6.4L12 3.8l2.6 2.6"/>',
  rain:'<path d="M7 14.5a3.6 3.6 0 0 1-.3-7.2 5.2 5.2 0 0 1 10 1.1 3.1 3.1 0 0 1-.4 6.1z"/><path d="M8 17.8l-1 2.7M12.4 17.8l-1 2.7M16.8 17.8l-1 2.7"/>',
  fog:'<path d="M7.4 12.4a3.4 3.4 0 0 1-.2-6.8 5 5 0 0 1 9.6 1.1 3 3 0 0 1 .3 5.7M4 16h16M7 19.6h10"/>',
  mist:'<path d="M7.6 11.6a4.4 4.4 0 0 1 8.8 0M12 3v1.8M4.9 6l1.3 1.2M19.1 6l-1.3 1.2M3.5 15h17M6 18.2h12M9 21.2h6"/>',
  after:'<path d="M12 3v1.8M5 6.2l1.2 1.2M19 6.2l-1.2 1.2M7.8 12.4a4.3 4.3 0 0 1 8.4 0M3.4 15.4h17.2M5.4 18.6c1.8-1 3.3-1 5 0s3.300 1 5 0 2.400-.8 3.200-.4M8.6 21.400h6.800"/>',
  shower:'<path d="M9.4 5.4a3.6 3.6 0 0 0-5 4.6M7.4 1.8v1M2.6 4.2l.8.6M1.6 9h1M8 16.6a3.3 3.3 0 0 1 0-6.6 4.9 4.9 0 0 1 9.4 1.1 2.8 2.8 0 0 1 .2 5.5M8.6 19l-.8 2.2M12.6 19l-.8 2.2M16.6 19l-.8 2.2"/>',
  smoke:'<path d="M6.5 20c-2.6-2.4 1.6-4 .2-6.8-1.3-2.6 1.6-3.6 1-6.2M12 20c-2.6-2.4 1.6-4.4.2-7.6-1.4-3.2 1.7-4.6 1-8.4M17.5 20c-2.6-2.4 1.6-4 .2-6.8-1.3-2.6 1.6-3.6 1-6.2"/>',
  snow:'<path d="M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8L4.6 16.2M9.8 4.9L12 7l2.2-2.1M9.8 19.1L12 17l2.2 2.1"/>',
  deep:'<path d="M3 18.5c2.4-2 4.6-2 7 0s4.6 2 7 0 2.8-1.4 4-1.2M12 3v11M7.2 5.8l9.6 5.4M16.8 5.8l-9.6 5.4"/>',
  mud:'<path d="M2.500 10.500h5l1.800 7.500h5.400l1.800-7.500h5M9 14.700h6M12 2.800c1.500 1.900 2.200 3 2.200 3.900a2.200 2.200 0 0 1-4.400 0c0-.9.700-2 2.200-3.900z"/>',
  flask:'<path d="M9 3.5h6M10.4 3.5v6.2L5.6 18a1.7 1.7 0 0 0 1.5 2.5h9.8a1.7 1.7 0 0 0 1.5-2.5l-4.8-8.3V3.5M8.2 15h7.6"/>',
  overcast:'<path d="M7 18.5a4 4 0 0 1-.4-8 5.6 5.6 0 0 1 10.8 1.2 3.5 3.5 0 0 1-.4 6.8z"/>',
  // the pages in settings
  who:'<circle cx="12" cy="8.200" r="3.700"/><path d="M4.800 20c.6-4.300 3.400-6.300 7.200-6.300s6.600 2 7.200 6.300"/>',horn:'<path d="M4.500 9.500v5h3.500l5 4.200V5.300l-5 4.200zM16.300 9.200a4 4 0 0 1 0 5.600M18.700 6.500a8 8 0 0 1 0 11"/>',eye:'<path d="M2.800 12c2.500-4 5.600-6 9.200-6s6.700 2 9.200 6c-2.500 4-5.600 6-9.200 6s-6.700-2-9.200-6z"/><circle cx="12" cy="12" r="2.900"/>',wheel:'<circle cx="12" cy="12" r="8.400"/><circle cx="12" cy="12" r="2"/><path d="M3.800 11h6.400M13.800 11h6.400M12 14v6.400"/>',steps:'<path d="M4 19.500h4v-4h4v-4h4v-4h4"/>',panes:'<path d="M4 5h16v14H4zM14 5v14M4 14.500h10"/>',book:'<path d="M12 6.400C10 4.900 7.200 4.400 4 4.600v13.600c3.200-.2 6 .3 8 1.800 2-1.500 4.800-2 8-1.800V4.600c-3.200-.2-6 .3-8 1.800zM12 6.400V20"/>',
  // what's on the shelf at Dell's
  can:'<path d="M5.5 8.5v12h13v-14h-8.500zM10.500 6.500v-2.500h5v2.500M8.500 11.500l7 6M15.500 11.500l-7 6"/>',aid:'<path d="M4 7.500h16v12H4zM9 7.500v-2.800h6v2.800M12 10.300v6.400M8.800 13.500h6.400"/>',lamp:'<path d="M5 6h14v8H5zM12 14v3M8 20.500l4-3.500 4 3.500M8.500 8.700v2.600M12 8.700v2.600M15.500 8.700v2.600"/>',jack:'<path d="M9 3.500v17M5.500 20.500h9M9 14.500h5.500v-2.300M9 9.500l10.500-4M9 6.500h.1M9 17.500h.1"/><path d="M14.500 12.200h3.500"/>',
  tape:'<path d="M5.500 4.500h13v15h-13zM5.500 8h13M9 12.200h6M9 15.600h6"/>',weld:'<path d="M4 20.500l7.500-7.500M10 11.500l2.500 2.500 6-7.500-1-1z"/><path d="M5 9.500V6.500M3.500 8h3M18.500 15.500v3M17 17h3M13 19.500h.1"/>',coil:'<ellipse cx="12" cy="12" rx="8.200" ry="7.600"/><ellipse cx="12" cy="12" rx="5.200" ry="4.700"/><ellipse cx="12" cy="12" rx="2" ry="1.800"/><path d="M18.400 16.800l2.600 3.700"/>',link:'<rect x="3" y="8.600" width="9" height="6.800" rx="3.400"/><rect x="12" y="8.600" width="9" height="6.800" rx="3.400"/><path d="M9.500 12h5"/>'};

const Hands={
  ctl:{throttle:0,brake:0,steer:0,park:true,reel:0,cut:0},cut:0,opt:{auto:true,steady:true,swap:false,size:1,steer:'slide',letgo:'truck',lock:200},rim:0,
  touch:false,keys:new Set(),wheel:0,feet:{go:0,stop:0},latch:0,latched:false,drag:0,held:true,byHand:false,was:false,calm:0,glide:0,still:1,sat:1,rest:0,pin:0,spot:null,tried:false,due:false,ready:true,fade:0,kgo:0,kstop:0,ask:0,brk:0,want:0,band:1,lim:1,push:0,flow:0,btns:[],learned:0,noted:0,

  /* ---------- pedals ---------- */
  // Left pedal (or S): brake. Once you've stopped it holds the rig there by itself, and the next press backs up.
  // Right pedal (or W): forward, whatever you were doing.
  // When does the brake mean back up? When you press it and the truck wasn't going anywhere, because braking a truck that's already stopped does nothing. It's the truck that counts, not its tires.
  //   Coming to a stop: it brakes, and it stays stopped however long you hold it. Let go and press again.
  //   Sitting still, for any reason: the first press backs up. Let off and stop for a moment and it holds itself, so HOLD on the dash and "Back up" on the pedal say the same thing.
  //   Hung up with the tires spinning: the first press stops the tires and then backs up, in one go. Rocking in a hole without getting out of it is hung up too.
  //   Stalled out climbing: the first press only holds it there. You're about to roll back, and what you want is a brake.
  //   Easing down something steep: a quick second dab right after you stop is still the brake.
  //   Winching: it's only ever a brake.
  /* the steering wheel. It turns by however far your thumb goes around it, so you set an exact angle and can let go and grab again.
     Let go and it does what a real one does: at a crawl it stays where you left it, and the faster you roll the harder it wants to come back */
  turnWheel(dt){const m=this.opt.lock*DEG,v=Math.abs(this.D.v||0);if(!this.gripped&&this.rim){const k=this.opt.letgo==='stay'?0:this.opt.letgo==='back'?9:clamp((v-1.1)/5,0,1)*4.5;this.rim*=Math.exp(-k*dt);if(Math.abs(this.rim)<.004)this.rim=0}this.wheel=-this.rim/m;
    const w=$('rim'),at=this.sim.steer/this.sim.P.steerMax,deg=Math.round(Math.abs(this.sim.steer)/DEG);w.style.setProperty('--a',(this.rim/DEG).toFixed(1)+'deg');w.style.setProperty('--b',(-at*this.opt.lock).toFixed(1)+'deg');const t=deg?deg+'°':'0°',q=$('rimn');if(q.textContent!==t)q.textContent=t},
  read(dt){const{sim,D}=this,c=this.ctl,k=q=>this.keys.has(q),u=sim.units[0],v=D.v||0,speed=Math.hypot(sim.ch.v[0],sim.ch.v[2]);
    // a key is all or nothing, so holding it longer asks for more
    this.kgo=k('KeyW')||k('ArrowUp')?(k('ShiftLeft')||k('ShiftRight')?1:Math.min(Math.max(this.kgo,.3)+dt*.3,.7)):0;this.kstop=k('KeyS')||k('ArrowDown')?Math.min(Math.max(this.kstop,.45)+dt*1.4,1):0;
    if(this.touch&&this.opt.steer==='wheel')this.turnWheel(dt);let go=Math.max(this.kgo,this.feet.go),stop=Math.max(this.kstop,this.feet.stop),st=(k('KeyA')||k('ArrowLeft')?1:0)-(k('KeyD')||k('ArrowRight')?1:0)||this.wheel,hold=k('Space'),reel=this.latch;
    const g=Pad.feet(dt);if(g){go=Math.max(go,g.go);stop=Math.max(stop,g.stop);st=g.st||st;hold=hold||g.hold}
    const near=this.held||Math.abs(v)<.16,fresh=stop>.02&&(!this.was||this.again),back=clamp(stop-.16,.06,.8);const busy=sim.winch.on&&reel>0,said=this.ready;this.stand(dt,v,speed,go,stop,busy);
    if(go>.02||hold||u.reverse||this.byHand||busy)this.tried=this.due=false;else{if(this.was&&stop<=.02)this.tried=true;if(stop<=.02||speed>1.2)this.due=false;else if(fresh&&said)this.due=true/* what the pedal said when you pressed it, not what it's about to say */}
    this.was=stop>.02;this.again=false;let gas=0,brk=0;
    if(this.byHand){gas=go;brk=stop}
    else if(u.reverse){if(go>.02){if(near||v>-.25){this.face(false);gas=go}else brk=.45+.55*go}else if(stop>.02)gas=back;else{brk=.75;if(Math.abs(v)<.16){this.face(false);this.held=true}}}
    else if(this.due&&(this.held||Math.abs(v)<.35&&this.rolling()<.5)&&go<.02&&!hold){this.due=false;this.face(true);gas=back}
    else{gas=go;brk=this.tried&&this.still>.12&&!busy?1:stop}
    if(hold)brk=1;
    if(this.touch&&this.learned<this.LEARN&&(go>.02||stop>.02||speed>.3)&&!App.walking&&!App.flight){const n=this.learned+=dt;if(n-this.noted>5||n>=this.LEARN){this.noted=n;this.pref('pedals',Math.round(n))}}
    if(gas>.02&&!hold){if(this.held){this.held=false;this.fade=.3}this.calm=0}else if(brk>.25&&Math.abs(v)<.3&&this.rolling()<.07){this.calm+=dt;if(this.calm>.12)this.held=true}else{this.calm=0;if(!u.reverse&&stop<.02&&v<-.2)this.held=true}
    // reeling in with your feet off the pedals: out of gear and off the brake, so the winch does the work
    const W=sim.winch,pull=W.on&&reel>0;if(!W.on)this.latch=reel=0;else if(pull&&W.L<1.1){this.latch=reel=0;this.latched=false;this.say('That’s all the rope.');this.held=true;this.sync()}const roll=pull&&reel>0&&gas<.02&&brk<.02;for(const q of sim.units)q.neutral=roll;
    // heading down, the same pedal still means the same speed, frontward or backing down off a climb you didn't make: the brakes drag if the engine can't hold it back
    const down=clamp(((u.reverse?1:-1)*sim.ch.R[5]-.07)*9,0,1),over=this.want&&this.opt.steady&&this.ask<.9?Math.abs(v)-this.want*1.12-.1:0;this.drag+=clamp(clamp(over*.8,0,.6)*down-this.drag,-3*dt,1.4*dt);
    this.ask+=clamp(gas-this.ask,-9*dt,3.6*dt);this.brk+=clamp(brk-this.brk,-9*dt,6*dt);this.fade=Math.max(0,this.fade-dt);
    c.park=(hold||this.held)&&!roll;c.brake=roll?0:Math.max(this.brk,c.park?1:0,this.fade/.3,this.drag);c.quick=1;c.steer=g&&st===g.st?Pad.helm(st,v,sim,c):st*(this.touch&&this.opt.steer==='wheel'?clamp(1.24-speed*.03,.5,1):clamp(1.12-speed*.05,.24,1));c.reel=reel;c.cut=sim.P.cutting&&(this.cut||k('KeyL')||(this.thepad()?.buttons[10]?.value||0)>.5)?1:0;this.aim(dt);c.want=this.opt.steady?this.want:null;c.throttle=this.foot();/* getting out and the drone are only there while you're stopped, so the buttons need to hear about it when that changes */if(this.held!==this.drawn)this.sync();return true},
  // how long the truck's been going nowhere, and what that makes the brake mean if you press it now
  stand(dt,v,speed,go,stop,busy){const x=this.sim.ch.x,up=this.sim.ch.R[5],p=this.spot;this.glide+=(v-this.glide)*(1-Math.exp(-dt*6));this.still=Math.abs(this.glide)<.16&&speed<.7?this.still+dt:0;
    if(go>.02&&!this.gassed)this.still=Math.min(this.still,-.3);this.gassed=go>.02;
    if(!p||Math.hypot(x[0]-p[0],x[2]-p[1])>.6){this.spot=[x[0],x[2]];this.pin=0}else this.pin+=dt;if(this.held)this.pin=0;
    // feet off and stopped is stopped. Creeping along at idle in low range isn't
    this.rest=go<.02&&stop<.02&&Math.abs(this.glide)<.05&&speed<.12?this.rest+dt:0;if(this.rest>.35&&!busy&&!this.held&&!this.byHand&&!this.sim.units[0].reverse)this.held=true;
    // parked, but a creek or a slick hill is still moving it: that's parked too
    this.sat=this.held&&(this.still||speed<1&&this.rolling()<.1)?this.sat+dt:0;
    this.ready=!busy&&!this.byHand&&(this.held?Math.max(this.still,this.sat)>(up>-.2?.12:.6):this.tried&&this.still>.12||up<.2&&(this.still>.3||this.pin>3&&speed<.7))},
  face(back){for(const u of this.sim.units){u.reverse=back;u.gear=back?1:u.fit()||u.u.gears.length}this.sync()},

  // The gas asks for a speed and the foot finds the throttle that holds it. Less pumping on the rocks, and a spinning tire doesn't run away.
  aim(dt){const u=this.sim.units[0],U=u.u,a=u.ax[0].a,p=this.ask;if(p<.02){this.want=this.push=0;return}
    const n=U.gears.length,here=(u.reverse?U.reverse||U.gears[0]:U.gears[u.gear-1])*U.cases[u.range]*a.gear,tall=(u.reverse?U.reverse||U.gears[0]:u.auto?U.gears[n-1]:U.gears[u.gear-1])*U.cases[u.range]*a.gear,top=U.wR/tall*a.wheel.R;
    const k=clamp(Math.log(1.15/top)/Math.log(.4),1,4.3);this.want=Pad.pulls()?Math.min(top,27*Math.sqrt(Math.min(...U.cases)/U.cases[u.range]))*Math.pow(p,Math.min(k,2.3)):top*Math.pow(p,k);this.band=.4+.12*this.want;this.flow=clamp(this.want/(U.wR/here*a.wheel.R),0,1);
    this.push=clamp(this.push+(this.slowest()<this.want*.55?dt*.7:-dt*1.6),0,.7);this.lim=Math.min(1,.3+1.1*p+this.push)},
  turn(u){return Math.abs(u.out)/u.ax[0].a.gear*u.ax[0].a.wheel.R}, // how fast a motor's tires are turning, m/s
  // how fast the tires themselves are going. The driveshaft isn't enough to go by: snap an axle shaft and it spins free, and then you'd never count as stopped
  rolling(){let w=0;for(const q of this.sim.wheels)w=Math.max(w,Math.abs(q.om)*(q.ax.a.wheel.belt?.drive||q.ax.a.wheel.R));return w},
  slowest(){let w=1e9;for(const u of this.sim.units)w=Math.min(w,this.turn(u));return w},fastest(){let w=0;for(const u of this.sim.units)w=Math.max(w,this.turn(u));return w},
  // rigs with a motor per axle get a throttle per axle, so one spinning axle doesn't starve the ones with grip
  foot(){const c=this.ctl,p=this.ask,U=this.sim.units;if(p<.02||!this.opt.steady||p>.97){c.per=null;return p<.02?0:!this.opt.steady?p:1}const per=c.per?.length===U.length?c.per:c.per=U.map(()=>0);let most=0;for(let i=0;i<U.length;i++)most=Math.max(most,per[i]=this.hold(U[i]));return most},
  hold(u){const e=this.want-this.turn(u),s=u.u.servo;if(s==='hydro')return clamp(this.flow*(1+1.3*clamp(e/this.want,0,.8)),0,1);const th=clamp(e/this.band,0,this.lim);return s&&e>-.3*this.want?Math.max(th,.025):th},

  thepad(){return Pad.on?Pad.find():null},

  /* ---------- winch: a tap keeps it reeling so your thumbs stay on the pedals, a long press only while you hold it ---------- */
  reelDown(d){this.off=this.latched&&this.latch===d;this.latched=false;this.latch=this.off?0:d;this.reelT=performance.now();this.sync()},
  reelUp(d){if(this.reelT==null)return;const tap=performance.now()-this.reelT<300;this.reelT=null;if(!this.off&&this.latch===d){if(tap)this.latched=true;else this.latch=0}this.off=false;this.sync()},

  // pulled up to the shop in the test yard, and about stopped
  atShop(){const s=this.sim,g=s.world.shop;if(!g||App.job)return false;const[x,,z]=s.ch.x,v=s.ch.v;return Math.hypot(v[0],v[2])<2.5&&Math.hypot(x-clamp(x,g.x0,g.x1),z-clamp(z,g.z0,g.z1))<8},

  /* ---------- buttons ---------- */
  items(){const A=this.act,s=this.sim,u=s.units[0].u,half=f=>s.axles.filter(a=>a.a.diff==='selectable'&&(a.a.z>0)===f),on=f=>half(f).every(a=>a.locked),r=half(false).length,f=half(true).length;return[
    {side:'r',cta:1,icon:'wrench',name:()=>'Fix it',key:'B',show:()=>!App.job&&(s.dead||s.damp_||s.units.some(u=>u.bent||u.lost)||s.all.wheels.some(w=>w.broke||w.flat||w.bent)||s.all.axles.some(a=>a.strip||a.sag||a.cut)||s.bow>.12||s.cool<.9),tap:A.fix},
    {side:'r',cta:1,wide:1,icon:()=>App.job?.hand_?.icon||'boot',name:()=>App.job?.hand_?.short||App.job?.hand_?.name||'',more:()=>App.job?.hand_?.mins?App.job.hand_.mins+' min':'',key:'Enter',show:()=>App.job?.hand_&&this.held&&!App.walking&&!App.job.busy,tap:()=>{const h=App.job?.hand_;if(h)App.job.do_(h)}},
    {side:'r',cta:()=>App.job?.handy&&!App.job.hand_,icon:'boot',name:()=>'Get out',key:'H',show:()=>App.job&&(this.held||this.D.swamped)&&!App.walking&&!App.job.busy&&(this.D.dist>12||App.job.handy),tap:()=>App.job.out()},
    {side:'r',cta:1,icon:'cab',name:()=>'Bring it back',short:'Land it',key:'H',show:()=>!!App.flight,tap:()=>App.land()},
    {side:'r',icon:'cab',name:()=>'Put the truck here',short:'Put it here',key:'N',show:()=>!!App.flight?.free,tap:()=>Lab.dropIn()},
    {side:'r',cta:1,icon:'garage',name:()=>Career.trying?Career.homeward:'Back to the garage',short:Career.trying?undefined:'Garage',key:'Enter',show:()=>this.atShop(),tap:()=>App.leave()},
    {side:'r',icon:'drone',name:()=>'Send up the drone',short:'Drone',key:'U',show:()=>!App.job&&s.world.big&&this.held&&!App.walking&&!App.flight&&!this.byHand&&!s.winch.on,tap:()=>App.fly()},
    {side:'r',icon:'boot',name:()=>'Get out',key:'H',show:()=>!App.job&&this.held&&!App.walking&&!App.flight&&!this.byHand,tap:()=>App.walk(true)},
    {side:'r',cta:1,icon:'hitch',name:()=>'Hook up',key:'J',show:()=>s.cart&&!s.ball.on&&this.D.near,tap:A.hitch},
    {side:'r',cta:1,icon:'hitch',name:()=>'Strap it down',short:'Strap it',key:'K',show:()=>!!Haul.h&&this.held&&Haul.ready(),tap:()=>Haul.tie()},
    {side:'r',icon:'cab',name:()=>'Drive the '+Haul.other(),short:'Switch rigs',key:'I',show:()=>!!Haul.h&&this.held&&Haul.near(),tap:()=>Haul.swap()},
    {side:'r',cta:1,icon:'flip',name:()=>'Flip it back',short:'Flip it',key:'X',show:()=>this.D.rolled>1.5&&!this.D.swamped,tap:A.recover},
    {side:'r',cta:1,icon:'hook',name:()=>'Pull it out',key:'X',show:()=>!App.job&&this.D.swamped,tap:A.recover},
    {side:'r',icon:'down',name:()=>'Shift down',short:'Down',key:'Q',show:()=>!this.opt.auto&&u.gears.length>1,tap:A.down},
    {side:'r',icon:'up',name:()=>'Shift up',short:'Up',key:'E',show:()=>!this.opt.auto&&u.gears.length>1,tap:A.up},
    {side:'r',icon:'lever',name:()=>'Cutting brake',short:'Cut',key:'L',show:()=>s.P.cutting,on:()=>this.cut>0,hold:1},
    {side:'l',icon:'range',name:()=>A.rangeName(),key:'T',show:()=>u.cases.length>1&&true,on:()=>(this.D.rangeTo??s.units[0].range)>0,tap:A.range},
    {side:'l',icon:'four',name:()=>s.two?'2WD':'4WD',key:'Y',show:()=>A.twoable()&&true,on:()=>!s.two,tap:A.drive},
    {side:'l',icon:'rear',name:()=>'Rear locker',short:'Rear',key:'1',show:()=>r,on:()=>on(false),tap:A.rear},
    {side:'l',icon:'front',name:()=>'Front locker',short:'Front',key:'2',show:()=>f,on:()=>on(true),tap:A.front},
    {side:'r',icon:'hook',name:()=>s.winch.on?'Unhook':'Winch',key:'F',show:()=>s.P.winch>0,on:()=>s.winch.on,tap:A.hook},
    {side:'r',icon:'in',name:()=>'Reel in',short:'In',key:'G',show:()=>s.winch.on,on:()=>this.latch>0,latch:1},
    {side:'r',icon:'out',name:()=>'Let out',short:'Out',key:'V',show:()=>s.winch.on,on:()=>this.latch<0,latch:-1},
    {side:'q',icon:'camera',name:()=>A.viewName()+' view',key:'C',show:()=>!App.walking,tap:A.view},
    {side:'q',icon:'truck',name:()=>'Truck setup',key:'O',on:()=>!$('tray').hidden,tap:()=>this.tray()},
    {side:'q',icon:'flask',name:()=>'Dev screen',key:'`',show:()=>Lab.on,tap:()=>Lab.show()},
    {side:'q',icon:'pause',name:()=>'Menu',key:'Esc',tap:A.menu}]},
  // everything fires on touch-down. Phones don't send a click while another finger is already on the glass
  press(b,o){const up=()=>{b.classList.remove('down');if(o.latch)this.reelUp(o.latch);if(o.hold){this.cut=0;this.sync()}};b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}b.classList.add('down');this.tick();if(o.hold){this.cut=1;this.sync()}else o.latch?this.reelDown(o.latch):o.tap()});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,up);
    b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});b.addEventListener('click',e=>{if(e.detail)return;if(o.latch){this.reelDown(o.latch);this.reelUp(o.latch)}else if(o.hold){this.cut=1;setTimeout(()=>{this.cut=0;this.sync()},900);this.sync()}else o.tap()});return b},
  tick(){try{navigator.vibrate?.(8)}catch{}Sound.tap('tick')},
  svg(k){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML=ICON[k];return s},
  // nobody's driving. The buttons know the truck, and the truck knows the land it's on, so they all have to go for any of it to
  goHome(){this.sim=null;this.btns=[];for(const k of['racts','lacts','quick','tools'])$(k).replaceChildren()},
  build(){this.btns=[];const box={r:$('racts'),l:$('lacts'),q:$('quick'),t:$('tools')};for(const b of Object.values(box))b.replaceChildren();const add=(box,o,cls,...kids)=>{const b=this.press(el('button',{class:cls,type:'button'},...kids),o),t=b.querySelector('span');this.btns.push({b,o,t});box.append(b)};
    for(const o of this.items()){add(box.t,o,o.cta&&typeof o.cta!=='function'?'cta':'',el('span'),el('kbd',{textContent:o.key}));add(box[o.side],o,o.side==='q'?'qb':'act'+(o.cta&&typeof o.cta!=='function'?' cta':'')+(o.wide?' do':''),this.svg(typeof o.icon==='function'?o.icon():o.icon),o.side==='q'?null:el('span',{class:'s'}),o.more?el('i',{class:'num'}):null)}this.sync()},
  sync(){if(!this.sim)return;this.drawn=this.held;const afoot=!!App.walking;for(const{b,o,t}of this.btns){const show=(!o.show||!!o.show())&&!((afoot||App.flight)&&o.side!=='q'&&o.icon!=='cab');if(b.hidden===show)b.hidden=!show;if(!show)continue;const n=o.name(),s=t?.className==='s'&&o.short||n;if(t&&t.textContent!==s)t.textContent=s;if(b.getAttribute('aria-label')!==n)b.setAttribute('aria-label',n);if(typeof o.icon==='function'){const k=o.icon(),g=b.querySelector('svg');if(g&&b.dataset.icon!==k){b.dataset.icon=k;g.replaceWith(this.svg(k))}}if(o.more){const m=b.querySelector('i'),q=o.more();if(m&&m.textContent!==q)m.textContent=q}if(o.on)b.setAttribute('aria-pressed',!!o.on());if(typeof o.cta==='function')b.classList.toggle('cta',!!o.cta())}},
  // the little things that move while you drive
  LEARN:180, // seconds of driving with the pedals labeled
  feel(){if(!this.touch)return;const s=this.sim,u=s.units[0],on=this.learned<this.LEARN&&!App.walking&&!App.flight,up=this.ready&&!this.feet.stop&&!u.reverse,t=App.walking?'Back':u.reverse?'Backing up':up&&!on?'Back up':'Brake';if($('brkt').textContent!==t){$('brkt').textContent=t;$('gast').textContent=App.walking?'Walk':'Gas'}
    const l=!on?'':u.reverse?'Let go to stop':this.held&&this.feet.stop?'Let go, then press to back up':'Slows and stops',k=`${on}${up}${l}`;if(this.lab!==k){this.lab=k;const f=$('feet').classList;f.toggle('labeled',on);f.toggle('back',up);if(l)$('brks').textContent=l}
    $('aim').style.transform=`translateX(${(-s.steer/s.P.steerMax*(this.R||62)).toFixed(1)}px)`},

  /* ---------- setup tray: things you set and forget ---------- */
  tray(on=$('tray').hidden){const box=$('tray');if(!on){box.hidden=true;this.sync();return}if(box.hidden)$('toast').replaceChildren();const o=this.opt,s=this.sim,I=App.lights,afoot=!!App.walking,seg=(name,list,get,set)=>el('div',{class:'ln'},el('span',{textContent:name}),el('div',{class:'seg',role:'group','aria-label':name},list.map(([v,t,i])=>el('button',{type:'button',...(i?{'aria-label':t,title:t}:{}),'aria-pressed':get()===v,on:{click:()=>{set(v);this.save();this.tray(true)}}},i?this.svg(i):t)))),psi=()=>Math.round(s.psi),
      // it can't all go in at once, so the slider says where to stop and the air catches up. The keys drive the truck again as soon as you let go
      air=()=>{let to=psi(),busy=0;const out=el('output',{textContent:to+' psi',htmlFor:'t-air'}),go=()=>{if(busy||to===psi())return;this.act.air(clamp(to-s.psi,-3,3),true);busy=setTimeout(()=>{busy=0;go()},130)},h=Shop.slide((v,now)=>{out.textContent=v+' psi';if(now){to=v;go()}});return el('div',{class:'f'},el('label',{textContent:'Tire pressure',htmlFor:'t-air'}),out,el('input',{type:'range',id:'t-air',min:2,max:Math.max(45,to),step:1,value:to,on:{...h,pointerup:e=>{const r=e.currentTarget;h.pointerup(e);r.blur()}}}))},multi=s.P.axles.filter(a=>a.steer).length>1,bar=s.P.axles.some(a=>a.susp.sway)||s.P.ties?.some(t=>t.valve);
    box.replaceChildren(...[el('div',{class:'ln top'},el('h2',{textContent:'Truck setup'}),el('button',{type:'button',textContent:'Done',on:{click:()=>this.tray(false)}})),/* out of it, the lights are all you can work from where you're standing */afoot||App.job||!s.aired?null:air(),
      seg('Headlights',[['auto','Auto'],['on','On'],['off','Off']],()=>I.run,v=>I.set('run',v)),I.rocks&&seg('Rock lights',[[true,'On'],[false,'Off']],()=>I.rock,v=>I.set('rock',v)),
      ...afoot?[]:[      s.cart&&!s.P.joint&&seg('Trailer',[[true,'Hooked up'],[false,'Dropped']],()=>s.ball.on,v=>{if(v!==s.ball.on)this.act.hitch()}),
      Haul.g&&!Haul.h&&Haul.free()&&seg('On the deck',[[true,'Strapped'],[false,'Unload']],()=>true,v=>{if(!v&&Haul.off())queueMicrotask(()=>this.tray(false))}),
      multi&&seg('Steering',[[0,'All'],[1,'Crab'],[2,'Front']],()=>s.mode,v=>s.mode=v),bar&&seg(...(s.P.ties?.some(t=>t.valve)?['Corner valves',[[true,'Closed'],[false,'Open']]]:['Sway bars',[[true,'Hooked'],[false,'Loose']]]),()=>s.sway,v=>s.sway=v),
      s.units[0].u.gears.length>1&&seg('Gears',[[true,'Shifts itself'],[false,'You shift']],()=>o.auto,v=>{o.auto=v;s.units.forEach(u=>u.auto=v)})]].filter(Boolean));box.hidden=false;this.sync()},
  /* how you drive, wherever you are: these used to be mixed in with the truck */
  prefs(again){const o=this.opt,pad=Pad.prefs(again),seg=(name,list,k,then)=>el('div',{class:'ln'},el('span',{textContent:name}),el('div',{class:'seg',role:'group','aria-label':name},list.map(([v,t])=>el('button',{type:'button',textContent:t,'aria-pressed':o[k]===v,on:{click:()=>{o[k]=v;then?.(v);this.save();again()}}}))));
    return[Phone.row(),this.touch&&seg('Steer with',[['slide','Slider'],['wheel','Wheel']],'steer',()=>this.wheel=this.rim=0),this.touch&&o.steer==='wheel'&&seg('Let go',[['truck','Like a truck'],['back','Springs back'],['stay','Stays']],'letgo'),this.touch&&o.steer==='wheel'&&seg('Wheel turns',[[120,'Quick'],[200,'Normal'],[330,'Fine']],'lock',()=>this.rim=0),this.touch&&seg('Steering hand',[[false,'Left'],[true,'Right']],'swap'),this.touch&&seg('Buttons',[[.86,'Small'],[1,'Medium'],[1.16,'Large']],'size'),seg('Gas',[[true,'Holds a speed'],[false,'Raw throttle']],'steady'),seg('Gears',[[true,'Shift themselves'],[false,'You shift']],'auto',v=>this.sim?.units.forEach(u=>u.auto=v)),el('div',{class:'ln'},el('span',{textContent:'Goal tag'}),el('div',{class:'seg'},[[true,'Show'],[false,'Hide']].map(([v,t])=>el('button',{type:'button',textContent:t,'aria-pressed':Way.on===v,on:{click:()=>{Way.turn(v);again()}}})))),...pad]},
  save(){this.pref('hands',this.opt);this.layout()},

  /* ---------- thumbs ---------- */
  /* a phone on its side asks for the same room at both ends, but only one end has the island in it. The other gets enough to clear the round corners */
  sides(l,r,wide){if(!wide||l<34||r<34)return[l,r];const a=window.screen?.orientation?.angle??window.orientation??90;return a===270||a===-90?[20,r]:[l,20]},
  // controls grow with the screen, stop short of the map, and never meet in the middle when the phone is upright
  layout(){const cs=getComputedStyle($('safe')),n=q=>parseFloat(cs[q])||0,V=$('view'),W=V.clientWidth||innerWidth,H=V.clientHeight||innerHeight,[l,r]=this.sides(n('paddingLeft'),n('paddingRight'),W>H),w=W-Math.max(12,l)-Math.max(12,r),h=H-Math.max(12,n('paddingTop'))-Math.max(12,n('paddingBottom')),wide=W>H,S=document.documentElement.style,B=document.body.classList,
      lift=clamp((h-420)*.15,wide?6:14,96),base=wide?Math.min(h/342,w/616):Math.min(w/366,h/580),row=(this.sim?this.items().filter(o=>o.side==='q'&&(!o.show||o.show())).length:3)*52,m=clamp(wide?Math.min(h/342,w/704,(w-46-row)/482):Math.min(base,w/346),.7,1.3), // gauges, the row of buttons and the map all have to fit across
     
      roof=(this.opt.swap?104:98)*m,k=clamp(Math.min(Math.max(base,.76)*this.opt.size,wide?Math.min((h-lift-6-roof)/210,(w-45)/540,1.5):(w-28)/345,this.opt.steer==='wheel'&&wide?(h-lift-106*m)/246:9),.7,1.5);Dash.refit();
    this.k=k;this.R=(wide?62:50)*k;this.edge=l;this.edgeR=r;S.setProperty('--sl',l+'px');S.setProperty('--sr',r+'px');S.setProperty('--k',k.toFixed(3));S.setProperty('--m',m.toFixed(3));S.setProperty('--lift',Math.round(lift)+'px');B.toggle('touch',this.touch);B.toggle('keysin',!this.touch);B.toggle('swap',this.opt.swap);B.toggle('rimmed',this.opt.steer==='wheel');if(typeof Way!=='undefined')Way.box=null},
  use(t){if(this.touch===t)return;this.touch=t;this.release();this.layout();if(!$('tray').hidden)this.tray(false);this.sync()},
  release(){this.keys.clear();this.wheel=0;this.feet.go=this.feet.stop=0;this.latch=0;this.cut=0;this.latched=false;this.reelT=null;this.off=false;this.drop?.()},
  fresh(sim){Object.assign(this,{sim,held:true,byHand:false,was:false,calm:0,glide:0,still:1,sat:1,rest:0,pin:0,spot:null,tried:false,due:false,ready:true,fade:0,kgo:0,kstop:0,ask:0,brk:0,drag:0,push:0});this.release();sim.units.forEach(u=>u.auto=this.opt.auto);$('tray').hidden=true;this.build();this.layout()},
  wire(h){Object.assign(this,h);const saved=this.pref('hands');this.learned=this.noted=+this.pref('pedals')||0;Object.assign(this.opt,{auto:this.pref('auto')!==false},saved&&typeof saved==='object'?saved:{});this.touch=matchMedia('(pointer:coarse)').matches;const fit=()=>{this.layout();setTimeout(()=>this.layout(),350)};addEventListener('resize',fit);addEventListener('orientationchange',fit); // phones report the new size late when you turn them
   
    addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')this.use(true);else if(this.driving())this.use(false)},true);for(const n of['gesturestart','gesturechange'])document.addEventListener(n,e=>e.preventDefault());
    const grab=(q,e)=>{e.preventDefault();try{q.setPointerCapture(e.pointerId)}catch{}if(!$('tray').hidden)this.tray(false)},ends=(q,f)=>{for(const n of['pointerup','pointercancel','lostpointercapture'])q.addEventListener(n,f);q.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})};
    // the slider: wherever the thumb lands is straight ahead, and it stays planted right there until you let go, however far past the end you slide
    const helm=$('helm'),pad=$('pad'),knob=$('knob');let hid=null,ox=0,oy=0,left=62,right=62;
    const turn=e=>{const d=clamp(e.clientX-ox,-left,right),n=d/(d<0?left:right),m=Math.abs(n);this.wheel=m<.05?0:-Math.sign(n)*Math.pow((m-.05)/.95,1.45);place(ox,oy);knob.style.transform=`translateX(${d.toFixed(1)}px)`},place=(x,y)=>{const r=helm.getBoundingClientRect(),w=pad.offsetWidth/2,q=pad.offsetHeight/2,cx=pad.offsetLeft+w,cy=pad.offsetTop+q;pad.style.transform=`translate(${(clamp(x-r.left,w*.55,r.width)-cx).toFixed(1)}px,${(clamp(y-r.top,q,r.height-q*.8)-cy).toFixed(1)}px)`};
    // the wheel: how far the thumb goes around the hub, not where it is. Close to the hub it can't whip around
    const rim=$('rim');let lx=0,ly=0,hubT=0;const spin=e=>{const r=rim.getBoundingClientRect(),R=r.width/2,x=lx-r.left-R,y=ly-r.top-R,q=Math.max(Math.hypot(x,y),R*.55),dx=e.clientX-lx,dy=e.clientY-ly,l=Math.hypot(x,y)||1,m=this.opt.lock*DEG,was=this.rim;lx=e.clientX;ly=e.clientY;this.rim=clamp(this.rim+(-y/l*dx+x/l*dy)/q,-m,m);if(was*this.rim<0||was&&!this.rim)this.tick()};
    helm.addEventListener('pointerdown',e=>{if(hid!=null)return;grab(helm,e);hid=e.pointerId;if(this.opt.steer==='wheel'){lx=e.clientX;ly=e.clientY;this.gripped=true;rim.classList.add('on');const r=rim.getBoundingClientRect(),t=performance.now();if(Math.hypot(lx-r.left-r.width/2,ly-r.top-r.height/2)<r.width*.2){if(t-hubT<380){this.rim=0;this.tick()}hubT=t}return}ox=e.clientX;oy=e.clientY;const R=this.R;left=clamp(ox-this.edge-6,R*.42,R);right=clamp(innerWidth-this.edgeR-6-ox,R*.42,R);pad.classList.add('on');turn(e)});helm.addEventListener('pointermove',e=>{if(e.pointerId===hid)this.gripped?spin(e):turn(e)});ends(helm,e=>{if(e.pointerId!==hid)return;hid=null;if(this.gripped){this.gripped=false;rim.classList.remove('on');return}this.wheel=0;pad.classList.remove('on');pad.style.transform=knob.style.transform=''});
    // pedals: they start gentle wherever you touch, slide up for more, and the thumb can roll from one to the other without lifting
    const feet=$('feet'),P={go:$('gas'),stop:$('brk')},base={go:.42,stop:.6},on=new Map(),show=q=>{const v=this.feet[q];P[q].classList.toggle('on',v>0);P[q].firstElementChild.style.setProperty('--p',v.toFixed(3))},which=(x,now)=>{const a=P.stop.getBoundingClientRect(),b=P.go.getBoundingClientRect(),mid=(a.right+b.left)/2,q=x<mid?'stop':'go';return now&&q!==now&&Math.abs(x-mid)<9*this.k?now:q},free=q=>{if(![...on.values()].some(f=>f.q===q)){this.feet[q]=0;show(q)}},work=(e,f)=>{const q=which(e.clientX,f.q);if(q!==f.q){const old=f.q;f.q=q;if(q==='stop')this.again=true;f.y=e.clientY;free(old);this.tick()}this.feet[q]=clamp(base[q]+(f.y-e.clientY)/(96*this.k),.08,1);show(q)};
    feet.addEventListener('pointerdown',e=>{grab(feet,e);const f={q:which(e.clientX),y:e.clientY};on.set(e.pointerId,f);if(f.q==='stop')this.again=true;this.tick();work(e,f)});feet.addEventListener('pointermove',e=>{const f=on.get(e.pointerId);if(f)work(e,f)});ends(feet,e=>{const f=on.get(e.pointerId);if(f){on.delete(e.pointerId);free(f.q)}});
    this.drop=()=>{hid=null;this.gripped=false;this.rim=0;rim.classList.remove('on');on.clear();pad.classList.remove('on');pad.style.transform=knob.style.transform='';show('go');show('stop')};
    // keys: everything within a finger's reach of W A S D. The older keys still work
    const A=this.act,air=d=>App.job?this.say('Park and get out to change the tires.'):A.air(d),K={Enter:()=>{const h=App.job?.hand_;if(h&&this.held)App.job.do_(h);else if(this.atShop()&&!App.walking)App.leave()},KeyR:A.reverse,KeyE:A.up,KeyQ:A.down,KeyT:A.range,KeyY:A.drive,Digit1:A.rear,Digit2:A.front,Digit3:()=>air(-1),Digit4:()=>air(1),BracketLeft:()=>air(-1),BracketRight:()=>air(1),KeyC:A.view,KeyZ:A.steer,KeyF:A.hook,KeyB:A.fix,KeyH:()=>App.job?A.fix():this.held&&App.walk(true),KeyJ:A.hitch,KeyK:()=>Haul.h&&this.held&&Haul.ready()&&Haul.tie(),KeyI:()=>Haul.h&&this.held&&Haul.near()&&Haul.swap(),Backquote:()=>Lab.on&&Lab.show(),KeyN:()=>App.flight?.free&&Lab.dropIn(),KeyX:A.recover,Backspace:A.recover,KeyO:()=>this.tray(),Escape:()=>$('tray').hidden?A.menu():this.tray(false),KeyP:A.menu,KeyM:A.menu,Tab:A.ahead},reel={KeyG:1,KeyV:-1};
    addEventListener('keydown',e=>{if(this.paused()){if(/^(Escape|KeyP|KeyM)$/.test(e.code)&&!e.repeat){e.preventDefault();this.resume()}return}if(!this.driving()||e.target.matches?.('input,textarea,select')||e.metaKey||e.ctrlKey||e.altKey)return;const hold=/^(Key[WASDL]|Arrow\w+|Space|Shift\w+)$/.test(e.code),r=reel[e.code];if(!hold&&!r&&!K[e.code])return;if(e.code==='Tab'&&!$('tray').hidden)return;e.preventDefault();this.use(false);if(hold)this.keys.add(e.code);if(e.repeat)return;if(e.code==='KeyS'||e.code==='ArrowDown')this.again=true;if(r){if(this.sim.winch.on)this.reelDown(r)}else K[e.code]?.()});
    addEventListener('keyup',e=>{this.keys.delete(e.code);if(reel[e.code])this.reelUp(reel[e.code])});addEventListener('blur',()=>this.release());this.layout()}
};
