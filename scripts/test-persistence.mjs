// Automated Hybrid Auth & Persistence Test Script
// Tests:
//  1. Signup -> response contains token + Set-Cookie + isNewUser=true + profileComplete=false
//  2. GET /api/me with ONLY Authorization: Bearer <token> (no cookie) -> 200
//  3. Complete onboarding via PUT /api/profile -> profileComplete=true
//  4. POST /api/auth/logout -> invalidates session
//  5. Login with wrong PIN -> 401 "Wrong PIN, try again"
//  6. Login with same name in DIFFERENT CASE + extra spaces -> 200, isNewUser=false, same data
//  7. GET /api/me with ONLY cookie (no Authorization header) -> 200

const BASE = process.env.TEST_URL || 'http://127.0.0.1:3000';

function assert(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`PASS: ${msg}`);
}

async function run() {
  const uniqueName = `VerifyUser${Date.now()}`;
  const pin = '4821';

  // 1. Signup
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'SpeakUp' },
    body: JSON.stringify({ name: uniqueName, pin }),
  });
  const loginJson = await loginRes.json();
  assert(loginRes.status === 200 && loginJson.ok === true, 'Signup returns 200 ok');
  assert(typeof loginJson.token === 'string' && loginJson.token.length > 20, 'Signup returns session token in JSON');
  assert(loginJson.isNewUser === true, 'Signup marks isNewUser=true');
  assert(loginJson.profileComplete === false, 'Signup marks profileComplete=false');

  const token = loginJson.token;
  const userId = loginJson.user.id;

  // 2. Call /api/me with ONLY Authorization Bearer header (no cookie)
  const meBearer = await fetch(`${BASE}/api/me`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Requested-With': 'SpeakUp' },
  });
  const meBearerJson = await meBearer.json();
  assert(meBearer.status === 200 && meBearerJson.user?.id === userId, '/api/me with ONLY Bearer token returns 200 & matching user');

  // 3. Complete onboarding
  const profRes = await fetch(`${BASE}/api/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Requested-With': 'SpeakUp',
    },
    body: JSON.stringify({
      level: 'college',
      goal: 'IIT',
      buddyId: 'balu',
      completeOnboarding: true,
    }),
  });
  const profJson = await profRes.json();
  assert(profRes.ok && profJson.profileComplete === true, 'Onboarding saves and marks profileComplete=true');

  // 4. Logout
  const logoutRes = await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'X-Requested-With': 'SpeakUp' },
  });
  assert(logoutRes.ok, 'Logout succeeds');

  const afterLogout = await fetch(`${BASE}/api/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(afterLogout.status === 401, 'Old Bearer token rejected after logout');

  // 5. Wrong PIN
  const wrongRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'SpeakUp' },
    body: JSON.stringify({ name: uniqueName, pin: '9999' }),
  });
  const wrongJson = await wrongRes.json();
  assert(wrongRes.status === 401 && wrongJson.error === 'Wrong PIN, try again', 'Wrong PIN rejected with clear message');

  // 6. Login again with different letter case + whitespace
  const altCaseName = `  ${uniqueName.toUpperCase()}  `;
  const reloginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'SpeakUp' },
    body: JSON.stringify({ name: altCaseName, pin }),
  });
  const reloginJson = await reloginRes.json();
  assert(reloginRes.status === 200 && reloginJson.user?.id === userId, 'Case-insensitive login restores SAME account ID');
  assert(reloginJson.isNewUser === false && reloginJson.profileComplete === true, 'Returning user skips onboarding');
  assert(reloginJson.user?.goal === 'IIT' && reloginJson.user?.buddyId === 'balu', 'Saved profile data restored identically');

  // Extract cookie for cookie-only check
  const setCookie = reloginRes.headers.get('set-cookie') || '';
  const cookiePair = setCookie.split(';')[0];
  assert(cookiePair.startsWith('speakup_session='), 'Login sets speakup_session cookie');

  // 7. Call /api/me with ONLY cookie (no Authorization header)
  const meCookie = await fetch(`${BASE}/api/me`, {
    headers: { Cookie: cookiePair },
  });
  const meCookieJson = await meCookie.json();
  assert(meCookie.status === 200 && meCookieJson.user?.id === userId, '/api/me with ONLY cookie returns 200 & matching user');

  // Cleanup logout
  await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${reloginJson.token}`, 'X-Requested-With': 'SpeakUp' },
  });

  console.log('\nALL HYBRID AUTH & PERSISTENCE CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
