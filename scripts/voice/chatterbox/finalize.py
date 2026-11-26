import os, subprocess, json, shutil
ASSETS='/home/claude/femmecare-app/apps/mobile/assets/audio'
OLD='/tmp/vs/soft'
OUT='/tmp/vs/final'
src={'tr':['/tmp/cbt/cnt_tr','/tmp/cbt/tr2'],'en':['/tmp/cbt/cnt_en','/tmp/cbt/en2']}
use={'tr':['inhale','exhale','hold','squeeze','release','rest','start','nextSet','done','n1','n2','n3'],
     'en':['inhale','exhale','hold','squeeze','release','rest','start','nextSet','done','n1','n2','n3']}
for lang in src:
    os.makedirs(f'{OUT}/{lang}',exist_ok=True)
    for f in os.listdir(f'{OLD}/{lang}'):
        shutil.copy(f'{OLD}/{lang}/{f}', f'{OUT}/{lang}/{f}')
    for k in use[lang]:
        p=None
        if k in ('n1','n2','n3'):
            p=f'{src[lang][0]}/{k}.wav'
        else:
            p=f'{src[lang][1]}/{k}.wav'
        num=k.startswith('n')
        tmp=f'/tmp/vs/{lang}_{k}.wav'
        af=('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,'
            'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.10,areverse,'
            'highpass=f=70,highshelf=f=7000:g=-2,afade=t=in:d=0.025,apad=pad_dur=0.12')
        subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-af',af,'-ar','44100','-ac','1',tmp],check=True)
        d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',tmp],capture_output=True,text=True).stdout)
        det=subprocess.run(['ffmpeg','-hide_banner','-i',tmp,'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr
        peak=float(det.split('max_volume:')[1].split('dB')[0])
        tgt=-6.5 if num else -3.0
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-af',f'afade=t=out:st={max(0,d-0.2):.3f}:d=0.2,volume={tgt-peak:.2f}dB','-b:a','96k',f'{OUT}/{lang}/{k}.mp3'],check=True)
        os.remove(tmp)
        print(lang,k,round(d,2))
