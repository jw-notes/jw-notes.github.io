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

const repoDate = repo => new Date(repo.pushed).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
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
  document.querySelectorAll('[data-release]').forEach(link => {
    const repo = repos.find(item => item.name === link.dataset.release);
    if (repo?.release) link.textContent = `Latest release ${repo.release}`;
  });
  if (repos.length) document.getElementById('note-live').textContent = `Last push / ${repos[0].name} / ${repoDate(repos[0])}`;
  repoStatus.textContent = `${repos.length} public repositor${repos.length === 1 ? 'y' : 'ies'}`;
};

const loadRelease = async repo => {
  try {
    const response = await fetch(`https://api.github.com/repos/jw-notes/${repo.name}/releases/latest`);
    if (response.ok) repo.release = (await response.json()).tag_name;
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

const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  const link = document.querySelector(`.header nav a[href="#${entry.target.id}"]`);
  if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
  else link.removeAttribute('aria-current');
}), { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('.header nav a').forEach(link => sectionObserver.observe(document.querySelector(link.getAttribute('href'))));
