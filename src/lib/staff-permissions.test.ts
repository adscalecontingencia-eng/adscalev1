import { describe, it, expect } from 'vitest';
import { canStaffOpen } from './staff-permissions';

const joseph = { role: 'support', permissions: ['support', 'meta-connections'] };

describe('canStaffOpen', () => {
  it('blocks the dashboard for a collaborator without the dashboard permission', () => {
    expect(canStaffOpen(joseph, '/dashboard')).toBe(false);
  });
  it('allows the sections the collaborator was given', () => {
    expect(canStaffOpen(joseph, '/support')).toBe(true);
    expect(canStaffOpen(joseph, '/meta-connections')).toBe(true);
  });
  it('blocks sections not given, even when typed in the address bar', () => {
    expect(canStaffOpen(joseph, '/financial')).toBe(false);
    expect(canStaffOpen(joseph, '/clients')).toBe(false);
  });
  it('lets the support permission open the support inbox', () => {
    expect(canStaffOpen(joseph, '/central-suporte')).toBe(true);
  });
  it('admins open everything', () => {
    expect(canStaffOpen({ role: 'admin' }, '/dashboard')).toBe(true);
  });
  it('a client page opened from Clientes needs the clients permission', () => {
    expect(canStaffOpen({ role: 'support', permissions: ['clients'] }, '/client-view/abc')).toBe(true);
    expect(canStaffOpen(joseph, '/client-view/abc')).toBe(false);
    expect(canStaffOpen({ role: 'support', permissions: ['clients'] }, '/admin/referral-statement/abc')).toBe(true);
  });
});
