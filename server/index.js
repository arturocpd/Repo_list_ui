const express = require('express');
const session = require('express-session');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const SERVER_URL = process.env.SERVER_URL || `http://localhost:${PORT}`;
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_SCOPES = process.env.GITHUB_SCOPES || 'repo';
const REDIRECT_URI = `${SERVER_URL}/auth/github/callback`;
const MAX_GITHUB_PAGES = Number(process.env.MAX_GITHUB_PAGES || 10);

if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
  console.warn(
    '⚠️  Missing GitHub OAuth credentials. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in server/.env.'
  );
}

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change_me_in_production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
  })
);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/auth/github/login', (req, res) => {
  const state = crypto.randomBytes(8).toString('hex');
  req.session.oauthState = state;

  const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', GITHUB_CLIENT_ID);
  authorizeUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authorizeUrl.searchParams.set('scope', GITHUB_SCOPES);
  authorizeUrl.searchParams.set('state', state);

  res.redirect(authorizeUrl.toString());
});

app.get('/auth/github/callback', async (req, res) => {
  const { code, state } = req.query;

  if (!code || !state || state !== req.session.oauthState) {
    return res.status(400).send('Invalid OAuth state or missing code.');
  }

  delete req.session.oauthState;

  try {
    const tokenResponse = await axios.post(
      'https://github.com/login/oauth/access_token',
      new URLSearchParams({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT_URI,
      }),
      {
        headers: { Accept: 'application/json' },
      }
    );

    if (!tokenResponse.data.access_token) {
      return res.status(500).json({ error: 'Failed to retrieve access token.' });
    }

    req.session.accessToken = tokenResponse.data.access_token;
    res.redirect(CLIENT_URL);
  } catch (error) {
    console.error('OAuth callback error:', error.message);
    res.status(500).json({ error: 'OAuth callback failed.' });
  }
});

app.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.status(204).send();
  });
});

const fetchAllRepositories = async (accessToken) => {
  const perPage = 100;
  let page = 1;
  const results = [];

  while (page <= MAX_GITHUB_PAGES) {
    const response = await axios.get('https://api.github.com/user/repos', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
      },
      params: {
        per_page: perPage,
        page,
        sort: 'updated',
      },
    });

    const repos = response.data || [];
    results.push(...repos);

    if (repos.length < perPage) {
      break;
    }

    page += 1;
  }

  if (page > MAX_GITHUB_PAGES) {
    console.warn(
      `Reached MAX_GITHUB_PAGES (${MAX_GITHUB_PAGES}). Some repositories may not be included.`
    );
  }

  return results;
};

app.get('/api/repos', async (req, res) => {
  const accessToken = req.session.accessToken;

  if (!accessToken) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }

  try {
    const repositories = await fetchAllRepositories(accessToken);
    res.json(repositories);
  } catch (error) {
    console.error('GitHub API error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch repositories.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on ${SERVER_URL}`);
});

