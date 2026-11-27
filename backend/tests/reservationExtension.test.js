import test from 'node:test';
import assert from 'node:assert/strict';
import { canExtendReservation, quoteExtension, toMysqlDateTime, validateExtensionMinutes } from '../src/utils/reservationExtension.js';

test('accepts only supported whole-minute extension values',()=>{
  for(const minutes of [15,30,60,120])assert.equal(validateExtensionMinutes(minutes),minutes);
  for(const value of [0,10,15.5,'15',240,null])assert.throws(()=>validateExtensionMinutes(value),{statusCode:400});
});
test('prorates the extension quote and rounds to cents',()=>{
  assert.equal(quoteExtension(120,30),60);
  assert.equal(quoteExtension(99.99,15),25);
});
test('only future confirmed and checked-in reservations can be extended',()=>{
  const now=new Date('2030-01-01T00:00:00Z');
  assert.equal(canExtendReservation('confirmed','2030-01-01T00:01:00Z',now),true);
  assert.equal(canExtendReservation('checked_in','2030-01-01T00:01:00Z',now),true);
  for(const status of ['pending','cancelled','completed','no_show'])assert.equal(canExtendReservation(status,'2030-01-01T00:01:00Z',now),false);
  assert.equal(canExtendReservation('confirmed','2029-12-31T23:59:00Z',now),false);
});
test('formats a SQL datetime in UTC without fractional seconds',()=>{
  assert.equal(toMysqlDateTime('2030-01-01T12:34:56.789Z'),'2030-01-01 12:34:56');
});
