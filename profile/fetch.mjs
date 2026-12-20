import fs from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const cfg = JSON.parse(await fs.readFile(new URL('profile/config.json', ROOT), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set, so nothing was fetched. Cards will use sample data until it is.');
  process.exit(0);
}

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables })
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API error: ${JSON.stringify(json.errors ?? json.message ?? res.status)}`);
  return json.data;
}

const login = cfg.username;

const base = await gql(`query($login:String!){ user(login:$login){
  createdAt followers{totalCount} following{totalCount}
  pullRequests{totalCount} issues{totalCount}
  repositories(ownerAffiliations:OWNER, privacy:PUBLIC){totalCount}
}}`, { login });
const u = base.user;

// repos: stars + language sizes (public, non-fork)
let stars = 0;
const langs = new Map();
let after = null;
for (;;) {
  const page = await gql(`query($login:String!,$after:String){ user(login:$login){
    repositories(first:100, after:$after, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
      pageInfo{hasNextPage endCursor}
      nodes{ stargazerCount languages(first:20, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name color } } } }
    }}}`, { login, after });
  const r = page.user.repositories;
  for (const repo of r.nodes) {
    stars += repo.stargazerCount;
    for (const e of repo.languages.edges) {
      const cur = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
      cur.size += e.size;
      langs.set(e.node.name, cur);
    }
  }
  if (!r.pageInfo.hasNextPage) break;
  after = r.pageInfo.endCursor;
}

// last 12 months of the contribution calendar
const now = new Date();
const from = new Date(now.getTime() - 364 * 864e5);
const cal = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
  contributionsCollection(from:$from, to:$to){ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount weekday } } } }
}}`, { login, from: from.toISOString(), to: now.toISOString() });
const calendar = cal.user.contributionsCollection.contributionCalendar;

// lifetime commits: one query per year (the API allows 1 year per range)
let commits = 0;
for (let y = new Date(u.createdAt).getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
  const a = new Date(Date.UTC(y, 0, 1));
  const b = new Date(Math.min(Date.UTC(y, 11, 31, 23, 59, 59), now.getTime()));
  const r = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
    contributionsCollection(from:$from, to:$to){ totalCommitContributions } }}`, { login, from: a.toISOString(), to: b.toISOString() });
  commits += r.user.contributionsCollection.totalCommitContributions;
}

const out = {
  fetchedAt: now.toISOString(),
  login,
  createdAt: u.createdAt,
  followers: u.followers.totalCount,
  following: u.following.totalCount,
  stats: { commits, pullRequests: u.pullRequests.totalCount, issues: u.issues.totalCount, stars, repos: u.repositories.totalCount },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
  calendar: {
    total: calendar.totalContributions,
    weeks: calendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })))
  }
};
await fs.mkdir(new URL('profile/data/', ROOT), { recursive: true });
await fs.writeFile(new URL('profile/data/github.json', ROOT), JSON.stringify(out, null, 2));
console.log(`Saved profile/data/github.json (${out.stats.commits} commits, ${out.calendar.total} contributions in the last year)`);
