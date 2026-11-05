#!/usr/bin/env python3
import argparse
import shutil
from pathlib import Path

parser = argparse.ArgumentParser(description='Copy the teaching site starter (agent-loop-demo UI).')
parser.add_argument('--output', required=True, type=Path)
parser.add_argument('--dry-run', action='store_true')
args = parser.parse_args()
target = args.output.expanduser().absolute()
source = Path(__file__).resolve().parents[1] / 'assets' / 'site'
if target.is_symlink() or (target.exists() and (not target.is_dir() or any(target.iterdir()))):
    parser.error('Output must be a new or empty directory; existing files are preserved.')
if args.dry_run:
    print(f'Would copy {source} to {target}; no files written.')
else:
    shutil.copytree(source, target, dirs_exist_ok=True)
    print(f'Created {target}. Author course.json and cases/, then pnpm install && pnpm dev. Sample case: cases/01-atomic-change.')
