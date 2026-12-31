// how the game looks to somebody who's put the dev password in: all eleven of Corin's rigs in the garage. It only sets what lab.js already checks against
try{if(!localStorage.getItem('line-lab'))localStorage.setItem('line-lab','"f36c02632bd8141e127529ea669c84da9025c73a4987bab33e4a2b57a628117e"')}catch{}
<<<<<<< HEAD
// and they've already been told about signing in, or the note about it would sit on top of whatever a test wants to press. dev/account.mjs is the one that checks the note
try{if(!localStorage.getItem('line-pal-hail'))localStorage.setItem('line-pal-hail','1')}catch{}
=======
// and they've already seen the screen asking playtesters to sign in, so it isn't in the way (dev/account.mjs tests that one)
try{localStorage.setItem('line-pal-hail','1')}catch{}
>>>>>>> origin/main
