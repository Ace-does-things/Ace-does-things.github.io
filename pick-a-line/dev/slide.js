// for the tests: put a slider that clicks between sizes on the one with this name, and let go of it. False if none of them has it
window.slideTo=n=>{for(const s of document.querySelectorAll('.notch input')){const i=s.stops.indexOf(n);if(i<0)continue;s.value=i;for(const k of['input','change'])s.dispatchEvent(new Event(k,{bubbles:true}));return true}return false};
