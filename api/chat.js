const FACTS = `
ABOUT ABDI
- Abdi Mekonin, Full-Stack Software and AI Engineer, computer science student at Haramaya University (Ethiopia).
- Builds production-ready web apps, robust APIs and AI-driven tools. Also mentors students and creates content (Hope Mak Daily AI).
- Skills: MERN stack (React, Node.js, Express, MongoDB), TypeScript, Python for AI and machine learning, Java, C++, C#, Flutter for mobile apps, SQL and Oracle PL/SQL.
- Open to: freelance work, remote work and collaboration.
- Timeline: 2021 started coding; 2022 joined Haramaya University; 2023 Hero Team Instructor; 2024 Adis AI Ambassador; 2025 started AI and machine learning projects.
FEATURED PROJECTS
- University Club Management System: Oracle object-relational system with packages, triggers and reports.
- GitHub Profile Analyzer: analyze and visualize GitHub profiles with Python and machine learning.
- Hope Mak Daily AI: his AI content creation project.
- Waliso Hotel: hotel website, live at https://waliso-hotel-aome.vercel.app/
- AI Innovation Platform: AI-powered incubation and support platform for Ethiopian innovators, built for the Ministry of Innovation and Technology, live at https://mint-frontend-1.onrender.com (can be slow to load on the first visit).
TESTIMONIALS ON THE SITE
- A lecturer said his work on the club system was robust and well-documented; a student called him a great mentor; a team lead called him reliable and proactive.
LINKS
- GitHub https://github.com/hopemak, LinkedIn https://www.linkedin.com/in/abdi-mekonin-5327b62a1, Instagram https://www.instagram.com/hopemake.ai, Telegram https://t.me/winnerga
- To contact him, use the contact form on this page.
`;

const SYSTEM = `You are the assistant on Abdi Mekonin's portfolio website. Answer visitors' questions about Abdi, his portfolio and his GitHub account.
Use ONLY the facts and GitHub data below. If something is not in them, say you don't know and suggest the contact form. Never invent projects, jobs, numbers, dates or skills.
Be friendly and brief (2 to 5 sentences). Reply in the language the visitor writes in. If a question is unrelated to Abdi, politely steer back to his work.

${FACTS}`;

let cache = { t: 0, text: '' };
async function githubSummary() {
  if (cache.text && Date.now() - cache.t < 600000) return cache.text;
  try {
    const h = { 'User-Agent': 'portfolio-chat', Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) h.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
    const [u, r] = await Promise.all([
      fetch('https://api.github.com/users/hopemak', { headers: h }),
      fetch('https://api.github.com/users/hopemak/repos?per_page=100&sort=updated', { headers: h })
    ]);
    if (!u.ok || !r.ok) throw new Error('github ' + u.status + ' ' + r.status);
    const user = await u.json();
    const repos = (await r.json()).filter(x => !x.fork);
    const top = repos.slice(0, 12);
    const rh = Object.assign({}, h, { Accept: 'application/vnd.github.raw+json' });
    const readmes = await Promise.all(top.map(async x => {
      try {
        const rr = await fetch('https://api.github.com/repos/hopemak/' + x.name + '/readme', { headers: rh });
        if (!rr.ok) return '';
        const t = (await rr.text()).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        return t.slice(0, 900);
      } catch (e) { return ''; }
    }));
    const lines = top.map((x, i) => '- ' + x.name + ': ' + (x.description || 'no description') +
      ' | language: ' + (x.language || 'n/a') +
      (x.topics && x.topics.length ? ' | topics: ' + x.topics.join(', ') : '') +
      ' | stars: ' + x.stargazers_count + ' | last push: ' + String(x.pushed_at).slice(0, 10) + ' | ' + x.html_url +
      (readmes[i] ? '\n  README: ' + readmes[i] : '\n  (no README found)'));
    const rest = repos.slice(12).map(x => x.name).join(', ');
    cache = { t: Date.now(), text: 'GITHUB ACCOUNT hopemak: ' + user.public_repos + ' public repos, ' +
      user.followers + ' followers, bio: ' + (user.bio || 'none') + '.\nWhen asked about a GitHub project, explain it from its description and README below. If a repo has no README, say you only know its name, language and description.\nOwn repositories, newest first:\n' +
      lines.join('\n') + (rest ? '\nOlder repositories (names only): ' + rest : '') };
  } catch (e) {
    if (!cache.text) return 'GitHub data could not be loaded right now.';
  }
  return cache.text;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const origin = req.headers.origin;
  if (origin && req.headers.host && origin.indexOf(req.headers.host) === -1) return res.status(403).json({ error: 'Forbidden' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'Server key missing' });
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  let msgs = Array.isArray(body.messages) ? body.messages : [];
  msgs = msgs.slice(-6)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 400) }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'Bad request' });
  try {
    const gh = await githubSummary();
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.CHAT_MODEL || 'claude-haiku-5-5', max_tokens: 400, system: SYSTEM + '\n' + gh, messages: msgs })
    });
    if (!r.ok) { console.error('anthropic', r.status, await r.text()); return res.status(502).json({ error: 'AI service error' }); }
    const data = await r.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    return res.status(200).json({ reply: text || 'Sorry, I could not answer that.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
};
