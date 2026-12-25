# Joins page.html, street.js (the 3D street) and app.js (controls and scroll) into ../index.html
import re,os
d=os.path.dirname(os.path.abspath(__file__))+'/';r=lambda f:open(d+f,encoding='utf-8').read()
h=r('page.html').replace('{{street}}',r('street.js')).replace('{{app}}',r('app.js'))
# remove the screenshot hooks
h=re.sub(r'\nwindow\.__at=.*','',h).replace('if(!window.__quiet)','').replace('if(!window.__still)requestAnimationFrame(tick);else on=false','requestAnimationFrame(tick)')
open(d+'../index.html','w',encoding='utf-8').write(h)
