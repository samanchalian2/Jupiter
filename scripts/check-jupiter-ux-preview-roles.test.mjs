import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateManifest } from './check-jupiter-ux-preview-roles.mjs';

const roles=['REQUESTER','EXPERT','SUPERVISOR','ORG_OWNER','PERSONAL'];
const fixtures=()=>roles.map((role,index)=>({
  role,identifier:`role-${index}@example.test`,password:'dummy-fixture-password',slug:'ux-acceptance-sample',
}));

test('requires a distinct, dedicated fixture for each remaining Preview role',()=>{
  assert.equal(validateManifest(fixtures()).length,5);
  assert.throws(()=>validateManifest(fixtures().slice(1)),/Exactly five/);
  const duplicate=fixtures();
  duplicate[1].identifier=duplicate[0].identifier;
  assert.throws(()=>validateManifest(duplicate),/invalid entry/);
});

test('rejects live account domains, non-fixture workspaces and unknown roles',()=>{
  for(const field of [{identifier:'staff@example.com'},{slug:'actual-organization'},{role:'PLATFORM_ADMIN'}]){
    const data=fixtures();
    Object.assign(data[0],field);
    assert.throws(()=>validateManifest(data),/invalid entry/);
  }
});

test('organization-only mode is explicit and still requires all four organization roles',()=>{
  const organization=fixtures().slice(0,4);
  assert.equal(validateManifest(organization,true).length,4);
  assert.throws(()=>validateManifest(organization),/Exactly five/);
  assert.throws(()=>validateManifest(fixtures(),true),/Exactly four/);
  assert.throws(()=>validateManifest([...organization.slice(1),fixtures()[4]],true),/invalid entry/);
});
