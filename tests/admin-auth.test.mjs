import test from 'node:test';
import assert from 'node:assert/strict';
import {hashPassword,verifyPassword,sessionDigest,sessionCookie,sameSiteRequest} from '../lib/server/admin-auth.ts';

test('admin passwords are salted scrypt hashes, reject wrong passwords and malformed hashes',async()=>{
 const password='synthetic-admin-password';
 const hash=await hashPassword(password);
 assert.notEqual(hash,await hashPassword(password));
 assert.ok(!hash.includes(password));
 assert.equal(await verifyPassword(password,hash),true);
 assert.equal(await verifyPassword('wrong-password',hash),false);
 assert.equal(await verifyPassword(password,'broken'),false);
});
test('session cookies are private, bounded and secure on deployed hosts; CSRF fails closed',()=>{
 const env={VERCEL:'1',APP_ORIGIN:'https://example.com'};
 const cookie=sessionCookie('opaque-token',env);
 assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Strict/);assert.match(cookie,/Max-Age=28800/);
 assert.notEqual(sessionDigest('token-a'),sessionDigest('token-b'));
 const request=origin=>new Request('https://example.com/api/admin/session',{method:'POST',headers:origin?{origin}:{}});
 assert.equal(sameSiteRequest(request('https://example.com'),env),true);
 assert.equal(sameSiteRequest(request('https://evil.com'),env),false);
 assert.equal(sameSiteRequest(request(),env),false);
});
