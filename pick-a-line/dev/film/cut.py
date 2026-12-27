"""Cut the opening film together: python3 dev/film/cut.py SHOTS_DIR [WATCH.mp4]
SHOTS_DIR is where film.mjs roll put the shots. Run dev/sound/northline_fx.py first for the sounds.
Makes film/northline.mp4 (picture only) and film/sounds.mp4. film/music.mp4 is Corin's own take, and dev/sound/bring_northline.py is what makes that.
WATCH is everything in one file, for sending to somebody."""
import os,subprocess,sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__));OUT=HERE+'/../../film/';sys.path.insert(0,HERE+'/../sound')
# 80 beats a minute, so a bar is three seconds and every cut lands on a beat
ORDER='map air wheel trees slide bridge tower fire granite red snow lake q1 q2 q6 q5 q4 q3 q7 ice top'.split()
FRAMES=dict(zip(ORDER,[144,144,72,72,108,108,72,144,72,72,72,72,9,9,9,9,9,9,18,144,288]))
def run(*a):subprocess.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
def count(f):return int(subprocess.run(['ffprobe','-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',f],capture_output=True,text=True,check=True).stdout.strip().strip(','))
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    src=sys.argv[1]
    for s in ORDER:
        n=count(f'{src}/{s}.mp4')
        if n!=FRAMES[s]:sys.exit(f'{s} is {n} frames, not {FRAMES[s]}')
    l=tempfile.NamedTemporaryFile('w',suffix='.txt',delete=False);l.write(''.join(f"file '{os.path.abspath(src)}/{s}.mp4'\n" for s in ORDER));l.close()
    at=0;cuts=[]
    for s in ORDER:cuts.append(f'{at/24:.4f}');at+=FRAMES[s]
    tags=['-profile:v','high','-aq-mode',3,'-force_key_frames',','.join(cuts),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart']
    # the game's copy has to come down over a phone's signal, so it's smaller and the grain comes off. Grain is most of the weight
    run('-f','concat','-safe',0,'-i',l.name,'-an','-vf','hqdn3d=2.4:1.8:5:5,scale=1600:-2:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','medium','-crf',os.environ.get('CRF','24'),'-maxrate','3600k','-bufsize','6M',*tags,OUT+'northline.mp4')
    import numpy as np
    from band import save
    fx=np.load('/tmp/northline-fx.npy');save(OUT+'sounds.mp4',fx,'128k')
    if len(sys.argv)>2:
        big=tempfile.mktemp('.mp4');run('-f','concat','-safe',0,'-i',l.name,'-an','-vf','hqdn3d=1.2:1:2:2,format=yuv420p','-c:v','libx264','-preset','medium','-crf','23','-maxrate','5M','-bufsize','8M',*tags,big)
        run('-i',big,'-i',OUT+'music.mp4','-i',OUT+'sounds.mp4','-filter_complex','[1:a][2:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=.93:level=0,atrim=0:73.5[a]','-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','224k','-movflags','+faststart',sys.argv[2]);os.remove(big)
    for f in sorted(os.listdir(OUT)):print(f,round(os.path.getsize(OUT+f)/1e6,1),'MB')
