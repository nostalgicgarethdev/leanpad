# Extracts every theorem/def statement from lean/Curve.lean into lib/lean.json so the site shows the exact Lean text.
import json, re, subprocess, datetime
src = open('lean/Curve.lean').read()
out = []
lines = src.split('\n')
i = 0
while i < len(lines):
    l = lines[i]
    m = re.match(r'^(theorem|def) (\w+)', l)
    if m:
        doc = ''
        j = i - 1
        if j >= 0 and lines[j].startswith('/--'):
            doc = lines[j].strip()[3:].rstrip('-/').strip()
        stmt = [l]
        k = i
        end = lambda x: ':= by' in x or x.rstrip().endswith(':=')
        while not end(lines[k]):
            k += 1; stmt.append(lines[k])
        s = '\n'.join(stmt)
        s = s[:s.rindex(':=')].rstrip()
        if m.group(1) == 'def':
            # defs: keep full body up to blank line
            body = []
            k = i
            while k < len(lines) and lines[k].strip():
                body.append(lines[k]); k += 1
            s = '\n'.join(body)
        out.append({'kind': m.group(1), 'name': m.group(2), 'doc': doc, 'lean': s})
    i += 1
ver = subprocess.run(['lean', '--version'], capture_output=True, text=True).stdout.strip()
chk = open('lean/check.txt').read()
ok = chk.strip().endswith('exit 0') and 'sorryAx' not in chk and 'error' not in chk
axioms = sorted(set(a.strip() for l in chk.split('\n') if 'depends on axioms' in l for a in l.split('[')[1].rstrip(']').split(',')))
json.dump({'items': out, 'lean': ver, 'ok': ok, 'axioms': axioms, 'checked': datetime.datetime.now().astimezone().isoformat(timespec='minutes'), 'lines': len(lines)}, open('lib/lean.json', 'w'), indent=1)
print(ok, axioms, [o['name'] for o in out])
