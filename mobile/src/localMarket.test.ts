import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDb, distanceKm, handle, type Db, type MarketDeps } from './localMarket.ts';

const today = new Date('2026-11-30T12:00:00+05:30');

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function deps(): MarketDeps & { clock: Date } {
  let n = 0;
  const state = { clock: today };
  return {
    hash: sha256,
    randomToken: async () => {
      n += 1;
      return n.toString(16).padStart(32, 'a');
    },
    now: () => state.clock,
    get clock() { return state.clock; },
    set clock(value: Date) { state.clock = value; },
  };
}

async function call(db: Db, action: string, body?: Record<string, unknown>, token = '', market = deps()) {
  const result = await handle(db, { action, method: body === undefined ? 'GET' : 'POST', body, token }, market);
  return result;
}

test('example jobs use Gampaha distances and stay browse-only', async () => {
  assert.equal(distanceKm(7.0873, 79.999, 7.086, 80.029), 3.3);
  assert.equal(distanceKm(7.0873, 79.999, 7.065, 80.008), 2.7);
  assert.equal(distanceKm(7.0873, 79.999, 7.126, 80.008), 4.4);
  assert.equal(distanceKm(7.0873, 79.999, 7.083, 79.995), 0.7);
  assert.equal(distanceKm(7.0873, 79.999, 7.06, 79.964), 4.9);
  const db = createDb(today);
  const listed = await handle(db, { action: 'jobs', method: 'GET', query: { lat: '7.0873', lng: '79.999', radius: '15' } }, deps());
  const jobs = listed.body.jobs as { title: string; example: boolean; distance: number }[];
  assert.equal(jobs.length, 6);
  assert.equal(jobs[0].distance, 0);
  assert.ok(jobs.every(job => job.example));
  const near = await handle(db, { action: 'jobs', method: 'GET', query: { lat: '7.0873', lng: '79.999', radius: '1', q: 'kitchen' } }, deps());
  const nearJobs = near.body.jobs as { title: string }[];
  assert.deepEqual(nearJobs.map(job => job.title), ['Kitchen assistant']);
});

