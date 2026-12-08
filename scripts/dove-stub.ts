// Local stand-in for the Dove profile API, matching the shapes in
// dove/docs/FRONTEND_PWA_GUIDE.md plus the Part A additions (codes,
// namesConfirmed, church shortName/whatsappNumber).
//
// Usage: bun dev:stub   (then DOVE_API_URL=http://localhost:4010/api/v1)
//
// Tokens:
//   /profile/member-sarah   existing Worker with two departments
//   /profile/new-visitor    record created from an unknown email (namesConfirmed: false)
//   /profile/leader-no-dept Leader with no departments
//   /profile/expired-link   expired
//   anything else           invalid / already used
// Save with first name "Fail" to simulate a server error.
// Save with someone else's email or phone (e.g. Sarah's 803 456 7890) → 409 CONTACT_ALREADY_REGISTERED with `field`.
//
// Member PIN login (POST /profile/login). Valid PIN for existing members: 4729.
//   sarah.adeyemi@example.com / 08034567890   Sarah, has a PIN
//   john.okafor@example.com                   no PIN set → NO_PIN_SET
//   locked@example.com                        PIN_LOCKED (15 minutes)
//   slow@example.com                          429 rate limit
//   anything else                             INVALID_CREDENTIALS
// A wrong PIN always answers "4 attempts remaining" (the stub keeps no lockout state).
//   tolu.bello@example.com                    Tolu, has a PIN; for multi-device session tests only
// Sessions are in memory: GET /profile/me, PUT /profile/me/pin, POST /profile/logout.
// A PIN change revokes the token it was sent with and returns a new `accessToken`.
// Dove (from 1 Dec 2026) also revokes the member's other sessions on a PIN change or sign-out. The stub does
// that for Tolu only: e2e tests run in parallel and share Sarah, so revoking all of hers would make them flaky.
//
// Family links (member session required; see docs/dove-family-links.md):
//   GET    /profile/me/relatives                       Sarah starts with a spouse (on the app) and a child (not set up)
//   POST   /profile/me/relatives                       email or phone required (400 CONTACT_REQUIRED); taken contact
//                                                      details (sarah.adeyemi@example.com, 0803 456 7890, john.okafor@example.com,
//                                                      newcomer@example.com) → 409 CONTACT_ALREADY_REGISTERED with `field`; first name "Fail" → 500
//   DELETE /profile/me/relatives/:relationshipId       removes the link only
//   POST   /profile/me/relatives/:personId/claim-link  wa.me link; 409 ALREADY_CLAIMED, 409 NO_PHONE, 403 NOT_CREATOR
//   POST   /profile/me/relatives/:personId/invite-email  emails a fresh link; 409 ALREADY_CLAIMED, 409 NO_EMAIL, 403 NOT_CREATOR
//
// Public content (dates are relative to when the stub starts, so they are always upcoming):
//   GET  /events (?category, ?search, ?page, ?limit)   published events, past ones included like Dove
//   GET  /events/:id
//   POST /events/:id/register   dupe@example.com → 409 with the existing registration
//                               first name "Fail" → 500; events event-full / event-ended / event-sunday → 400
//   POST /contact               prayer request (public). Message containing "Fail" → 500, name "Slow" → 429, bad category → 400
//   GET  /giving-accounts       active accounts, sorted; ?purpose=TITHE filters (see docs/dove-giving-accounts.md)
//   GET  /confessions (?search, ?category, ?page, ?limit≤100)   published, in staff order, with position
//   GET  /confessions/categories
//   GET  /confessions/:slug     with previous/next. Slugs: confession-for-protection (both voices, 143 listens),
//                               confession-for-peace (female only), confession-of-gratitude and confession-for-wisdom
//                               (no audio, so the phone voice reads them), hidden-draft (404)
//   POST /confessions/:id/listen   204, and the count goes up
//   GET  /scriptures/current    { week, year }; set STUB_NO_SCRIPTURE=1 to get nulls
//   GET  /settings/church/public  the church's name, phone and WhatsApp number
//   GET  /social-links          Instagram and Facebook; set STUB_NO_SOCIALS=1 for an empty list
//   GET  /night-prayer/next     STUB_NIGHT_PRAYER=upcoming (default) | live | ended | cancelled | inactive
//   POST /push/subscribe, /push/unsubscribe, /push/test-self, PATCH /push/topics   accepted, nothing is stored or sent
//   GET  /public/confession-audio/...   a 6-second silent MP3, with Range support

const PORT = Number(process.env.STUB_PORT ?? 4010);
const APP = process.env.APP_ORIGIN ?? "http://localhost:3100";
const DELAY_MS = 500;

const church = {
  id: "church-1",
  name: "Abiding Word Of Grace Missions",
  slug: "abwog",
  email: "info@abwog.org",
  phone: "+2348000000000",
  websiteUrl: "https://abwog.org",
  shortName: "Amazing Grace",
  whatsappNumber: "+2348012345678",
};

