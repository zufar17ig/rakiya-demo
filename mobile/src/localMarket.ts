/**
 * On-phone marketplace. Mirrors the hiring rules in market/views.py so the
 * installed app works without the Django server. Data never leaves the phone.
 * Passwords are stored as salted SHA-256 hashes. This is a pilot store, not
 * a substitute for the server's login limits, admin review, or hosted HTTPS.
 */
export type Role = 'worker' | 'employer';
export type JobStatus = 'open' | 'filled' | 'completed' | 'cancelled';
export type ApplicationStatus = 'pending' | 'hold' | 'accepted' | 'rejected' | 'cancelled' | 'completed';

export type User = {
  id: number;
  name: string;
  phone: string;
  role: Role;
  birthDate: string;
  bio: string;
  skills: string;
  business: string;
  passwordHash: string;
  passwordSalt: string;
  phoneVerified: boolean;
  example: boolean;
};

export type Job = {
  id: number;
  employerId: number;
  title: string;
  description: string;
  category: string;
  location: string;
  lat: number;
  lng: number;
  date: string;
  start: string;
  end: string;
  pay: number;
  benefits: string;
  requirements: string;
  status: JobStatus;
  example: boolean;
  created: number;
};

export type Application = {
  id: number;
  jobId: number;
  workerId: number;
  note: string;
  status: ApplicationStatus;
  workDone: boolean;
  paymentReceived: boolean;
  workerRating: number | null;
  employerRating: number | null;
  created: number;
};

export type Dispute = {
  id: number;
  applicationId: number;
  reporterId: number;
  kind: string;
  detail: string;
  status: 'open' | 'resolved';
  resolution: string;
  created: number;
};

export type Db = {
  version: 1;
  nextId: number;
  users: User[];
  jobs: Job[];
  applications: Application[];
  disputes: Dispute[];
  sessions: { token: string; userId: number }[];
  login: { failures: number; updated: string };
};

export type MarketRequest = {
  action: string;
  method: 'GET' | 'POST';
  query?: Record<string, string>;
  body?: unknown;
  token?: string;
};

export type MarketDeps = {
  hash: (text: string) => Promise<string>;
  randomToken: () => Promise<string>;
  now?: () => Date;
};

type PublicPerson = {
  id: number;
  name: string;
  role: string;
  business: string;
  bio: string;
  skills: string;
  completed: number;
  rating: number | null;
  phone_verified: boolean;
  phone?: string;
};

const CATEGORIES = ['Retail', 'Hospitality', 'Events', 'General'];
const REPORTS = ['payment', 'no_show', 'cancellation', 'safety', 'other'];
const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password12', 'password123', 'password1234',
  '1234567890', '123456789', 'qwertyuiop', 'qwerty123', 'qwerty1234',
  'iloveyou', 'iloveyou1', 'letmein', 'letmein123', 'welcome1', 'welcome123',
  'admin123', 'admin12345', 'changeme', 'changeme123', 'abc1234567',
  '1111111111', '0000000000',
]);
const GAMPAHA = { lat: 7.0873, lng: 79.999 };
const EXAMPLES: [string, string, string, string, number, string, number, number][] = [
  ['Retail assistant', 'Retail', 'Town Centre Store', 'Gampaha town', 3000, 'Lunch included', 7.0873, 79.999],
  ['Café team member', 'Hospitality', 'The Corner Café', 'Yakkala', 3500, 'Lunch + tea', 7.086, 80.029],
  ['Event setup helper', 'Events', 'Neighbourhood Events', 'Miriswatta', 4000, 'Meal + travel allowance', 7.065, 80.008],
  ['Shop stock assistant', 'Retail', 'Local Market Store', 'Bemmulla', 3200, 'Lunch included', 7.126, 80.008],
  ['Kitchen assistant', 'Hospitality', 'Gampaha Kitchen', 'Gampaha town', 3000, 'Meals provided', 7.083, 79.995],
  ['Packing assistant', 'General', 'Community Supplies', 'Ganemulla', 2800, 'Tea provided', 7.06, 79.964],
];

export class Invalid extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function require(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new Invalid(message, status);
}

export function colomboToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

function toRad(n: number): number {
  return n * Math.PI / 180;
}

