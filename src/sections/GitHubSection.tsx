import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiActivity,
  FiAlertTriangle,
  FiBook,
  FiCalendar,
  FiExternalLink,
  FiGitBranch,
  FiGithub,
  FiMapPin,
  FiRefreshCw,
  FiStar,
  FiUsers,
} from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Reveal } from '../components/ui/Reveal';

/* -------------------------------------------------------------------------- */
/*  API shapes + helpers                                                      */
/* -------------------------------------------------------------------------- */
interface GHUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  location: string | null;
  blog: string | null;
  twitter_username?: string | null;
}

interface GHRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  fork: boolean;
  archived: boolean;
  updated_at: string;
  pushed_at: string;
  homepage: string | null;
}

interface ContributionDay {
  date: string;
  count: number;
  level: number;
}

interface ContributionData {
  total: Record<string, number>;
  contributions: ContributionDay[];
}

interface CachePayload {
  user: GHUser;
  repos: GHRepo[];
  contributions: ContributionData | null;
  savedAt: number;
}

const USERNAME = portfolio.owner.githubUsername;
const PROFILE_URL = portfolio.owner.githubUrl;
const CACHE_KEY = 'ak-github-cache-v1';
const CACHE_TTL = 10 * 60 * 1000;
const CONTRIB_URL = `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`;
const API_HEADERS = { Accept: 'application/vnd.github+json' };

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  Python: '#3776AB',
  Dart: '#0175C2',
  Rust: '#F74C00',
  HTML: '#E34F26',
  CSS: '#1572B6',
  SCSS: '#C6538C',
  Shell: '#89E051',
  'C#': '#178600',
  'C++': '#F34B7D',
  C: '#A8B9CC',
  Java: '#B07219',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
  Go: '#00ADD8',
  Lua: '#000080',
  GLSL: '#5686A5',
  HLSL: '#AAC4FF',
  Vue: '#41B883',
  Svelte: '#FF3E00',
  Astro: '#FF5A03',
};

const langColor = (language: string) => LANG_COLORS[language] ?? '#C5CCDA';

function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

function formatJoined(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function readCache(): CachePayload | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachePayload;
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.user || !Array.isArray(parsed.repos)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(payload: CachePayload) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* storage may be unavailable — data still renders from memory */
  }
}