const departments = [
  { id: "dept-choir", name: "Choir", description: "Music & worship ministry" },
  { id: "dept-media", name: "Media & Tech", description: "Sound, livestream and visuals" },
  { id: "dept-ushers", name: "Ushers & Protocol", description: "Hospitality and sanctuary" },
  { id: "dept-children", name: "Children's Ministry", description: "Teaching and nurturing children" },
  { id: "dept-prayer", name: "Prayer Team", description: "Intercession for the church" },
  { id: "dept-evangelism", name: "Evangelism", description: "Outreach and soul winning" },
];

type Person = Record<string, unknown> & { departments: typeof departments };

const people: Record<string, Person> = {
  "member-sarah": {
    id: "p-sarah",
    firstName: "Sarah",
    lastName: "Adeyemi",
    email: "sarah.adeyemi@example.com",
    phone: "+2348034567890",
    gender: "FEMALE",
    dateOfBirth: "1990-12-04",
    address: "14 Olive Garden Street, Ikeja, Lagos",
    membershipStatus: "WORKER",
    departments: [departments[0], departments[1]],
    namesConfirmed: true,
    hasPin: true,
  },
  "new-visitor": {
    id: "p-new",
    firstName: "New",
    lastName: "Visitor",
    email: "newcomer@example.com",
    phone: null,
    gender: null,
    dateOfBirth: null,
    address: null,
    membershipStatus: "VISITOR",
    departments: [],
    namesConfirmed: false,
    hasPin: false,
  },
  "member-tolu": {
    id: "p-tolu",
    firstName: "Tolu",
    lastName: "Bello",
    email: "tolu.bello@example.com",
    phone: null,
    gender: "FEMALE",
    dateOfBirth: null,
    address: null,
    membershipStatus: "MEMBER",
    departments: [],
    namesConfirmed: true,
    hasPin: true,
  },
  "leader-no-dept": {
    id: "p-leader",
    firstName: "John",
    lastName: "Okafor",
    email: "john.okafor@example.com",
    phone: "08051234567",
    gender: "MALE",
    dateOfBirth: null,
    address: null,
    membershipStatus: "LEADER",
    departments: [],
    namesConfirmed: true,
    hasPin: false,
  },
};

// ── Family links ───────────────────────────────────────────────────────────
interface StubRelative {
  relationshipId: string;
  ownerKey: string;
  person: { id: string; firstName: string; lastName: string };
  relationship: string;
  relationshipNote: string | null;
  addedByMe: boolean;
  claimed: boolean;
  email: string | null;
  phone: string | null;
}

const relatives: StubRelative[] = [
  {
    relationshipId: "rel-1",
    ownerKey: "member-sarah",
    person: { id: "p-tunde", firstName: "Tunde", lastName: "Adeyemi" },
    relationship: "SPOUSE",
    relationshipNote: null,
    addedByMe: false,
    claimed: true,
    email: "tunde.adeyemi@example.com",
    phone: "+2348098765432",
  },
  {
    relationshipId: "rel-2",
    ownerKey: "member-sarah",
    person: { id: "p-ada", firstName: "Ada", lastName: "Adeyemi" },
    relationship: "CHILD",
    relationshipNote: null,
    addedByMe: true,
    claimed: false,
    email: null,
    phone: "+2348071112222",
  },
];

const maskPhone = (phone: string) => `•••• ••• ${phone.slice(-4)}`;
const maskStubEmail = (email: string) => `${email[0]}•••@${email.split("@")[1]}`;

function relativeView(r: StubRelative) {
  return {
    relationshipId: r.relationshipId,
    person: r.person,
    relationship: r.relationship,
    relationshipNote: r.relationshipNote,
    addedByMe: r.addedByMe,
    claimed: r.claimed,
    maskedEmail: r.email ? maskStubEmail(r.email) : null,
    maskedPhone: r.phone ? maskPhone(r.phone) : null,
    canSendClaimLink: r.addedByMe && !r.claimed && Boolean(r.phone),
    canSendInviteEmail: r.addedByMe && !r.claimed && Boolean(r.email),
  };
}

const lastTen = (value: unknown) => String(value ?? "").replace(/\D/g, "").slice(-10);

/** Contact details that already belong to someone (the stub people and anyone added in this run). */
/** Which submitted field already belongs to someone else (Dove sends it as `field`; see docs/dove-contact-conflict-field.md). */
function takenContactField(email?: string, phone?: string, exceptPersonId?: string): "email" | "phone" | null {
  const others = [...Object.values(people).filter((p) => p.id !== exceptPersonId), ...relatives];
  const emails = others.map((p) => p.email).filter(Boolean).map((e) => String(e).toLowerCase());
  const phones = others.map((p) => p.phone).filter(Boolean).map(lastTen);
  if (email && emails.includes(email.trim().toLowerCase())) return "email";
  if (phone && lastTen(phone).length === 10 && phones.includes(lastTen(phone))) return "phone";
  return null;
}

