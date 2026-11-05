import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


class PortableTests(unittest.TestCase):
    def test_build_execute_and_fail_closed(self):
        node = os.environ.get('TEACHING_NODE') or shutil.which('node')
        self.assertIsNotNone(node)
        skill = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'course'
            scaffold = [os.sys.executable, str(skill / 'scripts/scaffold.py'), '--output', str(target)]
            subprocess.run(scaffold + ['--dry-run'], check=True, capture_output=True)
            self.assertFalse(target.exists())
            subprocess.run(scaffold, check=True, capture_output=True)
            def run(script):
                return subprocess.run([node, script], cwd=target, capture_output=True, text=True, timeout=15)
            self.assertEqual(run('tools/build.mjs').returncode, 0)
            self.assertEqual(run('tools/validate.mjs').returncode, 0)
            self.assertNotEqual(subprocess.run(scaffold, capture_output=True).returncode, 0)
            self.assertEqual(subprocess.run([node, 'tools/build.mjs', '--dry-run'], cwd=target, capture_output=True).returncode, 0)
            self.assertEqual(subprocess.run([node, 'tools/build.mjs', '--only', '01-atomic-change'], cwd=target, capture_output=True).returncode, 0)
            runtime = target / 'site/app.js'
            runtime.write_text(runtime.read_text() + '\n')
            self.assertNotEqual(run('tools/validate.mjs').returncode, 0)
            self.assertNotEqual(subprocess.run([node, 'tools/build.mjs', '--only', '01-atomic-change'], cwd=target, capture_output=True).returncode, 0)
            self.assertEqual(run('tools/build.mjs').returncode, 0)
            course = json.loads((target / 'course.json').read_text())
            course['lessons'][0]['experiments'][0]['expected'] = 'wrong-result'
            (target / 'course.json').write_text(json.dumps(course))
            self.assertEqual(run('tools/build.mjs').returncode, 0)
            self.assertNotEqual(run('tools/validate.mjs').returncode, 0)
            course['lessons'][0]['experiments'][0]['expected'] = 'published'
            course['title'] = '</script><script>alert(1)</script>'
            (target / 'course.json').write_text(json.dumps(course))
            self.assertEqual(run('tools/build.mjs').returncode, 0)
            page = (target / 'dist/index.html').read_text()
            self.assertNotIn('</script><script>alert', page)
            engine = target / 'cases/lib/engine.mjs'
            engine.write_text(engine.read_text().replace('pass:', 'pass: false &&'))
            self.assertEqual(run('tools/build.mjs').returncode, 0)
            self.assertNotEqual(run('tools/validate.mjs').returncode, 0)


if __name__ == '__main__':
    unittest.main()
