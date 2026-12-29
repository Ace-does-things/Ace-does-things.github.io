/* Who's driving in the film. It's the same one that drives in the game now (driver.js), hat and all, and view.update() already moves them. This only makes sure there's one in the seat.
   arms: only those, for looking out through their eyes. hands: how far down from the top of the wheel they hold it, in radians */
"use strict";
const driver=(v,{arms=false,hands}={})=>{if(arms||!v.driver)v.driver=new Driver(v,{arms,...(hands?{hold:hands}:{})});const d=v.driver;/* the game skips every other frame. A film can't */d.eager=true;d.mesh.turn=()=>{};return d.mesh};