const DAY = 86_400_000;
const at = (days: number, hour: number, durationHours = 2) => {
  const start = new Date(Date.now() + days * DAY);
  start.setUTCHours(hour, 0, 0, 0);
  return { startDate: start.toISOString(), endDate: new Date(start.getTime() + durationHours * 3_600_000).toISOString() };
};

const baseEvent = {
  imageUrl: null,
  capacity: null,
  requiresRegistration: true,
  isFeatured: false,
  highlights: null,
  registeredCount: 12,
};

const events = [
  {
    ...baseEvent,
    id: "event-youth",
    title: "Youth Conference 2026",
    description: "Three days of worship, teaching and games for young people.\n\nBring a friend!",
    category: "CONFERENCE",
    location: "Main Auditorium, 14 Faith Avenue, Ikeja",
    ...at(14, 17, 48),
    isFeatured: true,
    capacity: 500,
    highlights: ["Live worship", "Team games and leaderboard", "Career clinic"],
  },
  {
    ...baseEvent,
    id: "event-vigil",
    title: "Night of Encounter",
    description: "An all-night prayer vigil.",
    category: "VIGIL",
    location: "Main Auditorium",
    ...at(5, 21, 8),
  },
  {
    ...baseEvent,
    id: "event-sunday",
    title: "Sunday Celebration Service",
    description: "Join us every Sunday. No registration needed.",
    category: "WORSHIP",
    location: "Main Auditorium",
    ...at(3, 8, 3),
    requiresRegistration: false,
  },
  {
    ...baseEvent,
    id: "event-full",
    title: "Leaders' Retreat",
    description: "A retreat for church leaders. All places are taken.",
    category: "GENERAL",
    location: "Retreat Centre, Ibadan",
    ...at(30, 9, 30),
    capacity: 40,
    registeredCount: 40,
  },
  {
    ...baseEvent,
    id: "event-ended",
    title: "Easter Outreach",
    description: "Thank you to everyone who joined.",
    category: "OUTREACH",
    location: "Community Hall",
    ...at(-20, 10, 4),
  },
];

const PURPOSES: string[] = ["TITHE", "OFFERING", "BUILDING", "MISSIONS", "SEED", "SPECIAL"];

const givingAccounts = [
  {
    id: "give-tithe",
    label: "Tithes & Offerings",
    bankName: "GTBank",
    accountName: "Abiding Word Of Grace Missions",
    accountNumber: "0123456789",
    currency: "NGN",
    note: "Use your name and the purpose as the transfer narration.",
    purposes: ["TITHE", "OFFERING", "SEED"],
    sortOrder: 0,
  },
  {
    id: "give-building",
    label: "Building Project",
    bankName: "Zenith Bank",
    accountName: "Abiding Word Of Grace Missions (Building)",
    accountNumber: "1012345678",
    currency: "NGN",
    note: null,
    purposes: ["BUILDING", "OFFERING"],
    sortOrder: 1,
  },
  {
    id: "give-usd",
    label: "Missions (USD)",
    bankName: "Zenith Bank",
    accountName: "Abiding Word Of Grace Missions",
    accountNumber: "5012345678",
    currency: "USD",
    note: "For gifts from outside Nigeria.",
    purposes: ["TITHE", "OFFERING", "BUILDING", "MISSIONS", "SEED"],
    sortOrder: 2,
  },
];

const registrationFor = (n: number) => ({
  id: `reg-${n}`,
  registrationNumber: `REG-2026-${String(n).padStart(4, "0")}`,
  token: `stub-token-${n}`,
  // 1x1 transparent-ish PNG stands in for the QR code.
  qrCodeDataUrl:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  team: { id: "team-1", name: "Team Grace", color: "#5B2C5E" },
});
let registrationCount = 100;

type StubConfession = {
  id: string;
  slug: string;
  title: string;
  body: string;
  scriptureRef: string | null;
  category: string | null;
  status: "DRAFT" | "PUBLISHED";
  sortOrder: number;
  listenCount: number;
  voices: Array<"female" | "male">;
};

