"""Create only a new synthetic UX acceptance organization using Preview APIs."""
import http.cookiejar
import json
import re
import secrets
import sys
import uuid
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, HTTPCookieProcessor, Request, build_opener

ROOT = Path(__file__).resolve().parent.parent
BASE = 'http://172.20.190.16:8088/api/v1'
DEST = ROOT / '.local/ux-preview-org-roles.json'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Session:
    def __init__(self):
        self.opener = build_opener(NoRedirect(), HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.token = None

    def call(self, operation, path, body=None, org=None, key=None):
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        if org:
            headers['X-Organization-Id'] = org
        if key:
            headers['Idempotency-Key'] = key
        try:
            request = Request(BASE + path, None if body is None else json.dumps(body).encode(), headers)
            with self.opener.open(request, timeout=15) as response:
                return json.load(response)
        except HTTPError as error:
            raise RuntimeError(f'{operation}: HTTP {error.code}') from None

    def login(self, email, password):
        result = self.call('Login', '/auth/login', {'identifier': email, 'password': password})
        self.token = result.get('accessToken')
        return result

    def logout(self):
        if self.token:
            self.call('Logout', '/auth/logout', {})
            self.token = None


def password():
    return 'Jp!' + secrets.token_urlsafe(27)


def prepare_sla():
    entries = json.loads(DEST.read_text(encoding='utf-8'))
    entry, = [item for item in entries if item['role'] == 'ORG_OWNER']
    assert re.fullmatch(r'ux-acceptance-[0-9a-f]{10}', entry['slug'])
    suffix = entry['slug'].removeprefix('ux-acceptance-')
    assert entry['identifier'] == f'org_owner.{suffix}@example.test'
    session = Session()
    try:
        auth = session.login(entry['identifier'], entry['password'])['user']
        assert auth['platformAdmin'] is False
        member, = auth['memberships']
        assert member['organization_slug'] == entry['slug'] and member['organization_status'] == 'active'
        assert sorted(member['role_codes']) == ['ORG_ADMIN', 'ORG_OWNER']
        org_id = member['organization_id']
        existing = session.call('Read SLA policies', '/sla/policies', org=org_id)
        assert not any(policy['priority'] == 'HIGH' for policy in existing)
        expected = {'name': 'آزمون SLA ژوپیتر', 'priority': 'HIGH', 'firstResponseMinutes': 60,
                    'resolutionMinutes': 240, 'warningMinutes': 15, 'escalationRole': 'SUPERVISOR', 'isActive': True}
        for minutes in (60, 75, 60):
            expected['firstResponseMinutes'] = minutes
            changed = session.call('Save synthetic SLA policy', '/sla/policies', expected, org_id)
            assert changed['first_response_minutes'] == minutes and changed['priority'] == 'HIGH'
        current, = [policy for policy in session.call('Read back SLA policy', '/sla/policies', org=org_id) if policy['priority'] == 'HIGH']
        assert current['first_response_minutes'] == 60 and current['name'] == expected['name']
        print('Synthetic HIGH SLA baseline saved, edited, restored and verified.')
    finally:
        session.logout()


def main():
    if DEST.exists():
        raise RuntimeError('Existing fixture manifest; refusing to overwrite or create duplicates')
    assert DEST.parent.is_dir()
    local = (ROOT / 'securedata/secureinfo.md').read_text(encoding='utf-8-sig')
    match = re.search(r'Username:\s*admin@jupiter\.local\s*\nPassword:\s*([^\r\n]+)', local)
    if not match:
        raise RuntimeError('Dedicated local Preview admin entry missing')
    suffix = secrets.token_hex(5)
    slug = 'ux-acceptance-' + suffix
    entries = []
    admin = Session()
    sessions = [admin]
    try:
        auth = admin.login('admin@jupiter.local', match.group(1).strip().strip('`'))
        assert auth['user']['platformAdmin'] is True
        users = admin.call('Check user collisions', '/admin/platform/users')
        assert all(not (user.get('email') or '').endswith(f'.{suffix}@example.test') for user in users)
        orgs = admin.call('Check organization collision', '/admin/platform/organizations')
        assert all(org['slug'] != slug for org in orgs)
        org_id = None
        owner = None
        for role in ['ORG_OWNER', 'REQUESTER', 'EXPERT', 'SUPERVISOR']:
            email = f'{role.lower()}.{suffix}@example.test'
            temporary, final = password(), password()
            attributes = {'email': email, 'displayName': f'پذیرش ژوپیتر — {role}', 'password': temporary}
            if role == 'ORG_OWNER':
                try:
                    created = admin.call('Create synthetic owner', '/admin/platform/users', {**attributes, 'isPlatformAdmin': False})
                    assert created['is_platform_admin'] is False
                except RuntimeError as error:
                    if str(error) != 'Create synthetic owner: HTTP 400':
                        raise
                    # The normal Platform ownership endpoint accepts any active account.
                    # Do not mark the public address verified or provision a personal space.
                    assert admin.call('Read verification readiness', '/public/accounts/verification/readiness')['reasonCode'] == 'DELIVERY_DISABLED'
                    created = Session().call('Register synthetic owner', '/public/accounts', attributes)
                assert created['email'] == email
                user_id = created['id']
                org = admin.call('Create synthetic organization', '/admin/platform/organizations/setup', {
                    'name': 'آزمون رابط کاربری ژوپیتر ' + suffix, 'slug': slug, 'initialOwnerUserId': user_id,
                }, key=str(uuid.uuid4()))
                assert org['slug'] == slug and org['status'] == 'setup'
                org_id = org['id']
                print(f'Synthetic organization created: {slug}', flush=True)
            else:
                created = owner.call('Add synthetic member', '/admin/members', {**attributes, 'roles': [role]}, org_id)
                user_id = created['userId']
            print(f'Synthetic user created: {role}', flush=True)
            session = Session()
            sessions.append(session)
            first = session.login(email, temporary)
            if first.get('passwordChangeRequired'):
                assert session.token is None
                ready = session.call('Complete first login', '/auth/password/first-login', {
                    'passwordChangeToken': first['passwordChangeToken'], 'nextPassword': final,
                })
                session.token = ready['accessToken']
            else:
                assert role == 'ORG_OWNER' and session.token
                ready, final = first, temporary
            assert ready['user']['id'] == user_id and ready['user']['platformAdmin'] is False
            assert len(ready['user']['memberships']) == 1
            member = ready['user']['memberships'][0]
            assert member['organization_id'] == org_id and member['organization_slug'] == slug
            assert sorted(member['role_codes']) == (['ORG_ADMIN', 'ORG_OWNER'] if role == 'ORG_OWNER' else [role])
            entries.append({'role': role, 'identifier': email, 'password': final, 'slug': slug})
            if role == 'ORG_OWNER':
                owner = session
                owner.call('Configure organization profile', '/admin/setup-wizard/profile', {
                    'name': org['name'], 'businessTimezone': 'Asia/Tehran',
                }, org_id)
                assert owner.call('Verify readiness', '/admin/setup-wizard', org=org_id)['readiness']['ready']
                assert owner.call('Activate synthetic organization', '/admin/setup-wizard/go-live', {}, org_id)['status'] == 'active'
            else:
                session.logout()
        with DEST.open('x', encoding='utf-8') as output:
            json.dump(entries, output, ensure_ascii=False)
        print('Four synthetic organization roles prepared; use organization-only acceptance.', flush=True)
    finally:
        for session in reversed(sessions):
            session.logout()


if __name__ == '__main__':
    try:
        if sys.argv[1:] == ['--prepare-sla']:
            prepare_sla()
        elif not sys.argv[1:]:
            main()
        else:
            raise RuntimeError('Unknown fixture command')
    except RuntimeError as error:
        raise SystemExit(str(error)) from None
    except Exception:
        raise SystemExit('Preview fixture invariant or transport failed; inspect last non-secret progress message.') from None
