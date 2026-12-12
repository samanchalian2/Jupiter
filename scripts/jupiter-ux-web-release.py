"""Publish only Jupiter Web assets to the pinned Preview/Main release roots."""
import argparse
import hashlib
import io
import json
import pathlib
import re
import shlex
import subprocess
import sys
import tarfile

import paramiko

ROOT = pathlib.Path(__file__).resolve().parents[1]
TARGETS = {
    'preview': {
        'host': '172.20.190.16', 'root': '/opt/jupiter',
        'link': 'ip-preview', 'web': 'apps/web/dist',
        'origin': 'http://172.20.190.16:8088', 'port': 13000,
    },
    'main': {
        'host': '130.185.74.112', 'root': '/srv/jupiter',
        'link': 'current', 'web': 'web',
        'origin': 'https://jupiter.arandi.io', 'port': 3100,
    },
}


def connect(host):
    protected = ROOT / 'securedata'
    config = (protected / 'secureinfo.md').read_text(encoding='utf-8-sig')
    pattern = rf'^Host:\s*{re.escape(host)}[ \t]*\r?\nUsername:[ \t]*root[ \t]*\r?\nPassword:[ \t]*([^\r\n]+)'
    result = re.search(pattern, config, re.MULTILINE)
    if not result:
        raise RuntimeError('No matching protected deployment record')
    client = paramiko.SSHClient()
    client.load_system_host_keys()
    client.load_host_keys(str(protected / 'deploy-known-hosts'))
    client.set_missing_host_key_policy(paramiko.RejectPolicy())
    client.connect(host, username='root', password=result[1].strip().strip('`'),
                   allow_agent=False, look_for_keys=False, timeout=12,
                   auth_timeout=12, banner_timeout=12)
    return client


def remote(client, source, *args):
    command = 'bash -s -- ' + shlex.join(args)
    stdin, stdout, stderr = client.exec_command(command, timeout=90)
    stdin.write(source)
    stdin.channel.shutdown_write()
    output = stdout.read().decode().strip()
    message = stderr.read().decode().strip()
    if stdout.channel.recv_exit_status():
        raise RuntimeError('Remote verification failed: ' + (message or output or 'unknown failure'))
    return output


GUARDS = r'''
set -euo pipefail
root=$1
link=$2
web=$3
port=$4
runtime=$(readlink -f "$root/$link")
test "$runtime" = "$root/releases/assist-routing-20261107"
dist=$(readlink -f "$runtime/$web")
case "$dist" in "$runtime/"*) ;; *) echo "Unexpected static root" >&2; exit 2;; esac
test -f "$dist/index.html"
test -d "$dist/assets"
test -z "$(find "$dist/assets" -type l -print -quit)"
'''
READY = r'''
curl --silent --fail --max-time 8 "http://127.0.0.1:$port/api/v1/health/ready" >/dev/null
'''
DISK_GUARD = r'''
# Do not spend the filesystem's reserved blocks using root's privileges.
# Leave headroom for the staged bundle, expanded files, rollback tar and logs.
for path in "$root" "$dist" "$root/backups"; do
  available_kib=$(df -Pk "$path" | awk 'END { print $4 }')
  if ! [[ "$available_kib" =~ ^[0-9]+$ ]] || (( available_kib < 65536 )); then
    printf 'Insufficient space on %s: require at least 64 MiB available\n' "$path" >&2
    exit 3
  fi
done
'''
PROBE = GUARDS + READY + r'''
printf 'Runtime: %s\nStatic root: %s\n' "$runtime" "$dist"
printf 'Current index: '; sha256sum "$dist/index.html" | cut -d' ' -f1
df -Pm "$dist" | awk 'END { print "Free MiB: "$4 }'
'''
STAGE = GUARDS + READY + DISK_GUARD + r'''
umask 077
mktemp -d "$root/.ux-web-XXXXXXXX"
'''
PUBLISH = GUARDS + DISK_GUARD + r'''
archive=$5
expected=$6
backup=$7
previous=$8
case "$archive" in "$root"/.ux-web-*/release.tar.gz) ;; *) exit 2;; esac
stage=$(dirname "$archive")
test "$(sha256sum "$archive" | cut -d' ' -f1)" = "$expected"
test "$(sha256sum "$dist/index.html" | cut -d' ' -f1)" = "$previous"
mkdir "$stage/dist"
tar -xzf "$archive" -C "$stage/dist" --no-same-owner --no-same-permissions
test -f "$stage/dist/index.html"
test -d "$stage/dist/assets"
test -z "$(find "$stage/dist" -type l -print -quit)"
umask 077
test -d "$root/backups"
test ! -e "$root/backups/$backup"
tar -C "$dist" -cf "$root/backups/$backup" .
tar -tf "$root/backups/$backup" | grep -Fx './index.html' >/dev/null
chmod -R a+rX "$stage/dist"
# Keep old hashed assets for users with already opened tabs. Publish the
# entry point only once its new hashed dependencies are at their final paths.
for asset in "$stage"/dist/assets/*; do
  name=$(basename "$asset")
  test -f "$asset"
  if test -e "$dist/assets/$name"; then cmp -s "$asset" "$dist/assets/$name"
  else install -m 0644 "$asset" "$dist/assets/$name"; fi
done
install -m 0644 "$stage/dist/index.html" "$dist/.ux-index-new"
mv -T "$dist/.ux-index-new" "$dist/index.html"
printf 'Backup: %s\n' "$root/backups/$backup"
printf 'Index: '; sha256sum "$dist/index.html" | cut -d' ' -f1
'''
ROLLBACK = GUARDS + r'''
backup=$5
test -f "$root/backups/$backup"
tar -xOf "$root/backups/$backup" ./index.html > "$dist/.ux-index-rollback"
test -s "$dist/.ux-index-rollback"
chmod 0644 "$dist/.ux-index-rollback"
mv -T "$dist/.ux-index-rollback" "$dist/index.html"
'''