const confessions: StubConfession[] = [
  {
    id: "conf-1",
    slug: "confession-for-protection",
    title: "Confession for Protection",
    scriptureRef: "Psalm 91:1-4",
    category: "Protection",
    status: "PUBLISHED",
    sortOrder: 0,
    listenCount: 143,
    voices: ["female", "male"],
    body: `He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty. I will say of the Lord, He is my refuge and my fortress: my God; in him will I trust.

Surely he shall deliver me from the snare of the fowler, and from the noisome pestilence. He shall cover me with his feathers, and under his wings shall I trust: his truth shall be my shield and buckler.`,
  },
  {
    id: "conf-2",
    slug: "confession-for-peace",
    title: "Confession for Peace",
    scriptureRef: "John 14:27",
    category: "Peace",
    status: "PUBLISHED",
    sortOrder: 1,
    listenCount: 1,
    voices: ["female"],
    body: `Peace I leave with you, my peace I give unto you. I receive the peace of God today. My heart is not troubled, neither is it afraid.

I rest in the Lord. Every worry I carry, I lay down at his feet.`,
  },
  {
    id: "conf-3",
    slug: "confession-of-gratitude",
    title: "Confession of Gratitude",
    scriptureRef: "Psalm 100:4",
    category: "Provision",
    status: "PUBLISHED",
    sortOrder: 2,
    listenCount: 0,
    voices: [],
    body: `Thank you, Lord, for waking me up today. Thank you for your goodness over my life. I enter your gates with thanksgiving and your courts with praise.

You have been faithful in every season. You have provided for me when I could not see the way. I will not forget your benefits.

Today I choose joy. Today I choose gratitude. My cup runs over, and I give you glory.`,
  },
  {
    id: "conf-4",
    slug: "confession-for-wisdom",
    title: "Confession for Wisdom and Guidance",
    scriptureRef: "James 1:5",
    category: null,
    status: "PUBLISHED",
    sortOrder: 3,
    listenCount: 28,
    voices: [],
    body: `I ask God for wisdom, and he gives it to me liberally and without reproach. I am led by the Spirit of God in every decision I make.`,
  },
  {
    id: "conf-5",
    slug: "hidden-draft",
    title: "Hidden Draft",
    scriptureRef: null,
    category: null,
    status: "DRAFT",
    sortOrder: 4,
    listenCount: 0,
    voices: [],
    body: "Not published yet.",
  },
];

const published = () => confessions.filter((c) => c.status === "PUBLISHED").sort((a, b) => a.sortOrder - b.sortOrder);
const wordCount = (text: string) => text.trim().split(/\s+/).length;
const excerptOf = (text: string) => (text.length <= 160 ? text : `${text.slice(0, 160).replace(/\s+\S*$/, "")}…`);

function confessionItem(c: StubConfession) {
  const audio: Record<string, { url: string; durationSec: number }> = {};
  for (const voice of c.voices) {
    audio[voice] = { url: `/public/confession-audio/${c.id}/${voice}-a1b2c3d4.mp3`, durationSec: 6 };
  }
  const index = published().findIndex((p) => p.id === c.id);
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    excerpt: excerptOf(c.body),
    scriptureRef: c.scriptureRef,
    category: c.category,
    status: c.status,
    position: index >= 0 ? index + 1 : null,
    wordCount: wordCount(c.body),
    listenCount: c.listenCount,
    audio,
  };
}

async function serveSilence(req: Request): Promise<Response> {
  const file = Bun.file(new URL("./fixtures/silence.mp3", import.meta.url).pathname);
  const size = file.size;
  const headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable" };
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range) return new Response(file, { headers: { ...headers, "Content-Length": String(size) } });
  const start = range[1] ? Number(range[1]) : 0;
  const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
  });
}

const VALID_PIN = "4729";

/** Stub login lookup: matches email or the last 10 digits of a phone. */
function findByIdentifier(identifier: string): string | undefined {
  const needle = identifier.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "").slice(-10);
  return Object.entries(people).find(([, p]) => {
    const email = String(p.email ?? "").toLowerCase();
    const phone = String(p.phone ?? "").replace(/\D/g, "").slice(-10);
    return needle === email || (digits.length === 10 && digits === phone);
  })?.[0];
}

// Session token → who it belongs to and whether they have a PIN (changed by PUT /profile/me/pin).
const sessions = new Map<string, { key: string; hasPin: boolean }>();

function startSession(key: string, hasPin: boolean): string {
  const token = `stub-session-${key}-${crypto.randomUUID()}`;
  sessions.set(token, { key, hasPin });
  return token;
}

/** Ends sessions as Dove does on a PIN change or sign-out. Every device for Tolu; only this token otherwise. */
function revokeSessions(key: string, token: string): void {
  if (key !== "member-tolu") {
    sessions.delete(token);
    return;
  }
  for (const [t, session] of sessions) if (session.key === key) sessions.delete(t);
}

function sessionFrom(req: Request): { token: string; key: string; hasPin: boolean } | Response {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const session = sessions.get(token);
  return session ? { token, ...session } : fail(401, "Unauthorized");
}

const ok = (data: unknown, message = "OK") =>
  Response.json({ success: true, message, data, timestamp: new Date().toISOString() });

