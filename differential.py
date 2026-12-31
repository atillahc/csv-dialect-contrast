"""Compare deterministic, synthetic, valid CSV against Python's csv.reader."""
import csv
import io
import json
import random
import subprocess
from pathlib import Path

rng = random.Random(42)
cases = []
expected = []
for sep in ",;\t|":
    options = dict(delimiter=sep, quotechar='"', doublequote=True, escapechar=None,
                   skipinitialspace=False, quoting=csv.QUOTE_MINIMAL, strict=True,
                   lineterminator="\r\n")
    for _ in range(100):
        stream = io.StringIO(newline="")
        writer = csv.writer(stream, **options)
        for _ in range(rng.randint(1, 8)):
            writer.writerow([rng.choice(["", "a", " ç ", "🧭", "x,y;z|", '"', "a\r\nb", "a\tb"])
                             for _ in range(rng.randint(1, 7))])
        cases.append([stream.getvalue(), sep])
        stream.seek(0)
        expected.append(list(csv.reader(stream, **options)))

script = """
const {parse} = require('./parser');
const input = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(input.map(([s,d]) => parse(s,d).records.map(r=>r.fields))));
"""
actual = json.loads(subprocess.check_output(
    ["node", "-e", script], cwd=Path(__file__).parent, input=json.dumps(cases).encode()))
if actual != expected:
    raise AssertionError("CSV field values differ")
print(len(cases), "synthetic cases matched")
