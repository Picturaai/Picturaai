import subprocess
for name,d,sw,cl in [('desktop',44,[4,11,15,21.8,24,29.2,32,34.5,38],[4.55,5.03,5.51,6.2,12.4,17.3,24.6,33,35]),('mobile',30,[3,7,10,15.5,17.5,21.25,24,26],[3.55,4.03,4.51,5.2,8.4,12.3,18.1,25.2])]:
 cmd=['ffmpeg','-v','error','-y','-stream_loop','-1','-i','assets/eko-midnight.mp3']
 fs=[f'[0:a]atrim=duration={d},asetpts=PTS-STARTPTS,volume=0.65[bed]'];labs=['[bed]'];i=1
 for typ,times,vol in [('whoosh',sw,.27),('click',cl,.45)]:
  for t in times:
   cmd+=['-i',name+'/assets/'+typ+'.mp3'];fs.append(f'[{i}:a]adelay={int(t*1000)}|{int(t*1000)},volume={vol}[a{i}]');labs.append(f'[a{i}]');i+=1
 fs.append(''.join(labs)+f'amix=inputs={i}:duration=first:normalize=0,afade=t=in:d=0.1,afade=t=out:st={d-.7}:d=0.7,loudnorm=I=-16:TP=-1.5:LRA=9[out]')
 cmd+=['-filter_complex',';'.join(fs),'-map','[out]','-t',str(d),'-c:a','aac','-b:a','192k',name+'/assets/music.m4a']
 subprocess.run(cmd,check=True)
