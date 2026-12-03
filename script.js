/* Made by jw-notes — https://github.com/jw-notes */
'use strict';
const filters = document.querySelectorAll('[data-filter]');
const projects = document.querySelectorAll('[data-category]');
filters.forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  filters.forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  let count = 0;
  projects.forEach(project => {
    const visible = filter === 'all' || project.dataset.category.split(' ').includes(filter);
    project.hidden = !visible;
    if (visible) count++;
  });
  document.getElementById('project-count').textContent = `${count} project${count === 1 ? '' : 's'}`;
}));
document.getElementById('year').textContent = String(new Date().getFullYear());

const repoList = document.getElementById('repo-list');
const repoStatus = document.getElementById('repo-status');
const repoApi = 'https://api.github.com/users/jw-notes/repos?per_page=100&sort=pushed';
const repoCacheKey = 'jw-repos';
const repoCacheAge = 10 * 60 * 1000;

const readRepoCache = () => {
  try {
    const cached = JSON.parse(localStorage.getItem(repoCacheKey));
    return Array.isArray(cached?.repos) ? cached : null;
  } catch {
    return null;
  }
};

const writeRepoCache = repos => {
  try {
    localStorage.setItem(repoCacheKey, JSON.stringify({ savedAt: Date.now(), repos }));
  } catch {}
};

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const shortDate = value => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const repoDate = repo => shortDate(repo.pushed);
const icon = path => `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const downloadIcon = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>';
const releaseIcon = icon('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>');
const pill = (svg, text, title) => {
  const node = element('span', 'pill');
  node.innerHTML = svg;
  node.append(text);
  node.title = title;
  return node;
};
const repoStars = repo => repo.stars > 0 && `★ ${repo.stars}`;

const renderRepos = repos => {
  repoList.replaceChildren(...repos.map((repo, index) => {
    const row = element('a');
    row.href = repo.url;
    const body = element('div');
    body.append(element('h3', '', repo.name));
    if (repo.description) body.append(element('p', '', repo.description));
    const meta = [repo.fork && 'FORK', repo.language, repoStars(repo), repoDate(repo)].filter(Boolean).join(' · ');
    row.append(element('span', 'note-index', String(index + 1).padStart(2, '0')), body, element('span', 'note-type', meta));
    return row;
  }));
  document.querySelectorAll('[data-repo]').forEach(card => {
    const repo = repos.find(item => item.name === card.dataset.repo);
    if (repo) card.querySelector('.project-live').textContent = [repoStars(repo), `Updated ${repoDate(repo)}`].filter(Boolean).join(' · ');
  });
  let totalDownloads = 0;
  document.querySelectorAll('[data-release]').forEach(link => {
    const repo = repos.find(item => item.name === link.dataset.release);
    if (repo?.release) link.textContent = `Latest release ${repo.release}`;
    if (!repo || !Number.isFinite(repo.downloads)) return;
    totalDownloads += repo.downloads;
    const card = link.closest('.project');
    let stats = card.querySelector('.project-stats');
    if (!stats) {
      stats = element('div', 'project-stats');
      card.querySelector('.tags').before(stats);
    }
    const badges = [pill(downloadIcon, `${repo.downloads.toLocaleString('en-GB')} download${repo.downloads === 1 ? '' : 's'}`, 'Total downloads from every GitHub release')];
    if (repo.release) badges.push(pill(releaseIcon, `${repo.release} · ${shortDate(repo.releaseDate)}`, 'Latest release and when it was published'));
    stats.replaceChildren(...badges);
  });
  if (totalDownloads) document.getElementById('download-total').textContent = `${totalDownloads.toLocaleString('en-GB')} downloads`;
  if (repos.length) document.getElementById('note-live').textContent = `Last push / ${repos[0].name} / ${repoDate(repos[0])}`;
  repoStatus.textContent = `${repos.length} public repositor${repos.length === 1 ? 'y' : 'ies'}`;
};

const loadRelease = async repo => {
  try {
    const response = await fetch(`https://api.github.com/repos/jw-notes/${repo.name}/releases?per_page=100`);
    if (!response.ok) return;
    const releases = (await response.json()).filter(release => !release.draft);
    const latest = releases.find(release => !release.prerelease);
    if (latest) {
      repo.release = latest.tag_name;
      repo.releaseDate = latest.published_at;
    }
    repo.downloads = releases.reduce((sum, release) => sum + release.assets.reduce((total, asset) => total + asset.download_count, 0), 0);
  } catch {}
};

const loadRepos = async () => {
  const cached = readRepoCache();
  if (cached) {
    renderRepos(cached.repos);
    if (Date.now() - cached.savedAt < repoCacheAge) return;
  } else {
    repoStatus.textContent = 'Loading repositories…';
  }
  try {
    const response = await fetch(repoApi, { headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new Error(`GitHub responded ${response.status}`);
    const repos = (await response.json()).map(repo => ({
      name: repo.name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      fork: repo.fork,
      pushed: repo.pushed_at
    }));
    renderRepos(repos);
    const releaseRepos = [...document.querySelectorAll('[data-release]')].map(link => link.dataset.release);
    await Promise.all(repos.filter(repo => releaseRepos.includes(repo.name)).map(loadRelease));
    writeRepoCache(repos);
    renderRepos(repos);
  } catch {
    if (!cached) repoStatus.textContent = "GitHub couldn't be reached just now, so the live list isn't available.";
  }
};

loadRepos();
setInterval(() => { if (!document.hidden) loadRepos(); }, repoCacheAge);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadRepos(); });

const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  const link = document.querySelector(`.header nav a[href="#${entry.target.id}"]`);
  if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
  else link.removeAttribute('aria-current');
}), { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('.header nav a').forEach(link => sectionObserver.observe(document.querySelector(link.getAttribute('href'))));
