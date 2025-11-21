import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000'

const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

function App() {
  const [repos, setRepos] = useState([])
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const fetchRepos = async () => {
    setErrorMessage('')
    setStatus('loading')
    try {
      const response = await fetch(`${API_BASE_URL}/api/repos`, {
        credentials: 'include',
      })

      if (response.status === 401) {
        setRepos([])
        setStatus('unauthenticated')
        return
      }

      if (!response.ok) {
        throw new Error('Unable to load repositories. Please try again.')
      }

      const data = await response.json()
      setRepos(data)
      setStatus('ready')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  useEffect(() => {
    fetchRepos()
  }, [])

  const visibleRepos = useMemo(() => {
    if (!searchTerm.trim()) {
      return repos
    }

    const term = searchTerm.toLowerCase()
    return repos.filter((repo) => {
      const name = repo.full_name?.toLowerCase() ?? ''
      const description = repo.description?.toLowerCase() ?? ''
      return name.includes(term) || description.includes(term)
    })
  }, [repos, searchTerm])

  const handleLogin = () => {
    window.location.href = `${API_BASE_URL}/auth/github/login`
  }

  const handleLogout = async () => {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })

    setRepos([])
    setSearchTerm('')
    setStatus('unauthenticated')
  }

  const renderStatusBlock = (content, variant = '') => (
    <div className={`status ${variant}`}>{content}</div>
  )

  const renderRepoList = () => {
    if (status === 'loading') {
      return renderStatusBlock(<p>Loading repositories…</p>)
    }

    if (status === 'error') {
      return renderStatusBlock(
        <>
          <p>{errorMessage || 'Unexpected error. Please try again.'}</p>
          <button onClick={fetchRepos}>Try again</button>
        </>,
        'error'
      )
    }

    if (status === 'unauthenticated') {
      return renderStatusBlock(
        <>
          <p>Log in with GitHub to see your repositories.</p>
          <button onClick={handleLogin}>Continue with GitHub</button>
        </>
      )
    }

    if (status === 'ready' && repos.length === 0) {
      return renderStatusBlock(
        <>
          <p>No repositories found for this user.</p>
          <button onClick={fetchRepos}>Refresh</button>
        </>
      )
    }

    if (status === 'ready' && visibleRepos.length === 0) {
      return renderStatusBlock(
        <>
          <p>No repositories match “{searchTerm}”.</p>
          <button onClick={() => setSearchTerm('')}>Clear search</button>
        </>
      )
    }

    return (
      <div className="repo-scroll">
        <ul className="repo-list">
          {visibleRepos.map((repo) => (
            <li key={repo.id} className="repo-card">
              <div className="repo-header">
                <div>
                  <a
                    href={repo.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="repo-name"
                  >
                    {repo.full_name}
                  </a>
                  <span className={`badge ${repo.private ? 'private' : 'public'}`}>
                    {repo.private ? 'Private' : 'Public'}
                  </span>
                </div>
                <span className="updated">
                  Updated {formatDate(repo.updated_at)}
                </span>
              </div>
              {repo.description && (
                <p className="repo-description">{repo.description}</p>
              )}
              <div className="repo-meta">
                {repo.language && <span>{repo.language}</span>}
                <span>⭐ {repo.stargazers_count}</span>
                <span>🍴 {repo.forks_count}</span>
                <span>Issues: {repo.open_issues_count}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="app-overlay">
      <div className="modal-shell">
        <header className="modal-header">
          <div>
            <h1>GitHub Repository Browser</h1>
            <p className="subtitle">
              Authenticate with GitHub to see every repository your account can view.
            </p>
          </div>
          <div className="actions">
            <button onClick={fetchRepos}>Refresh</button>
            <button className="ghost" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </header>

        {status === 'ready' && repos.length > 0 && (
          <div className="search-row">
            <input
              type="search"
              placeholder="Search repositories…"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search repositories"
            />
            <span className="search-count">
              {visibleRepos.length} of {repos.length}
            </span>
          </div>
        )}

        <section className="modal-content">{renderRepoList()}</section>
      </div>
    </div>
  )
}

export default App
