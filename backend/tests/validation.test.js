import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePayload } from '../src/utils/validation.js';

test('accepts fields listed for a resource',()=>{
  assert.deepEqual(validatePayload({registration_number:'MH12AA1234',vehicle_type:'car'},{fields:['registration_number','vehicle_type'],required:['registration_number']}),{registration_number:'MH12AA1234',vehicle_type:'car'});
});
test('rejects unrecognized fields to prevent arbitrary SQL columns',()=>{
  assert.throws(()=>validatePayload({password_hash:'x'},{fields:['full_name'],required:[]}),/Unsupported field/);
});
test('requires mandatory fields on create',()=>{
  assert.throws(()=>validatePayload({}, {fields:['zone_code'],required:['zone_code']}),/zone_code is required/);
});
test('validates enum values',()=>{
  assert.throws(()=>validatePayload({payment_status:'authorized'},{fields:['payment_status'],required:[]}),/Invalid payment_status/);
});
test('rejects negative money',()=>{
  assert.throws(()=>validatePayload({amount:-1},{fields:['amount'],required:[]}),/non-negative/);
});
test('allows empty patch only through caller rule; validator supports partial mode',()=>{
  assert.deepEqual(validatePayload({}, {fields:['full_name'],required:['full_name']},true),{});
});