test('hiring loop stays on the phone and hides contact until acceptance', async () => {
  const market = deps();
  let db = createDb(today);
  const child = await call(db, 'register', { phone: '+94770000009', password: 'NativeTest!72831', role: 'worker', name: 'Child', birth_date: '2015-01-01' }, '', market);
  assert.equal(child.status, 400);
  assert.match(String(child.body.error), /18/);

  const weak = await call(db, 'register', { phone: '+94770000001', password: 'short', role: 'employer', name: 'Nimal Perera', birth_date: '1992-04-02' }, '', market);
  assert.equal(weak.status, 400);

  const employer = await call(db, 'register', {
    phone: '+94770000001', password: 'NativeTest!72831', role: 'employer', name: 'Nimal Perera', birth_date: '1992-04-02', business: 'Nimal Stores',
  }, '', market);
  assert.equal(employer.status, 200);
  db = employer.db;
  const employerToken = String(employer.body.token);
  assert.equal(employerToken.length, 32);
  assert.equal(JSON.stringify(db).includes('NativeTest!72831'), false);

  const posted = await call(db, 'post', {
    title: 'Evening counter help', category: 'Retail', description: 'Help customers and tidy the counter.', location: 'Gampaha town',
    lat: '7.090', lng: '80.001', date: '2026-11-30', start: '09:00', end: '13:00', pay: '3000', benefits: 'Tea', requirements: 'None',
  }, employerToken, market);
  assert.equal(posted.status, 200, String(posted.body.error));
  db = posted.db;

  const worker = await call(db, 'register', {
    phone: '+94770000002', password: 'WorkerTest!82496', role: 'worker', name: 'Kumari Silva', birth_date: '2000-01-15',
  }, '', market);
  assert.equal(worker.status, 200, String(worker.body.error));
  db = worker.db;
  const workerToken = String(worker.body.token);

  const blocked = await call(db, 'apply', { job: 1, note: 'I can help' }, workerToken, market);
  assert.equal(blocked.status, 400);
  const openJobs = await handle(db, { action: 'jobs', method: 'GET', query: { radius: '15', lat: '7.0873', lng: '79.999' } }, market);
  const real = (openJobs.body.jobs as { id: number; example: boolean; title: string }[]).find(job => job.title === 'Evening counter help');
  assert.ok(real);
  const applied = await call(db, 'apply', { job: real.id, note: 'I can start today.' }, workerToken, market);
  assert.equal(applied.status, 200, String(applied.body.error));
  db = applied.db;

  const before = await call(db, 'applications', undefined, workerToken, market);
  const pending = (before.body.applications as { contact?: string; status: string }[])[0];
  assert.equal(pending.status, 'pending');
  assert.equal(pending.contact, undefined);

  const accepted = await call(db, 'decision', { application: (before.body.applications as { id: number }[])[0].id, status: 'accepted' }, employerToken, market);
  assert.equal(accepted.status, 200, String(accepted.body.error));
  db = accepted.db;
  const employerView = await call(db, 'applications', undefined, employerToken, market);
  const match = (employerView.body.applications as { contact?: string; status: string; id: number }[])[0];
  assert.equal(match.status, 'accepted');
  assert.equal(match.contact, '+94770000002');
  const workerView = await call(db, 'applications', undefined, workerToken, market);
  assert.equal((workerView.body.applications as { contact?: string }[])[0].contact, '+94770000001');

  const tooSoon = await call(db, 'payment', { application: match.id, rating: '5', confirmed: true }, workerToken, market);
  assert.equal(tooSoon.status, 400);
  const done = await call(db, 'complete', { application: match.id, rating: '5' }, employerToken, market);
  assert.equal(done.status, 200, String(done.body.error));
  db = done.db;
  const paid = await call(db, 'payment', { application: match.id, rating: '4', confirmed: true }, workerToken, market);
  assert.equal(paid.status, 200, String(paid.body.error));
  db = paid.db;
  const finished = await call(db, 'applications', undefined, workerToken, market);
  assert.equal((finished.body.applications as { status: string; work_done: boolean; payment_received: boolean }[])[0].status, 'completed');
  const state = await call(db, 'state', undefined, workerToken, market);
  const me = state.body.user as { completed: number; rating: number; phone: string };
  assert.equal(me.completed, 1);
  assert.equal(me.rating, 5);
  assert.equal(me.phone, '+94770000002');
  const signedOut = await call(db, 'logout', {}, workerToken, market);
  db = signedOut.db;
  const expired = await call(db, 'applications', undefined, workerToken, market);
  assert.equal(expired.status, 401);
});

test('wrong passwords are limited and a far workplace is rejected', async () => {
  const market = deps();
  let db = createDb(today);
  const employer = await call(db, 'register', {
    phone: '+94770000003', password: 'NativeTest!72831', role: 'employer', name: 'Farah Dean', birth_date: '1990-06-01', business: 'Dean Events',
  }, '', market);
  db = employer.db;
  for (let i = 0; i < 15; i += 1) {
    const failed = await call(db, 'login', { phone: '+94770000003', password: 'wrong-password' }, '', market);
    assert.equal(failed.status, 400);
    db = failed.db;
  }
  const blocked = await call(db, 'login', { phone: '+94770000003', password: 'NativeTest!72831' }, '', market);
  assert.equal(blocked.status, 400);
  assert.match(String(blocked.body.error), /15 minutes/);
  market.clock = new Date(today.getTime() + 16 * 60 * 1000);
  const again = await call(db, 'login', { phone: '+94770000003', password: 'NativeTest!72831' }, '', market);
  assert.equal(again.status, 200, String(again.body.error));
  db = again.db;
  const far = await call(db, 'post', {
    title: 'Distant shift', category: 'Events', description: 'Too far for the pilot.', location: 'Colombo',
    lat: '6.927', lng: '79.861', date: '2026-11-30', start: '09:00', end: '12:00', pay: '2500', benefits: '', requirements: '',
  }, String(again.body.token), market);
  assert.equal(far.status, 400);
  assert.match(String(far.body.error), /20 km/);
});
