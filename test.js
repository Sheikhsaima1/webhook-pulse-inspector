'use strict';

const assert = require('node:assert/strict');
const { signPayload, verifySignature } = require('./server');

const secret = 'whsec_test_123';
const body = JSON.stringify({ type: 'invoice.upcoming', amount: 24000 });
const sig = signPayload(secret, body);

assert.equal(verifySignature(secret, body, sig), true);
assert.equal(verifySignature(secret, body + ' ', sig), false);
assert.equal(verifySignature('wrong_secret', body, sig), false);

console.log('All Webhook Pulse Inspector tests passed.');
