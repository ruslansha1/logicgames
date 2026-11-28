# Собирает приложение в корне репозитория из файлов src/:
#   index.html          — разметка и стили (без кода игр, чтобы запуск был быстрым)
#   js/core.js          — общее: профили, достижения, задача дня, переключатель игр
#   js/e-<игра>.js      — движок игры (генератор, решатель); его же грузит фоновый поток
#   js/a-<игра>.js      — интерфейс игры; движок и интерфейс грузятся, когда игру открывают
#   js/worker.js        — фоновый поток для генераторов
#   sw.js               — офлайн-кэш; версия считается по содержимому файлов
import hashlib, json, pathlib
src = pathlib.Path(__file__).parent
root = src.parent
out = root / 'js'
out.mkdir(exist_ok=True)
read = lambda p: (src / p).read_text()

# порядок важен: общее, профили и достижения, генерация, задача дня, список игр, переключатель
CORE = ['common.js', 'profile.js', 'achievements.js', 'dailygen.js', 'gen.js', 'daily.js', 'games.js', 'shell.js', 'boot.js']
ENGINES = {'suguru': 'engine.js', 'sudoku': 'sudoku-engine.js', 'killer': 'killer-engine.js', 'nonogram': 'nonogram-engine.js'}
APPS = {'suguru': 'app.js', 'sudoku': 'sudoku-app.js', 'killer': 'killer-app.js', 'nonogram': 'nonogram-app.js'}

def strip_exports(code):
    lines = [l for l in code.split('\n') if not l.startswith("if (typeof module !== 'undefined') module.exports")]
    return '\n'.join(lines)

files = {'js/core.js': '\n'.join(read(p) for p in CORE), 'js/worker.js': read('worker.js'), 'js/dailygen.js': read('dailygen.js')}
for g, f in ENGINES.items(): files[f'js/e-{g}.js'] = strip_exports(read(f))
for g, f in APPS.items(): files[f'js/a-{g}.js'] = read(f)

top = read('top.html')
i = top.index('<div id="splash"')
head = top[:i].replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
head = head.replace('<meta name="apple-mobile-web-app-capable" content="yes">', '''<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#f1eff8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14122a" media="(prefers-color-scheme: dark)">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">''')
head = head.replace('html, body { height: 100%; }', '''html, body { height: 100%; }
:root { color-scheme: light; padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); box-sizing: border-box; }
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }''').replace('body {\n  background', 'body {\n  margin: 0;\n  background', 1)

# версия: хэш всех файлов приложения (кроме index.html, куда она вписывается)
STATIC = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'] + sorted(f'fonts/{f.name}' for f in (root / 'fonts').glob('*.woff2'))
h = hashlib.sha1()
for name in sorted(files): h.update(name.encode()); h.update(files[name].encode())
h.update(head.encode()); h.update(top[i:].encode())
for name in STATIC: h.update((root / name).read_bytes())
ver = h.hexdigest()[:10]

doc = f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{head.strip()}
<script src="js/core.js?v={ver}" defer></script>
</head>
<body>
{top[i:].strip()}
</body>
</html>
'''
(root / 'index.html').write_text(doc)
for name, code in files.items(): (root / name).write_text(code)
# лишние файлы прошлых сборок
for f in out.glob('*.js'):
    if f'js/{f.name}' not in files: f.unlink()
sw = read('sw-template.js').replace('__VERSION__', ver).replace('__FILES__', json.dumps(['./', 'index.html'] + sorted(files) + STATIC))
(root / 'sw.js').write_text(sw)
print('версия', ver, '· index.html', len(doc) // 1024, 'КБ · core', len(files['js/core.js']) // 1024, 'КБ')
