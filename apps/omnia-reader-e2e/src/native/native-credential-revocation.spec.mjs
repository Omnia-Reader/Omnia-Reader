import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import { createCredentialFixture } from './native-credential-revocation.mjs';

nodeTest(
  'requires the original cookie on restart and rejects replay after 401',
  () => {
    const fixture = createCredentialFixture();
    const issued = fixture.respond();
    assert.equal(issued.status, 200);
    assert.match(issued.setCookie, /Secure; HttpOnly/);
    const cookie = issued.setCookie.split(';')[0];
    fixture.advance('restart');
    assert.equal(fixture.respond(cookie).status, 200);
    fixture.advance('revoke');
    const rejected = fixture.respond(cookie);
    assert.equal(rejected.status, 401);
    assert.match(rejected.setCookie, /Max-Age=0/);
    fixture.advance('cleared');
    assert.equal(fixture.respond(cookie).status, 403);
    assert.throws(() => fixture.verify(), /unexpected cookie/);
    assert.equal(JSON.stringify(fixture).includes(cookie), false);
  },
);

nodeTest('missing restart authority and unobserved phases fail closed', () => {
  const fixture = createCredentialFixture();
  assert.throws(() => fixture.advance('restart'), /missing request/);
  fixture.respond();
  fixture.advance('restart');
  assert.equal(fixture.respond().status, 403);
  assert.throws(() => fixture.verify(), /unexpected cookie/);
});

nodeTest(
  'expiry requires a live control and forbids replay without deletion',
  () => {
    for (const replay of [false, true]) {
      const fixture = createCredentialFixture(5);
      const issued = fixture.respond();
      assert.ok(issued.setCookie.endsWith('; Max-Age=5'));
      const cookie = issued.setCookie.split(';')[0];
      fixture.advance('live');
      assert.deepEqual(fixture.respond(cookie), {
        status: 200,
        setCookie: undefined,
      });
      fixture.advance('expired');
      const outcome = fixture.respond(replay ? cookie : undefined);
      assert.deepEqual(outcome, { status: replay ? 403 : 401 });
      if (replay)
        assert.throws(fixture.verify, /replayed the exact expired session/);
      else fixture.verify();
    }
  },
);