def digest(value):
    return hashlib.sha256(value).hexdigest()


def web_get(origin, path):
    result = subprocess.run(
        ['curl', '--silent', '--show-error', '--fail', '--retry', '2',
         '--retry-delay', '1', '--connect-timeout', '5', '--max-time', '12',
         '--header', 'Cache-Control: no-cache', origin + path],
        capture_output=True, check=False, timeout=45,
    )
    if result.returncode:
        raise RuntimeError(f'Edge request failed ({result.returncode}): {path}')
    return result.stdout


def bundle():
    dist = ROOT / 'apps/web/dist'
    assets = sorted(p for p in (dist / 'assets').iterdir() if p.is_file())
    index = dist / 'index.html'
    if not index.is_file() or not assets:
        raise RuntimeError('Web production build is missing')
    if any(p.is_symlink() for p in [index, *assets]):
        raise RuntimeError('Symlink in Web artifact')
    result = io.BytesIO()
    with tarfile.open(fileobj=result, mode='w:gz') as archive:
        archive.add(index, arcname='index.html', recursive=False)
        for asset in assets:
            archive.add(asset, arcname='assets/' + asset.name, recursive=False)
    return result.getvalue(), index.read_bytes(), assets


def edge_verify(target, expected_index, assets):
    for path in ('/', '/platform?section=orgs'):
        if web_get(target['origin'], path) != expected_index:
            raise RuntimeError('Edge index differs from published build')
    for asset in assets:
        if web_get(target['origin'], '/assets/' + asset.name) != asset.read_bytes():
            raise RuntimeError('Edge asset differs from published build')
    web_get(target['origin'], '/api/v1/health/ready')


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('target', choices=TARGETS)
    cli.add_argument('action', choices=['probe', 'publish', 'verify', 'rollback'])
    cli.add_argument('release', nargs='?')
    options = cli.parse_args()
    target = TARGETS[options.target]
    args = [target['root'], target['link'], target['web'], str(target['port'])]
    if options.action == 'verify':
        _, index, assets = bundle()
        edge_verify(target, index, assets)
        print(json.dumps({'target': options.target, 'edge_verified': True,
                          'index_sha256': digest(index), 'asset_files': len(assets)}))
        return
    if options.action != 'probe' and not re.fullmatch(r'ux-\d{8}-[a-f0-9]{7,12}', options.release or ''):
        cli.error('A scoped UX release ID is required')
    with connect(target['host']) as client:
        if options.action == 'probe':
            print(remote(client, PROBE, *args))
            print('Edge index:', digest(web_get(target['origin'], '/')))
            return
        backup = f'{options.release}-before.tar'
        if options.action == 'rollback':
            remote(client, ROLLBACK, *args, backup)
            print('Rolled back index; existing assets kept.')
            return
        contents, expected_index, assets = bundle()
        previous = digest(web_get(target['origin'], '/'))
        stage = remote(client, STAGE, *args)
        if not re.fullmatch(re.escape(target['root']) + r'/\.ux-web-[a-zA-Z0-9]+', stage):
            raise RuntimeError('Staging path rejected')
        archive = stage + '/release.tar.gz'
        with client.open_sftp() as sftp:
            sftp.putfo(io.BytesIO(contents), archive, file_size=len(contents))
        print(remote(client, PUBLISH, *args, archive, digest(contents), backup, previous))
        try:
            edge_verify(target, expected_index, assets)
        except Exception:
            remote(client, ROLLBACK, *args, backup)
            raise
        print(json.dumps({'target': options.target, 'edge_verified': True,
                          'index_sha256': digest(expected_index), 'asset_files': len(assets)}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'{type(error).__name__}: {error}', file=sys.stderr)
        sys.exit(1)