function fail(statusCode: number, message: string, code?: string, extra: Record<string, unknown> = {}): Response {
  return Response.json({ success: false, statusCode, message, ...(code ? { code } : {}), ...extra }, { status: statusCode });
}
function resolve(token: string): Person | Response {
  if (token === "expired-link") {
    return fail(400, "Magic link has expired. Please request a new one.", "PROFILE_LINK_EXPIRED");
  }
  const person = people[token];
  return person ?? fail(400, "Invalid or expired magic link", "PROFILE_LINK_INVALID");
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    await Bun.sleep(DELAY_MS);
    const url = new URL(req.url);
    const match = url.pathname.match(/^\/api\/v1\/profile\/([^/]+)$/);

    if (req.method === "POST" && url.pathname === "/api/v1/profile/claim") {
      const { email } = (await req.json()) as { email?: string };
      const token = email?.includes("new") ? "new-visitor" : "member-sarah";
      console.log(`\n✉️  Link for ${email}: ${APP}/profile/${token}\n`);
      return ok(
        { message: "If an account or record matches this contact, a magic link has been sent." },
        "Profile claim requested",
      );
    }

    if (req.method === "POST" && url.pathname === "/api/v1/profile/login") {
      const { identifier, pin } = (await req.json()) as { identifier?: string; pin?: string };
      if (!identifier || !pin) return fail(400, "Identifier and PIN are required");
      const lowered = identifier.trim().toLowerCase();
      if (lowered === "slow@example.com") return fail(429, "Too many requests");
      if (lowered === "locked@example.com") {
        return Response.json(
          {
            success: false,
            statusCode: 403,
            message: "Account locked. Try again in 15 minutes.",
            code: "PIN_LOCKED",
            lockedUntil: new Date(Date.now() + 15 * 60_000).toISOString(),
          },
          { status: 403 },
        );
      }
      const key = findByIdentifier(identifier);
      if (!key) return fail(401, "Invalid credentials", "INVALID_CREDENTIALS");
      const person = people[key];
      if (!person.hasPin) return fail(401, "No PIN set. Please claim your profile link via email to set your PIN.", "NO_PIN_SET");
      if (pin !== VALID_PIN) {
        return Response.json(
          {
            success: false,
            statusCode: 401,
            message: "Incorrect PIN. 4 attempts remaining.",
            code: "INVALID_PIN",
            attemptsRemaining: 4,
          },
          { status: 401 },
        );
      }
      return ok(
        { accessToken: startSession(key, true), person, church },
        "Member login successful",
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/profile/me") {
      const session = sessionFrom(req);
      if (session instanceof Response) return session;
      // Like Dove: every successful call returns a freshly signed token (sliding session).
      const accessToken = startSession(session.key, session.hasPin);
      return ok({ person: { ...people[session.key], hasPin: session.hasPin }, church, accessToken });
    }

    if (url.pathname.startsWith("/api/v1/profile/me/relatives")) {
      const session = sessionFrom(req);
      if (session instanceof Response) return session;
      const mine = () => relatives.filter((r) => r.ownerKey === session.key);

      if (req.method === "GET" && url.pathname === "/api/v1/profile/me/relatives") {
        return ok({ items: mine().map(relativeView) });
      }

      if (req.method === "POST" && url.pathname === "/api/v1/profile/me/relatives") {
        const body = (await req.json()) as {
          firstName?: string;
          lastName?: string;
          relationship?: string;
          relationshipNote?: string;
          email?: string;
          phone?: string;
        };
        if (body.firstName === "Fail") return fail(500, "Internal server error");
        if (!body.firstName || !body.lastName || !body.relationship) return fail(400, "Name and relationship are required");
        if (!body.email && !body.phone) {
          return fail(400, "Please provide an email address or a phone number.", "CONTACT_REQUIRED");
        }
        const takenField = takenContactField(body.email, body.phone);
        if (takenField) {
          return fail(409, "This email or phone number is already registered.", "CONTACT_ALREADY_REGISTERED", { field: takenField });
        }
        const added: StubRelative = {
          relationshipId: `rel-${crypto.randomUUID().slice(0, 8)}`,
          ownerKey: session.key,
          person: { id: `p-${crypto.randomUUID().slice(0, 8)}`, firstName: body.firstName, lastName: body.lastName },
          relationship: body.relationship,
          relationshipNote: body.relationshipNote ?? null,
          addedByMe: true,
          claimed: false,
          email: body.email?.toLowerCase() ?? null,
          phone: body.phone ?? null,
        };
        relatives.push(added);
        return Response.json(
          { success: true, message: "Relative added", data: { ...relativeView(added), inviteEmailSent: Boolean(added.email) }, timestamp: new Date().toISOString() },
          { status: 201 },
        );
      }

      const idMatch = url.pathname.match(/^\/api\/v1\/profile\/me\/relatives\/([^/]+)(\/claim-link|\/invite-email)?$/);
      if (idMatch) {
        const id = decodeURIComponent(idMatch[1]);
        if (req.method === "DELETE" && !idMatch[2]) {
          const index = relatives.findIndex((r) => r.relationshipId === id && r.ownerKey === session.key);
          if (index === -1) return fail(404, "Relationship not found");
          relatives.splice(index, 1);
          return new Response(null, { status: 204 });
        }
        if (req.method === "POST" && idMatch[2] === "/invite-email") {
          const target = mine().find((r) => r.person.id === id);
          if (!target || !target.addedByMe) return fail(403, "You can only invite someone you added.", "NOT_CREATOR");
          if (target.claimed) return fail(409, "This person has already set up their profile.", "ALREADY_CLAIMED");
          if (!target.email) return fail(409, "This person has no email address.", "NO_EMAIL");
          return ok({
            sent: true,
            maskedEmail: maskStubEmail(target.email),
            expiresAt: new Date(Date.now() + 2 * DAY).toISOString(),
          });
        }
        if (req.method === "POST" && idMatch[2] === "/claim-link") {
          const target = mine().find((r) => r.person.id === id);
          if (!target || !target.addedByMe) return fail(403, "You can only send a link to someone you added.", "NOT_CREATOR");
          if (target.claimed) return fail(409, "This person has already set up their profile.", "ALREADY_CLAIMED");
          if (!target.phone) return fail(409, "This person has no phone number.", "NO_PHONE");
          const link = `${APP}/profile/member-sarah`;
          const text = `Hi ${target.person.firstName}, it's Sarah. I've added you to ABWOG so we're all connected. Open this link to set up your profile: ${link}`;
          return ok({
            url: link,
            whatsappUrl: `https://wa.me/${target.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`,
            expiresAt: new Date(Date.now() + 2 * DAY).toISOString(),
          });
        }
      }
      return fail(404, "Not found");
    }

    if (req.method === "PUT" && url.pathname === "/api/v1/profile/me/pin") {
      const session = sessionFrom(req);
      if (session instanceof Response) return session;
      const { currentPin, newPin } = (await req.json()) as { currentPin?: string; newPin?: string };
      if (!newPin || !/^\d{4}$/.test(newPin)) return fail(400, "PIN must be 4 digits");
      if (session.hasPin && !currentPin) {
        return fail(400, "Current PIN is required to change your PIN", "CURRENT_PIN_REQUIRED");
      }
      if (session.hasPin && currentPin !== VALID_PIN) {
        return Response.json(
          {
            success: false,
            statusCode: 401,
            message: "Incorrect PIN. 4 attempts remaining.",
            code: "INVALID_PIN",
            attemptsRemaining: 4,
          },
          { status: 401 },
        );
      }
      // Like Dove: the token used here stops working, and a replacement comes back.
      revokeSessions(session.key, session.token);
      const accessToken = startSession(session.key, true);
      return ok({ message: "PIN updated successfully", accessToken }, "PIN updated successfully");
    }

    if (req.method === "POST" && url.pathname === "/api/v1/profile/logout") {
      const session = sessionFrom(req);
      if (session instanceof Response) return session;
      revokeSessions(session.key, session.token);
      return ok({ message: "Signed out" }, "Signed out");
    }

    if (req.method === "GET" && url.pathname === "/api/v1/events") {
      const category = url.searchParams.get("category");
      const search = url.searchParams.get("search")?.toLowerCase();
      const page = Number(url.searchParams.get("page") ?? 1);
      const limit = Number(url.searchParams.get("limit") ?? 10);
      const filtered = events
        .filter((e) => !category || e.category === category)
        .filter((e) => !search || `${e.title} ${e.description}`.toLowerCase().includes(search))
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
      const items = filtered.slice((page - 1) * limit, page * limit);
      return ok(
        { items, meta: { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) } },
        "List of events retrieved successfully",
      );
    }

    const eventMatch = url.pathname.match(/^\/api\/v1\/events\/([^/]+)(\/register)?$/);
    if (eventMatch) {
      const event = events.find((e) => e.id === decodeURIComponent(eventMatch[1]));
      if (!event) return fail(404, `Event with ID "${eventMatch[1]}" not found`);

      if (req.method === "GET" && !eventMatch[2]) return ok(event, "Event details retrieved successfully");

      if (req.method === "POST" && eventMatch[2]) {
        const body = (await req.json()) as { firstName?: string; email?: string; phone?: string };
        if (!body.email && !body.phone) return fail(400, "Either email or phone must be provided");
        if (body.firstName === "Fail") return fail(500, "Internal server error");
        if (!event.requiresRegistration) return fail(400, "Registration is not required for this event.");
        if (event.endDate < new Date().toISOString()) {
          return fail(400, "Registration is closed for this event because it has already ended.");
        }
        if (event.capacity != null && event.registeredCount >= event.capacity) {
          return fail(400, "Registration is closed because this event has reached capacity.");
        }
        if (body.email === "dupe@example.com") {
          // Nest's ConflictException(object) sends the object as the body.
          return Response.json(
            { statusCode: 409, message: "Attendee has already registered for this event", registration: registrationFor(7) },
            { status: 409 },
          );
        }
        return Response.json(
          {
            success: true,
            message: "Registration successful",
            data: { message: "Registration successful", registration: registrationFor(++registrationCount) },
            timestamp: new Date().toISOString(),
          },
          { status: 201 },
        );
      }
    }

    if (req.method === "POST" && url.pathname === "/api/v1/contact") {
      const body = (await req.json()) as { type?: string; name?: string; email?: string; category?: string; message?: string; isPrivate?: boolean };
      const categories = ["Healing & Health", "Family & Marriage", "Financial Breakthrough", "Spiritual Growth", "General Prayer"];
      if (body.type !== "prayer" || !body.name || !body.email || !body.message) return fail(400, "Invalid submission", "VALIDATION_ERROR");
      if (!body.category || !categories.includes(body.category)) return fail(400, "Invalid category", "VALIDATION_ERROR");
      if (body.name === "Slow") return fail(429, "Too many requests");
      if (body.message.includes("Fail")) return fail(500, "Internal server error");
      return Response.json(
        { success: true, message: "Your prayer request has been submitted successfully.", data: { id: "contact_stub", isPrivate: body.isPrivate ?? false }, timestamp: new Date().toISOString() },
        { status: 201 },
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/giving-accounts") {
      const purpose = url.searchParams.get("purpose");
      if (purpose && !PURPOSES.includes(purpose)) return fail(400, "Invalid purpose", "VALIDATION_ERROR");
      const list = givingAccounts.filter((a) => !purpose || a.purposes.includes(purpose));
      return ok([...list].sort((a, b) => a.sortOrder - b.sortOrder), "Giving accounts retrieved successfully");
    }

    if (req.method === "GET" && url.pathname.startsWith("/public/confession-audio/")) return serveSilence(req);

    if (req.method === "GET" && url.pathname === "/api/v1/night-prayer/next") {
      const mode = process.env.STUB_NIGHT_PRAYER ?? "upcoming";
      const now = Date.now();
      const minutes = (n: number) => new Date(now + n * 60_000).toISOString();
      const base = {
        title: "Night Prayer",
        description: "Join us every night as we end the day in prayer.",
        imageUrl: null,
        meetUrl: "https://meet.google.com/abc-defg-hij",
        note: null,
        now: new Date(now).toISOString(),
      };
      const times: Record<string, object> = {
        upcoming: { status: "upcoming", startsAt: minutes(12), joinOpensAt: minutes(2), endsAt: minutes(72) },
        live: { status: "live", startsAt: minutes(-5), joinOpensAt: minutes(-15), endsAt: minutes(55) },
        ended: { status: "ended", startsAt: minutes(60 * 22), joinOpensAt: minutes(60 * 22 - 10), endsAt: minutes(60 * 23) },
        cancelled: { status: "cancelled", startsAt: minutes(60), joinOpensAt: minutes(50), endsAt: minutes(120), note: "No prayer tonight. God bless you." },
      };
      if (mode === "inactive") {
        return ok(
          { status: "inactive", title: null, description: null, imageUrl: null, meetUrl: null, startsAt: null, joinOpensAt: null, endsAt: null, note: null, now: base.now },
          "Night prayer retrieved successfully",
        );
      }
      return ok({ ...base, ...(times[mode] ?? times.upcoming) }, "Night prayer retrieved successfully");
    }

    if (url.pathname.startsWith("/api/v1/push/")) {
      const body = (await req.json().catch(() => ({}))) as { endpoint?: string; subscription?: { endpoint?: string } };
      if (!(body.endpoint ?? body.subscription?.endpoint)?.startsWith("https://")) {
        return fail(400, "endpoint must be an https URL", "VALIDATION_ERROR");
      }
      return ok({ subscribed: true }, "OK");
    }

    if (req.method === "GET" && url.pathname === "/api/v1/scriptures/current") {
      if (process.env.STUB_NO_SCRIPTURE) return ok({ week: null, year: null }, "Current scriptures retrieved successfully");
      return ok(
        {
          week: {
            id: "scripture-week",
            kind: "WEEK",
            text: "Then he said, I will make all my goodness pass before you, and I will proclaim the name of the Lord before you. I will be gracious to whom I will be gracious and I will have compassion on whom I will have compassion.",
            reference: "Exodus 33:19",
            translation: "NKJV",
            givenBy: "Rev. Deji Olabode",
            startsOn: "2026-11-02",
          },
          year: {
            id: "scripture-year",
            kind: "YEAR",
            text: "Behold, I will do a new thing, now it shall spring forth; shall you not know it? I will even make a road in the wilderness and rivers in the desert.",
            reference: "Isaiah 43:19",
            translation: "NKJV",
            givenBy: null,
            startsOn: "2026-01-01",
          },
        },
        "Current scriptures retrieved successfully",
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/settings/church/public") {
      return ok(
        { name: "PKA Amazing Grace Bible Church", shortName: "Amazing Grace", phone: null, whatsappNumber: "+2348012345678" },
        "Church contact retrieved successfully",
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/social-links") {
      if (process.env.STUB_NO_SOCIALS) return ok([], "Social links retrieved successfully");
      return ok(
        [
          { id: "social-1", platform: "instagram", url: "https://instagram.com/abwoghq", handle: "@abwoghq" },
          { id: "social-2", platform: "facebook", url: "https://facebook.com/abwoghq", handle: null },
        ],
        "Social links retrieved successfully",
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/confessions") {
      const search = url.searchParams.get("search")?.toLowerCase();
      const category = url.searchParams.get("category")?.toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
      const limit = Number(url.searchParams.get("limit") ?? 20);
      if (limit > 100) return fail(400, "Limit cannot exceed 100 for public requests");
      const filtered = published()
        .filter((c) => !category || c.category?.toLowerCase() === category)
        .filter((c) => !search || `${c.title} ${c.body}`.toLowerCase().includes(search));
      return ok(
        {
          items: filtered.slice((page - 1) * limit, page * limit).map(confessionItem),
          meta: { total: filtered.length, page, limit, totalPages: Math.ceil(filtered.length / limit) },
        },
        "Confessions retrieved successfully",
      );
    }

    if (req.method === "GET" && url.pathname === "/api/v1/confessions/categories") {
      const names = [...new Set(published().map((c) => c.category).filter((c): c is string => Boolean(c)))].sort();
      return ok(names, "Categories retrieved successfully");
    }

    const confessionMatch = url.pathname.match(/^\/api\/v1\/confessions\/([^/]+?)(\/listen)?$/);
    if (confessionMatch) {
      const key = decodeURIComponent(confessionMatch[1]);
      if (req.method === "POST" && confessionMatch[2]) {
        const target = published().find((c) => c.id === key);
        if (!target) return fail(404, "Confession not found");
        target.listenCount += 1;
        return new Response(null, { status: 204 });
      }
      if (req.method === "GET" && !confessionMatch[2]) {
        const list = published();
        const index = list.findIndex((c) => c.slug === key || c.id === key);
        if (index < 0) return fail(404, "Confession not found");
        const neighbour = (c?: StubConfession) => (c ? { slug: c.slug, title: c.title } : null);
        return ok(
          { ...confessionItem(list[index]), body: list[index].body, previous: neighbour(list[index - 1]), next: neighbour(list[index + 1]) },
          "Confession retrieved successfully",
        );
      }
    }

    if (match && req.method === "GET") {
      const person = resolve(decodeURIComponent(match[1]));
      if (person instanceof Response) return person;
      return ok({ person, church, availableDepartments: departments });
    }

    if (match && req.method === "PATCH") {
      const person = resolve(decodeURIComponent(match[1]));
      if (person instanceof Response) return person;
      const body = (await req.json()) as Record<string, unknown> & { departmentIds?: string[] };
      console.log("PATCH payload:", body);
      if (body.firstName === "Fail") return fail(500, "Internal server error");
      if (body.membershipStatus === "WORKER" && !body.departmentIds?.length) {
        return fail(400, "Please select at least one department", "DEPARTMENT_REQUIRED");
      }
      const takenField = takenContactField(body.email as string, body.phone as string, person.id as string);
      if (takenField) {
        return fail(409, "This email or phone number is already registered.", "CONTACT_ALREADY_REGISTERED", { field: takenField });
      }
      const hasPin = Boolean(body.pin || person.hasPin);
      const fields = { ...body };
      delete fields.pin;
      const saved = {
        ...person,
        ...fields,
        namesConfirmed: true,
        hasPin,
        departments: departments.filter((d) => body.departmentIds?.includes(d.id)),
      };
      // Like Dove: a save that leaves the person with a PIN also signs them in.
      const key = decodeURIComponent(match![1]);
      const accessToken = hasPin ? startSession(key, true) : undefined;
      return ok(
        { message: "Profile updated successfully", person: saved, ...(accessToken ? { accessToken } : {}) },
        "Profile updated successfully",
      );
    }

    return fail(404, "Not found");
  },
});

console.log(`Dove stub listening on http://localhost:${PORT}/api/v1`);
console.log(`Public: ${APP}/ · /events · /events/event-youth · /give · /confessions`);
console.log(`Try: ${APP}/profile/member-sarah · /profile/new-visitor · /profile/expired-link · /profile/used`);
