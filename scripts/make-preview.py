# Laver en kopi af web-buildet til forhåndsvisning: ingen stier med "_", og alle filer findes ud fra sidens egen mappe
import os,re,glob,shutil,sys
os.chdir(sys.argv[1])
src='_expo/static/js/web'; os.makedirs('x',exist_ok=True); ren={}
for f in os.listdir(src):
  n=f.lstrip('_'); shutil.move(os.path.join(src,f),os.path.join('x',n)); ren[f]=n
shutil.rmtree('_expo')
for f in glob.glob('x/*.js'):
  t=open(f).read()
  t=re.sub(r'(["\'])/assets/', lambda m: 'window.__B+'+m.group(1)+'assets/', t)
  open(f,'w').write(t)
s=open('index.html').read()
for old,new in ren.items(): s=s.replace('/_expo/static/js/web/'+old,'x/'+new)
inj='<script>window.__B=location.href.split(/[?#]/)[0].replace(/[^/]*$/,"")</script>'
s=s.replace('<meta charset="utf-8" />','<meta charset="utf-8" />'+inj,1).replace('href="/favicon.ico"','href="favicon.ico"').replace('<html lang="en">','<html lang="da">')
open('index.html','w').write(s)
print('ok')