class GitHubFetchError extends Error {
  rateLimited: boolean;
  constructor(message: string, rateLimited = false) {
    super(message);
    this.name = 'GitHubFetchError';
    this.rateLimited = rateLimited;
  }
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { headers: API_HEADERS, signal, cache: 'no-store' });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new GitHubFetchError("Couldn't reach GitHub from this browser. Check your connection and try again.");
  }
  if (!res.ok) {
    const rateLimited =
      res.status === 429 ||
      (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0');
    if (rateLimited) {
      throw new GitHubFetchError(
        "GitHub's public API rate limit was reached for this network. Please try again in a few minutes, or open the profile directly on GitHub.",
        true,
      );
    }
    if (res.status === 404) {
      throw new GitHubFetchError(`The GitHub user “${USERNAME}” couldn't be found. Check the username in portfolio.ts.`);
    }
    throw new GitHubFetchError(`GitHub responded with an unexpected status (${res.status}). Please try again shortly.`);
  }
  return (await res.json()) as T;
}

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                            */
/* -------------------------------------------------------------------------- */
function GitHubSkeleton() {
  return (
    <div className="gh-skeleton" aria-hidden="true">
      <div className="gh-skeleton__profile glass-card">
        <div className="gh-skel gh-skel--avatar" />
        <div className="gh-skel gh-skel--line gh-skel--w40" />
        <div className="gh-skel gh-skel--line gh-skel--w65" />
        <div className="gh-skel gh-skel--line gh-skel--w85" />
        <div className="gh-skeleton__stats">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="gh-skel gh-skel--stat" />
          ))}
        </div>
      </div>
      <div className="gh-skeleton__side">
        <div className="glass-card gh-skeleton__card">
          <div className="gh-skel gh-skel--line gh-skel--w30" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="gh-skel gh-skel--line gh-skel--w80" />
          ))}
        </div>
        <div className="glass-card gh-skeleton__card">
          <div className="gh-skel gh-skel--line gh-skel--w30" />
          <div className="gh-skeleton__heatmap">
            {Array.from({ length: 63 }, (_, i) => (
              <span key={i} className="gh-skel gh-skel--cell" />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading live GitHub data…</span>
    </div>
  );
}

function Heatmap({ data }: { data: ContributionData }) {
  const days = useMemo(() => {
    const list = Array.isArray(data.contributions) ? data.contributions : [];
    if (list.length === 0) return [];
    // Pad the first week so every column starts on Sunday.
    const first = new Date(`${list[0].date}T00:00:00`);
    const lead = Number.isNaN(first.getTime()) ? 0 : first.getDay();
    const padded: Array<ContributionDay | null> = [...Array.from({ length: lead }, () => null), ...list];
    return padded.slice(-371);
  }, [data]);

  const total = useMemo(() => {
    if (data.total && typeof data.total.lastYear === 'number') return data.total.lastYear;
    return (data.contributions ?? []).reduce((sum, day) => sum + (day.count || 0), 0);
  }, [data]);

  if (days.length === 0) return null;

  return (
    <div className="hm">
      <div className="hm__scroll">
        <div className="hm__grid" role="img" aria-label={`Contribution activity for the last year: ${total} contributions`}>
          {days.map((day, i) =>
            day ? (
              <span
                key={`${day.date}-${i}`}
                className={`hm__cell hm__cell--l${Math.max(0, Math.min(4, day.level || 0))}`}
                title={`${day.count} contribution${day.count === 1 ? '' : 's'} on ${day.date}`}
              />
            ) : (
              <span key={`pad-${i}`} className="hm__cell hm__cell--pad" />
            ),
          )}
        </div>
      </div>
      <div className="hm__foot">
        <span className="hm__total">
          <strong>{formatCount(total)}</strong> contributions in the last year
        </span>
        <span className="hm__legend mono" aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} className={`hm__cell hm__cell--l${level}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section                                                                   */
/* -------------------------------------------------------------------------- */
type LoadState = 'loading' | 'success' | 'error';

/** 09 — GitHub & Contributions: real public API data with cache + graceful failures. */
export function GitHubSection() {
  const [status, setStatus] = useState<LoadState>('loading');
  const [user, setUser] = useState<GHUser | null>(null);
  const [repos, setRepos] = useState<GHRepo[]>([]);
  const [contributions, setContributions] = useState<ContributionData | null>(null);
  const [contribState, setContribState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [error, setError] = useState<string>('');
  const [stale, setStale] = useState(false);
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reqIdRef = useRef(0);

  const load = useCallback(async (force: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqIdRef.current;

    const cached = readCache();
    const fresh = cached && Date.now() - cached.savedAt < CACHE_TTL;
    if (cached && (fresh || !force)) {
      setUser(cached.user);
      setRepos(cached.repos);
      setContributions(cached.contributions);
      setContribState(cached.contributions ? 'ok' : 'error');
      setCachedAt(cached.savedAt);
      setStale(!fresh);
      setStatus('success');
      setError('');
      if (fresh && !force) return;
    } else if (!cached) {
      setStatus('loading');
    }

    // Contributions come from a separate, optional open-source API.
    if (!cached || force) setContribState(cached?.contributions ? 'ok' : 'loading');

    const contributionsPromise = fetch(CONTRIB_URL, { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error(`contributions ${res.status}`);
        return (await res.json()) as ContributionData;
      })
      .catch(() => null);

    try {
      const [userRes, reposRes] = await Promise.all([
        fetchJson<GHUser>(`https://api.github.com/users/${encodeURIComponent(USERNAME)}`, controller.signal),
        fetchJson<GHRepo[]>(
          `https://api.github.com/users/${encodeURIComponent(USERNAME)}/repos?per_page=100&sort=updated`,
          controller.signal,
        ),
      ]);
      if (reqId !== reqIdRef.current) return;
      const cleanRepos = (Array.isArray(reposRes) ? reposRes : []).slice().sort((a, b) => {
        return new Date(b.pushed_at || b.updated_at).getTime() - new Date(a.pushed_at || a.updated_at).getTime();
      });
      setUser(userRes);
      setRepos(cleanRepos);
      setStatus('success');
      setStale(false);
      setError('');

      const contribData = await contributionsPromise;
      if (reqId !== reqIdRef.current) return;
      if (contribData && Array.isArray(contribData.contributions)) {
        setContributions(contribData);
        setContribState('ok');
      } else {
        setContribState('error');
      }

      const savedAt = Date.now();
      setCachedAt(savedAt);
      writeCache({
        user: userRes,
        repos: cleanRepos,
        contributions: contribData && Array.isArray(contribData.contributions) ? contribData : null,
        savedAt,
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      if (reqId !== reqIdRef.current) return;
      const existing = readCache();
      if (existing) {
        // Keep showing the last good data and flag it as cached.
        setUser(existing.user);
        setRepos(existing.repos);
        setContributions(existing.contributions);
        setContribState(existing.contributions ? 'ok' : 'error');
        setCachedAt(existing.savedAt);
        setStale(true);
        setStatus('success');
        setError(err instanceof Error ? err.message : 'GitHub data could not be refreshed.');
      } else {
        setStatus('error');
        setError(
          err instanceof Error ? err.message : "Couldn't load GitHub data right now. Please try again shortly.",
        );
      }
    }
  }, []);

  useEffect(() => {
    let alive = true;
    // Kick off loading (uses the session cache when it is still fresh).
    void (async () => {
      if (alive) await load(false);
    })();
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, [load]);

  /* ---------------- derived, real metrics ---------------- */
  const metrics = useMemo(() => {
    const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
    const totalForks = repos.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);
    const counts = new Map<string, number>();
    repos.forEach((repo) => {
      if (repo.fork || !repo.language) return;
      counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    });
    const languages = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const maxLang = languages.reduce((max, [, count]) => Math.max(max, count), 1);
    return { totalStars, totalForks, languages, maxLang, recent: repos.slice(0, 4) };
  }, [repos]);

  const contribTotal = useMemo(() => {
    if (!contributions) return 0;
    if (contributions.total && typeof contributions.total.lastYear === 'number') return contributions.total.lastYear;
    return (contributions.contributions ?? []).reduce((sum, day) => sum + (day.count || 0), 0);
  }, [contributions]);

  return (
    <section id="github" className="section github tone-graphite">
      <div className="github__glow" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />
      <div className="container-x">
        <SectionHeading
          index="09"
          eyebrow="GitHub &amp; Contributions"
          title={
            <>
              Built in public, <em>commit by commit.</em>
            </>
          }
          lead="A live window into my GitHub — profile, repositories and contribution activity fetched straight from public APIs. Stats are derived from the real response and cached briefly to respect rate limits."
        />

        {status === 'loading' ? <GitHubSkeleton /> : null}

        {status === 'error' ? (
          <Reveal className="gh-error glass-card" variant="up">
            <span className="gh-error__icon" aria-hidden="true">
              <FiAlertTriangle />
            </span>
            <div>
              <h3 className="gh-error__title">GitHub data couldn&apos;t be loaded right now</h3>
              <p className="gh-error__text">{error}</p>
            </div>
            <div className="gh-error__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => void load(true)}>
                <FiRefreshCw aria-hidden="true" /> Try again
              </button>
              <a className="btn btn--primary btn--sm" href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
                <FiGithub aria-hidden="true" /> Open GitHub profile
              </a>
            </div>
          </Reveal>
        ) : null}

        {status === 'success' && user ? (
          <>
            {stale ? (
              <Reveal className="gh-stale mono" variant="fade">
                <FiActivity aria-hidden="true" />
                <span>
                  Showing the last cached snapshot{cachedAt ? ` from ${new Date(cachedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}
                  {error ? ` — ${error}` : ' — refresh for the latest data.'}
                </span>
                <button type="button" onClick={() => void load(true)}>
                  <FiRefreshCw aria-hidden="true" /> Refresh
                </button>
              </Reveal>
            ) : null}

            <div className="gh-grid">
              {/* ---------------- Profile card ---------------- */}
              <Reveal className="gh-profile glass-card" variant="left">
                <div className="gh-profile__head">
                  <img
                    className="gh-profile__avatar"
                    src={user.avatar_url}
                    alt={`${user.name ?? user.login} — GitHub avatar`}
                    width={88}
                    height={88}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  <div className="gh-profile__id">
                    <span className="gh-profile__login mono">@{user.login}</span>
                    <h3 className="gh-profile__name">{user.name ?? user.login}</h3>
                    {user.bio ? <p className="gh-profile__bio">{user.bio}</p> : null}
                  </div>
                </div>

                <ul className="gh-profile__meta mono">
                  {user.location ? (
                    <li>
                      <FiMapPin aria-hidden="true" /> {user.location}
                    </li>
                  ) : null}
                  <li>
                    <FiCalendar aria-hidden="true" /> Joined {formatJoined(user.created_at)}
                  </li>
                  {user.blog ? (
                    <li>
                      <FiExternalLink aria-hidden="true" />
                      <a
                        href={/^https?:\/\//i.test(user.blog) ? user.blog : `https://${user.blog}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {user.blog.replace(/^https?:\/\//i, '')}
                      </a>
                    </li>
                  ) : null}
                </ul>

                <div className="gh-stats">
                  <div className="gh-stat">
                    <FiBook aria-hidden="true" />
                    <strong>{formatCount(user.public_repos)}</strong>
                    <span className="mono">Public repos</span>
                  </div>
                  <div className="gh-stat">
                    <FiUsers aria-hidden="true" />
                    <strong>{formatCount(user.followers)}</strong>
                    <span className="mono">Followers</span>
                  </div>
                  <div className="gh-stat">
                    <FiUsers aria-hidden="true" />
                    <strong>{formatCount(user.following)}</strong>
                    <span className="mono">Following</span>
                  </div>
                  <div className="gh-stat">
                    <FiStar aria-hidden="true" />
                    <strong>{formatCount(metrics.totalStars)}</strong>
                    <span className="mono">Stars earned</span>
                  </div>
                </div>

                <div className="gh-profile__foot">
                  <span className="mono gh-profile__foot-note">
                    Live from the public GitHub API · stars &amp; activity derived from returned data
                  </span>
                  <a className="btn btn--primary btn--sm" href={user.html_url || PROFILE_URL} target="_blank" rel="noopener noreferrer">
                    <FiGithub aria-hidden="true" /> View GitHub profile
                  </a>
                </div>
              </Reveal>

              {/* ---------------- Languages + contributions ---------------- */}
              <div className="gh-side">
                <Reveal className="glass-card gh-card" variant="right" delay={80}>
                  <div className="gh-card__head">
                    <h3 className="gh-card__title">Languages across public repos</h3>
                    <span className="pill">
                      {repos.length} {repos.length === 1 ? 'repo' : 'repos'}
                    </span>
                  </div>
                  {metrics.languages.length > 0 ? (
                    <ul className="gh-langs">
                      {metrics.languages.map(([language, count]) => (
                        <li key={language} className="gh-lang">
                          <div className="gh-lang__row mono">
                            <span className="gh-lang__name">
                              <i style={{ background: langColor(language) }} aria-hidden="true" />
                              {language}
                            </span>
                            <span className="gh-lang__count">
                              {count} {count === 1 ? 'repo' : 'repos'}
                            </span>
                          </div>
                          <div className="gh-lang__bar" aria-hidden="true">
                            <span style={{ width: `${Math.max(8, (count / metrics.maxLang) * 100)}%`, background: langColor(language) }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="gh-card__empty">
                      {repos.length === 0
                        ? 'No public repositories yet — language stats will appear as soon as one is pushed.'
                        : 'None of the public repositories currently report a primary language.'}
                    </p>
                  )}
                </Reveal>

                <Reveal className="glass-card gh-card gh-card--contrib" variant="right" delay={140}>
                  <div className="gh-card__head">
                    <h3 className="gh-card__title">Contribution activity</h3>
                    <span className="pill pill--placeholder">Last 12 months</span>
                  </div>
                  {contributions && contribState === 'ok' ? (
                    <Heatmap data={contributions} />
                  ) : contribState === 'loading' ? (
                    <div className="gh-contrib-loading" aria-hidden="true">
                      {Array.from({ length: 42 }, (_, i) => (
                        <span key={i} className="gh-skel gh-skel--cell" />
                      ))}
                    </div>
                  ) : (
                    <p className="gh-card__empty">
                      Contribution activity is unavailable right now (the open-source calendar API
                      didn&apos;t respond).{' '}
                      <a href={`${PROFILE_URL}?tab=overview&from=${new Date().getFullYear()}-01-01`} target="_blank" rel="noopener noreferrer">
                        See it on GitHub <FiExternalLink aria-hidden="true" />
                      </a>
                      {contribTotal === 0 && contributions ? ` · ${formatCount(contribTotal)} contributions reported.` : ''}
                    </p>
                  )}
                  <p className="gh-card__source mono">
                    Calendar via the open-source github-contributions-api · cached per session
                  </p>
                </Reveal>
              </div>
            </div>

            {/* ---------------- Repositories ---------------- */}
            <div className="gh-repos">
              <Reveal className="gh-repos__head" variant="fade">
                <h3 className="gh-repos__title">
                  <FiGitBranch aria-hidden="true" /> Recently updated repositories
                </h3>
                <span className="mono gh-repos__count">
                  {repos.length} public · {formatCount(metrics.totalForks)} forks
                </span>
              </Reveal>

              {metrics.recent.length > 0 ? (
                <div className="gh-repos__grid">
                  {metrics.recent.map((repo, i) => (
                    <Reveal key={repo.id} delay={i * 70}>
                      <a className="glass-card gh-repo" href={repo.html_url} target="_blank" rel="noopener noreferrer">
                        <div className="gh-repo__top">
                          <span className="gh-repo__name">
                            <FiBook aria-hidden="true" /> {repo.name}
                          </span>
                          <FiExternalLink aria-hidden="true" className="gh-repo__ext" />
                        </div>
                        <p className="gh-repo__desc">{repo.description || 'No description provided.'}</p>
                        <div className="gh-repo__foot mono">
                          {repo.language ? (
                            <span className="gh-repo__lang">
                              <i style={{ background: langColor(repo.language) }} aria-hidden="true" />
                              {repo.language}
                            </span>
                          ) : (
                            <span className="gh-repo__lang gh-repo__lang--none">No language detected</span>
                          )}
                          <span className="gh-repo__stat">
                            <FiStar aria-hidden="true" /> {repo.stargazers_count}
                          </span>
                          <span className="gh-repo__stat">
                            <FiGitBranch aria-hidden="true" /> {repo.forks_count}
                          </span>
                          <span className="gh-repo__updated">Updated {formatUpdated(repo.pushed_at || repo.updated_at)}</span>
                        </div>
                      </a>
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="glass-card gh-empty">
                  <span className="gh-empty__icon" aria-hidden="true">
                    <FiGithub />
                  </span>
                  <div>
                    <h4 className="gh-empty__title">No public repositories yet</h4>
                    <p className="gh-empty__text">
                      The GitHub API currently reports {user.public_repos} public{' '}
                      {user.public_repos === 1 ? 'repository' : 'repositories'} for @{user.login}. As soon
                      as something is pushed and made public, it will show up here automatically —
                      nothing is filled in manually.
                    </p>
                    <a className="btn btn--ghost btn--sm" href={user.html_url || PROFILE_URL} target="_blank" rel="noopener noreferrer">
                      <FiGithub aria-hidden="true" /> Visit the profile
                    </a>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
