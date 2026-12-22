"""Check chapter sources and the built site for problems the build does not catch.

  python3 tools/check_text.py [site_dir] [files...]

Source checks (zh/**/*.md, or the files given; chapters at status outline are skipped):
  - an @-reference glued to a Chinese character ("见@sec-tasks"), which renders as literal text
  - em dashes, straight double quotes in Chinese prose, leftover plan text
  - words that show the writing process, an author speaking of himself, a reader told what
    to feel, "obviously"
  - the book's fixed terms (成功率, not 通过率; 轨迹, not 执行记录; 评审模型, not 裁判模型)
Built-site checks (site_dir, default _site):
  - a literal "@sec-", "@fig-", ... or a citation key left in a page's text
  - a literal "**" left in a page's text (a bold that did not close)
  - text shaped like an email address (name@1.2.3), even in code: Cloudflare's email
    obfuscation turns it into "[email protected]" for readers without JavaScript
Exit status 1 when anything is reported.
"""
import re, sys, os, glob, html

args = sys.argv[1:]
site = args[0] if args and os.path.isdir(args[0]) else '_site'
files = [a for a in args if a.endswith('.md')] or sorted(glob.glob('zh/**/*.md', recursive=True))
problems = 0

def report(where, msg, text=''):
    global problems
    problems += 1
    print(f'{where}: {msg}' + (f'  «{text.strip()[:70]}»' if text else ''))

# Words that show the writing process, the author, or a verdict handed to the reader.
VOICE = [
    (r'大纲|工作稿|原目录|执笔者|计划值|发布底线|评审(?:者)?(?:建议|意见)|本章原本', 'the writing process shows through'),
    (r'笔者|我认为|我们认为|在我看来', 'the author speaking of himself; write 本书 or state the claim'),
    (r'不难看出|不难发现|毋庸置疑|毫无疑问', 'tells the reader a step is obvious; drop it or show the step'),
    (r'有趣的是|令人惊讶|令人吃惊|值得注意的是|值得一提的是|需要指出的是|不得不说', 'tells the reader what to feel or notice; state the fact'),
    (r'换句话说，|总而言之|综上所述|一言以蔽之', 'a filler connective; say the point'),
]
# The book's fixed terms (zh/appendix/g-glossary.md): a word the glossary rejects, and
# the word to write instead.
TERMS = [
    (r'通过率', '成功率（“通过”只用于测试和门禁）'),
    (r'任务完成率|完成率(?!，)', '成功率'),
    (r'执行记录|运行日志', '执行日志或轨迹'),
    (r'(?<!一次评估)运行(?=次数|之间)', '试验（trial），不用“运行”指一次尝试'),
    (r'长任务(?!务)', '长时程任务'),
    (r'对手方', '模拟角色或交易对方'),
    (r'重采样', '自助法'),
    (r'任务属性', '项目属性'),
    (r'七个维度', '七个项目属性'),
    (r'裁判模型|评判模型|LLM 裁判|LLM-as-a-judge(?!”)', '评审模型'),
    (r'(?<!评审)(?<!代码)(?<!基准)评审员', '评分者'),
    (r'可信度系数|信度系数为.*可靠', '信度'),
    (r'红队测评|红队评测', '红队测试'),
    (r'沙盒', '沙箱'),
    (r'脚手架', 'agent harness'),
]


for f in files:
    src = open(f, encoding='utf8').read()
    status = re.search(r'^status:\s*(\w+)', src, re.M)
    if status and status.group(1) == 'outline':
        continue
    body = re.sub(r'^---\n.*?\n---\n', lambda m: '\n' * m.group(0).count('\n'), src, count=1, flags=re.S)
    in_code = False
    for i, line in enumerate(body.split('\n'), 1):
        if re.match(r'\s*(```|~~~)', line):
            in_code = not in_code
            continue
        if in_code:
            continue
        text = re.sub(r'`[^`]*`', '', line)
        text = re.sub(r'\$[^$]*\$', '', text)
        where = f'{f}:{i}'
        if re.search(r'[一-鿿A-Za-z0-9_.\-]@[a-z]', text):
            report(where, '@-reference glued to the text before it; put a space before @', text)
        # A single dash joining two terms (组织—公众关系) is a connector, not a 破折号.
        # A dash inside a quoted title (《如虎添翼——记……》) is the title's own.
        bare = re.sub(r'《[^》]*》', '', text)
        if '——' in bare or re.search(r'(?<![一-鿿])—|—(?![一-鿿])', bare):
            report(where, 'em dash', text)
        if re.match(r'\s*计划：', text) or '计划中的图' in text or '（计划）' in text:
            report(where, 'leftover plan text', text)
        if not re.match(r'\s*(:::|\||<)', text) and re.search(r'[一-鿿]"|"[一-鿿]', text):
            report(where, 'straight double quote in Chinese prose; use “ ”', text)
        m = re.search(r'\[-?@[^\]]+\]\s*（\s*@(?:sec|fig|tbl|eq|exr|def|ex|thm|alg)-[^）]*）|（\s*@(?:sec|fig|tbl|eq|exr|def|ex|thm|alg)-[^）]*）\s*\[-?@[^\]]+\]', text)
        if m:
            report(where, 'cross-reference bracket next to a citation; move the cross-reference into the sentence', m.group(0))
        for pat, msg in VOICE:
            m = re.search(pat, text)
            if m:
                report(where, f'"{m.group(0)}": {msg}', text)
        for pat, want in TERMS:
            m = re.search(pat, text)
            # A line that uses the fixed term may name the other word while explaining it
            # (伪草根运动 takes its English name from a brand of 人造草皮).
            if m and want.split('（')[0] not in text:
                report(where, f'"{m.group(0)}": write {want}', text)

for p in sorted(glob.glob(os.path.join(site, '**/*.html'), recursive=True)):
    s = open(p, encoding='utf8').read()
    s = re.sub(r'<(script|style)\b.*?</\1>', '', s, flags=re.S)
    for m in re.finditer(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+', re.sub(r'<[^>]+>', '', s)):
        report(os.path.relpath(p, site), 'email-shaped text; Cloudflare hides it from readers without JavaScript', m.group(0))
    s = re.sub(r'<(pre|code)\b.*?</\1>', '', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = html.unescape(s)
    for m in re.finditer(r'(?<![\w.])@(sec|exr|tbl|fig|eq|def|ex|thm|alg)-[\w-]+|(?<![\w.\-/])@[a-z][a-z0-9]+(?:1[5-9]|20)\d\d[a-z0-9]*', s):
        report(os.path.relpath(p, site), 'unresolved reference in page text', m.group(0))
    for m in re.finditer(r'.{0,12}\*\*.{0,12}', s):
        report(os.path.relpath(p, site), 'literal ** in page text; move 。？！ outside the bold', m.group(0))

if problems:
    print(f'{problems} problem(s)')
    sys.exit(1)
print('ok')