/** Same straight-line kilometres as market.views.distance, rounded to 0.1. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const x = toRad(lat2 - lat1);
  const y = toRad(lng2 - lng1);
  const h = Math.sin(x / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(y / 2) ** 2;
  const km = 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  const sign = km < 0 ? -1 : 1;
  const scaled = Math.abs(km) * 10;
  const base = Math.floor(scaled + 1e-10);
  const frac = scaled - base;
  const even = base % 2 === 0;
  const rounded = frac > 0.5 + 1e-8 || (Math.abs(frac - 0.5) <= 1e-8 && !even) ? base + 1 : base;
  return sign * rounded / 10;
}

export function createDb(now = new Date()): Db {
  const today = colomboToday(now);
  const users: User[] = [];
  const jobs: Job[] = [];
  EXAMPLES.forEach((row, i) => {
    const [title, category, business, location, pay, benefits, lat, lng] = row;
    const id = i + 1;
    users.push({
      id, name: business, phone: `example:${id}`, role: 'employer', birthDate: '1990-01-01',
      bio: '', skills: '', business, passwordHash: '', passwordSalt: '', phoneVerified: false, example: true,
    });
    jobs.push({
      id, employerId: id, title, description: 'Fictional example for exploring Rakiya. This is not a real vacancy. Create an employer account on this phone and post your own job to test applications.',
      category, location, lat, lng, date: addDays(today, 1 + (i % 3)), start: '09:00', end: '17:00', pay, benefits,
      requirements: 'Standing and light manual work. Confirm requirements with the employer.',
      status: 'open', example: true, created: id,
    });
  });
  return {
    version: 1, nextId: EXAMPLES.length + 1, users, jobs, applications: [], disputes: [], sessions: [],
    login: { failures: 0, updated: '1970-01-01T00:00:00.000Z' },
  };
}

function text(data: Record<string, unknown>, key: string, maximum = 300, required = true): string {
  const raw = data[key] ?? '';
  require(typeof raw === 'string', 'Invalid text field.');
  const value = raw.trim();
  require((Boolean(value) || !required) && value.length <= maximum, `Please check ${key} (maximum ${maximum} characters).`);
  return value;
}

function asInt(value: unknown): number {
  const raw = typeof value === 'string' ? value.trim() : value;
  if (typeof raw === 'number' && Number.isInteger(raw)) return raw;
  if (typeof raw === 'string' && /^-?\d+$/.test(raw)) return Number(raw);
  throw new Invalid('Please check the submitted fields.');
}

function asFloat(value: unknown, fallback?: number): number {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw new Invalid('Please check the submitted fields.');
  }
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : NaN;
  if (!Number.isFinite(n)) throw new Invalid('Please check the submitted fields.');
  return n;
}

function parseDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Invalid('Please check the submitted fields.');
  const [y, m, d] = value.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  require(utc.getUTCFullYear() === y && utc.getUTCMonth() === m - 1 && utc.getUTCDate() === d, 'Please check the submitted fields.');
  return value;
}

function parseTime(value: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  require(match, 'Please check the submitted fields.');
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  require(hh <= 23 && mm <= 59, 'Please check the submitted fields.');
  return `${match[1]}:${match[2]}`;
}

function minutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

function ageYears(birth: string, today: string): number {
  const [y, m, d] = birth.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  let age = ty - y;
  if (tm < m || (tm === m && td < d)) age -= 1;
  return age;
}

function checkPassword(password: string, name: string, phone: string) {
  require(password.length >= 10, 'This password is too short. It must contain at least 10 characters.');
  require(!/^\d+$/.test(password), 'This password is entirely numeric.');
  require(!COMMON_PASSWORDS.has(password.toLowerCase()), 'This password is too common.');
  const haystack = password.toLowerCase();
  for (const attr of [name, phone]) {
    const needle = attr.toLowerCase().trim();
    if (needle.length >= 4 && (haystack.includes(needle) || needle.includes(haystack))) {
      throw new Invalid('The password is too similar to the name or phone number.');
    }
  }
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function userById(db: Db, id: number): User {
  const user = db.users.find(u => u.id === id);
  require(user, 'Not found', 404);
  return user;
}

function publicPerson(db: Db, user: User): PublicPerson {
  const completed = db.applications.filter(a => {
    if (a.status !== 'completed') return false;
    return user.role === 'worker' ? a.workerId === user.id : jobById(db, a.jobId).employerId === user.id;
  });
  const values = completed
    .map(a => (user.role === 'worker' ? a.workerRating : a.employerRating))
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const rating = values.length ? Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10 : null;
  return {
    id: user.id, name: user.name, role: user.role, business: user.business, bio: user.bio, skills: user.skills,
    completed: completed.length, rating, phone_verified: user.phoneVerified,
  };
}

function jobById(db: Db, id: number): Job {
  const job = db.jobs.find(j => j.id === id);
  require(job, 'Not found', 404);
  return job;
}

function jobJson(db: Db, job: Job, lat = GAMPAHA.lat, lng = GAMPAHA.lng) {
  return {
    id: job.id, title: job.title, description: job.description, category: job.category, location: job.location,
    date: job.date, start: job.start, end: job.end, pay: job.pay, benefits: job.benefits, requirements: job.requirements,
    status: job.status, example: job.example, distance: distanceKm(lat, lng, job.lat, job.lng),
    employer: publicPerson(db, userById(db, job.employerId)),
  };
}

function applicationJson(db: Db, application: Application, viewer: User) {
  const job = jobById(db, application.jobId);
  const result: Record<string, unknown> = {
    id: application.id, job: jobJson(db, job), worker: publicPerson(db, userById(db, application.workerId)),
    status: application.status, note: application.note, work_done: application.workDone, payment_received: application.paymentReceived,
    worker_rating: application.workerRating, employer_rating: application.employerRating,
  };
  if (application.status === 'accepted' || application.status === 'completed') {
    result.contact = viewer.id === job.employerId ? userById(db, application.workerId).phone : userById(db, job.employerId).phone;
  }
  return result;
}

function nextId(db: Db): number {
  const id = db.nextId;
  db.nextId += 1;
  return id;
}

async function digest(deps: MarketDeps, salt: string, password: string): Promise<string> {
  return deps.hash(`${salt}\n${password}`);
}

export async function handle(input: Db, request: MarketRequest, deps: MarketDeps): Promise<{ status: number; body: Record<string, unknown>; db: Db }> {
  const db: Db = JSON.parse(JSON.stringify(input)) as Db;
  const now = deps.now ? deps.now() : new Date();
  try {
    const today = colomboToday(now);
    const token = request.token || '';
    const isPublic = ['state', 'jobs', 'login', 'register'].includes(request.action);
    if (token && !/^[a-z0-9]{32}$/.test(token)) throw new Invalid('Invalid session. Please sign in again.', 401);
    const session = token ? db.sessions.find(item => item.token === token) : undefined;
    if (token && !session) throw new Invalid('Session expired. Please sign in again.', 401);
    const viewer = session ? db.users.find(user => user.id === session.userId) : undefined;
    if (token && !viewer) throw new Invalid('Session expired. Please sign in again.', 401);
    if (!isPublic && !viewer) throw new Invalid('Session expired. Please sign in again.', 401);

    if (request.method === 'GET') {
      if (request.action === 'state') {
        const user = viewer ? { ...publicPerson(db, viewer), phone: viewer.phone } : null;
        return { status: 200, db, body: { user, staff: false, mode: 'on-device', integrations: { sms: false, whatsapp: false, payments: false } } };
      }
      if (request.action === 'jobs') {
        const query = request.query || {};
        const lat = asFloat(query.lat ?? GAMPAHA.lat);
        const lng = asFloat(query.lng ?? GAMPAHA.lng);
        const radius = asFloat(query.radius ?? 15);
        require([lat, lng, radius].every(Number.isFinite) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && radius >= 1 && radius <= 50, 'Invalid location or radius.');
        const q = (query.q || '').trim().slice(0, 100).toLowerCase();
        const category = query.category || '';
        const jobs = db.jobs
          .filter(job => job.status === 'open' && job.date >= today)
          .filter(job => !q || `${job.title} ${job.description}`.toLowerCase().includes(q))
          .filter(job => !category || job.category === category)
          .sort((a, b) => b.created - a.created)
          .slice(0, 500)
          .map(job => jobJson(db, job, lat, lng))
          .filter(job => job.distance <= radius)
          .sort((a, b) => a.distance - b.distance);
        return { status: 200, db, body: { jobs } };
      }
      require(viewer, 'Please sign in.');
      if (request.action === 'applications') {
        const apps = db.applications.filter(item => viewer.role === 'worker' ? item.workerId === viewer.id : jobById(db, item.jobId).employerId === viewer.id);
        apps.sort((a, b) => b.created - a.created);
        const jobs = viewer.role === 'employer' ? db.jobs.filter(job => job.employerId === viewer.id).map(job => jobJson(db, job)) : [];
        const disputes = db.disputes
          .filter(item => item.reporterId === viewer.id)
          .map(item => ({ id: item.id, kind: item.kind, detail: item.detail, status: item.status, resolution: item.resolution, application_id: item.applicationId }));
        return { status: 200, db, body: { applications: apps.map(item => applicationJson(db, item, viewer)), jobs, disputes } };
      }
      throw new Invalid('Not found', 404);
    }
    require(request.method === 'POST', 'Method not allowed', 405);
    const encoded = JSON.stringify(request.body ?? null);
    require(encoded.length <= 16000, 'Request too large.');
    require(request.body && typeof request.body === 'object' && !Array.isArray(request.body), 'Invalid request.');
    const data = request.body as Record<string, unknown>;

    if (request.action === 'register' || request.action === 'login') {
      const updated = Date.parse(db.login.updated);
      if (Number.isFinite(updated) && now.getTime() - updated >= 15 * 60 * 1000) db.login.failures = 0;
      require(db.login.failures < 15, 'Too many attempts. Try again in 15 minutes.');
      db.login.failures += 1;
      db.login.updated = now.toISOString();
      const phone = text(data, 'phone', 20);
      require(/^\+94\d{9}$/.test(phone), 'Use a Sri Lankan number such as +94771234567.');
      const password = text(data, 'password', 128);
      let account: User;
      if (request.action === 'register') {
        require(!viewer, 'Sign out before creating another account.');
        const name = text(data, 'name', 100);
        const role = text(data, 'role', 10);
        require(role === 'worker' || role === 'employer', 'Choose worker or employer.');
        const birth = parseDate(text(data, 'birth_date', 10));
        const age = ageYears(birth, today);
        require(age >= 18 && age <= 110, 'Rakiya is currently for adults aged 18 and over.');
        checkPassword(password, name, phone);
        require(!db.users.some(user => user.phone === phone), 'This phone number or application already exists, or this job has already been filled.', 409);
        const salt = await deps.randomToken();
        account = {
          id: nextId(db), name, phone, role, birthDate: birth, bio: '', skills: '', business: text(data, 'business', 100, false),
          passwordHash: await digest(deps, salt, password), passwordSalt: salt, phoneVerified: false, example: false,
        };
        db.users.push(account);
      } else {
        const found = db.users.find(user => user.phone === phone && !user.example);
        const hash = found ? await digest(deps, found.passwordSalt, password) : await digest(deps, 'missing', password);
        require(found && same(hash, found.passwordHash), 'Phone number or password is incorrect.');
        account = found;
      }
      db.login.failures = 0;
      db.sessions = db.sessions.filter(item => item.userId !== account.id && item.token !== token);
      const issued = await deps.randomToken();
      require(/^[a-z0-9]{32}$/.test(issued), 'Please check the submitted fields.');
      db.sessions.push({ token: issued, userId: account.id });
      return { status: 200, db, body: { ok: true, token: issued } };
    }

    require(viewer, 'Please sign in.');
    if (request.action === 'logout') {
      db.sessions = db.sessions.filter(item => item.token !== token);
      return { status: 200, db, body: { ok: true } };
    }
    if (request.action === 'profile') {
      viewer.name = text(data, 'name', 100);
      viewer.bio = text(data, 'bio', 600, false);
      viewer.skills = text(data, 'skills', 250, false);
      viewer.business = text(data, 'business', 100, false);
      return { status: 200, db, body: { ok: true } };
    }
    if (request.action === 'post') {
      require(viewer.role === 'employer', 'Only employers can post jobs.');
      const day = parseDate(text(data, 'date', 10));
      const start = parseTime(text(data, 'start', 5));
      const end = parseTime(text(data, 'end', 5));
      require(day >= today, 'Choose today or a future date.');
      require(minutes(end) > minutes(start), 'End time must follow start time. Split overnight shifts into separate listings.');
      const pay = asInt(data.pay);
      const lat = asFloat(data.lat, GAMPAHA.lat);
      const lng = asFloat(data.lng, GAMPAHA.lng);
      require(pay >= 100 && pay <= 1000000, 'Pay must be between LKR 100 and 1,000,000.');
      require(Number.isFinite(lat) && Number.isFinite(lng) && distanceKm(GAMPAHA.lat, GAMPAHA.lng, lat, lng) <= 20, 'For this pilot, choose a location within 20 km of Gampaha town.');
      const category = text(data, 'category', 30);
      require(CATEGORIES.includes(category), 'Choose a category.');
      db.jobs.push({
        id: nextId(db), employerId: viewer.id, title: text(data, 'title', 100), description: text(data, 'description', 3000),
        category, location: text(data, 'location', 150), date: day, start, end, pay, lat, lng,
        benefits: text(data, 'benefits', 200, false), requirements: text(data, 'requirements', 300, false),
        status: 'open', example: false, created: db.nextId,
      });
      return { status: 200, db, body: { ok: true } };
    }
    if (request.action === 'apply') {
      require(viewer.role === 'worker', 'Only workers can apply.');
      const job = jobById(db, asInt(data.job));
      require(job.status === 'open' && job.date >= today, 'This job is no longer open.');
      require(!job.example, 'Example listings are for browsing. Ask a test employer to post a real local-test listing.');
      require(!db.applications.some(item => item.jobId === job.id && item.workerId === viewer.id), 'This phone number or application already exists, or this job has already been filled.', 409);
      db.applications.push({
        id: nextId(db), jobId: job.id, workerId: viewer.id, note: text(data, 'note', 600, false), status: 'pending',
        workDone: false, paymentReceived: false, workerRating: null, employerRating: null, created: db.nextId,
      });
      return { status: 200, db, body: { ok: true } };
    }
    if (request.action === 'cancel_job') {
      const job = db.jobs.find(item => item.id === asInt(data.job) && item.employerId === viewer.id);
      require(job, 'Not found', 404);
      require(job.status === 'open' || job.status === 'filled', 'This job cannot be cancelled.');
      require(!db.applications.some(item => item.jobId === job.id && item.workDone), 'Work is already marked done. Please use dispute reporting.');
      job.status = 'cancelled';
      for (const item of db.applications) {
        if (item.jobId === job.id && item.status !== 'completed' && item.status !== 'rejected') item.status = 'cancelled';
      }
      return { status: 200, db, body: { ok: true } };
    }
    if (['decision', 'complete', 'payment', 'withdraw', 'dispute'].includes(request.action)) {
      const application = db.applications.find(item => item.id === asInt(data.application));
      require(application, 'Not found', 404);
      const job = jobById(db, application.jobId);
      const owner = job.employerId === viewer.id;
      const worker = application.workerId === viewer.id;
      require(owner || worker, 'You cannot access this application.');
      if (request.action === 'decision') {
        require(owner && (application.status === 'pending' || application.status === 'hold') && job.status === 'open' && job.date >= today, 'This application cannot be changed.');
        const status = text(data, 'status', 15);
        require(status === 'accepted' || status === 'rejected' || status === 'hold', 'Invalid decision.');
        if (status === 'accepted' && db.applications.some(item => item.jobId === job.id && item.id !== application.id && (item.status === 'accepted' || item.status === 'completed'))) {
          throw new Invalid('This phone number or application already exists, or this job has already been filled.', 409);
        }
        application.status = status;
        if (status === 'accepted') {
          job.status = 'filled';
          for (const other of db.applications) {
            if (other.jobId === job.id && other.id !== application.id && (other.status === 'pending' || other.status === 'hold')) other.status = 'rejected';
          }
        }
      } else if (request.action === 'withdraw') {
        require(worker && (application.status === 'pending' || application.status === 'hold' || application.status === 'accepted') && !application.workDone, 'This application cannot be withdrawn.');
        const wasAccepted = application.status === 'accepted';
        application.status = 'cancelled';
        if (wasAccepted) job.status = 'open';
      } else if (request.action === 'complete') {
        require(owner && application.status === 'accepted' && !application.workDone, 'Only the hiring employer can confirm work once.');
        require(today >= job.date, 'Work cannot be confirmed before the shift date.');
        const rating = asInt(data.rating);
        require(rating >= 1 && rating <= 5, 'Choose a rating from 1 to 5.');
        application.workerRating = rating;
        application.workDone = true;
      } else if (request.action === 'payment') {
        require(worker && application.status === 'accepted' && application.workDone && !application.paymentReceived, 'The employer must confirm the work first.');
        require(data.confirmed === true, 'Confirm that all agreed compensation was received.');
        const rating = asInt(data.rating);
        require(rating >= 1 && rating <= 5, 'Choose a rating from 1 to 5.');
        application.employerRating = rating;
        application.paymentReceived = true;
      } else {
        const kind = text(data, 'kind', 20);
        require(REPORTS.includes(kind), 'Choose a report type.');
        require(!db.disputes.some(item => item.applicationId === application.id && item.reporterId === viewer.id && item.status === 'open'), 'You already have an open report for this application.');
        db.disputes.push({ id: nextId(db), applicationId: application.id, reporterId: viewer.id, kind, detail: text(data, 'detail', 2000), status: 'open', resolution: '', created: db.nextId });
      }
      if (application.workDone && application.paymentReceived) {
        application.status = 'completed';
        job.status = 'completed';
      }
      return { status: 200, db, body: { ok: true } };
    }
    throw new Invalid('Not found', 404);
  } catch (error) {
    if (error instanceof Invalid) return { status: error.status, body: { error: error.message }, db };
    return { status: 400, body: { error: 'Please check the submitted fields.' }, db };
  }
}
