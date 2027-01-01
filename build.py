"""Build the self-contained web app and its vector brand assets."""
import base64
import json
from pathlib import Path

p = Path(__file__).resolve().parent
def read(path):
    return (p / path).read_text(encoding="utf8")

def inside(svg):
    return svg.partition(">")[2].rsplit("</svg>", 1)[0]

mark = read("brand/mark.svg")
word = read("brand/wordmark.svg")
logo = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 236 64" role="img" aria-label="像素泥">'
        '<g>'+inside(mark)+'</g><g transform="translate(72 6.4) scale(.8)" fill="#111C35">'+inside(word)+'</g></svg>')
(p/"brand/xiangsuni.svg").write_text(logo, encoding="utf8")
(p/"brand/xiangsuni-inverse.svg").write_text(logo.replace('#111C35','#FFFFFF').replace('#142CAB','#405FE6').replace('#284CEF','#7893FF').replace('#819DFF','#D7E3FF'), encoding="utf8")
mono = logo.replace('#284CEF','#111C35').replace('#819DFF','#111C35').replace('#142CAB','#111C35')
(p/'brand/xiangsuni-mono.svg').write_text(mono,encoding='utf8')
(p/'brand/xiangsuni-white.svg').write_text(mono.replace('#111C35','#FFFFFF'),encoding='utf8')
favicon = "data:image/svg+xml;base64,"+base64.b64encode(mark.encode()).decode()
css = 'const leadCSS='+json.dumps(read('src/lead.css'),ensure_ascii=False)+',brandCSS='+json.dumps(read('src/brand.css'),ensure_ascii=False)+';'
js = '\n'.join([css,'const providers='+read('src/providers.json')+';','const brandIcon='+json.dumps(mark)+';',*(read('src/'+file+'.js') for file in ['lead','engine','reference','selection','versions','studio','settings'])])
built = (read('src/shell.html').replace('/*STYLE*/',read('src/studio.css')+'\n'+read('src/workbench.css')).replace('/*SCRIPT*/',js.replace('</script>','<\\/script>'))
         .replace('<!--LOGO-->',logo).replace('@@FAVICON@@',favicon).replace('<!--SKY-->',read('src/sky.svg')))
(p/'index.html').write_text(built,encoding='utf8')
