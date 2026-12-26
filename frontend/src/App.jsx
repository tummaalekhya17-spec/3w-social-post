import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight, Check, ChevronDown, CircleAlert, Clock3, Heart, Home, ImagePlus,
  LoaderCircle, LogIn, LogOut, MessageCircle, Moon, Plus, RefreshCw, Search, Send, Sun, UsersRound, X
} from 'lucide-react';
import { api } from './api.js';
import { prepareImage } from './image.js';

const TOKEN_KEY = 'commonplace-session';
const THEME_KEY = 'commonplace-theme';
const readTheme = () => {
  try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; }
  catch { return 'dark'; }
};
const feedOrders = [
  { id: 'latest', label: 'Latest', icon: Clock3 },
  { id: 'liked', label: 'Top liked', icon: Heart },
  { id: 'discussed', label: 'Most discussed', icon: MessageCircle }
];
const storedToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
const saveToken = token => { try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY); } catch { /* session remains usable in memory */ } };
const avatarColors = ['mint', 'violet', 'peach', 'sky', 'rose'];
function Avatar({ name = '?', size = '' }) {
  const color = avatarColors[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % avatarColors.length];
  return <span aria-hidden="true" className={'avatar ' + color + ' ' + size}>{name.slice(0, 2).toUpperCase()}</span>;
}
function Brand() {
  return <div className="brand"><span className="brand-mark"><MessageCircle size={23} strokeWidth={2.5}/><span/></span><span>commonplace<span className="brand-dot">.</span></span></div>;
}
function relativeTime(value) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  if (minutes < 10080) return Math.floor(minutes / 1440) + 'd ago';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function ErrorNotice({ children }) {
  return children ? <div className="error-notice" role="alert"><CircleAlert size={17}/><span>{children}</span></div> : null;
}

function AuthDialog({ mode, setMode, close, onLogin, notify }) {
  const dialog = useRef(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  useEffect(() => {
    const elem = dialog.current;
    if (elem && !elem.open) elem.showModal();
    return () => { if (elem?.open) elem.close(); };
  }, []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      if (signup) {
        await api('/auth/signup', { method: 'POST', body: { username, email, password } });
        setPassword('');
        setMode('login');
        notify('Account created! Log in to join the conversation.');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: { email, password } });
        onLogin(data);
      }
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <dialog className="auth-dialog" ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <button className="icon-btn dialog-close" onClick={close} disabled={busy} aria-label="Close dialog"><X size={22}/></button>
    <Brand/>
    <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
    <p>{signup ? 'Join the conversation and share your moments.' : 'Log in to pick up where you left off.'}</p>
    <form onSubmit={submit} className="auth-form">
      {signup && <label>Username<input autoComplete="username" required pattern="[a-zA-Z0-9_]{3,24}" placeholder="e.g. alex_20" value={username} onChange={e => setUsername(e.target.value)}/><span className="field-hint">3–24 letters, numbers or underscores.</span></label>}
      <label>Email address<input autoComplete="email" type="email" maxLength={254} required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}/></label>
      <label>Password<input autoComplete={signup ? 'new-password' : 'current-password'} type="password" minLength={signup ? 8 : undefined} maxLength={72} required placeholder={signup ? 'At least 8 characters' : 'Enter your password'} value={password} onChange={e => setPassword(e.target.value)}/></label>
      <ErrorNotice>{error}</ErrorNotice>
      <button className="primary-btn auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18}/> : <ArrowRight size={18}/>} {signup ? 'Create account' : 'Log in'}</button>
    </form>
    <div className="auth-switch">{signup ? 'Already have an account?' : 'New to Commonplace?'} <button disabled={busy} className="text-btn" onClick={() => { setError(''); setPassword(''); setMode(signup ? 'login' : 'signup'); }}>{signup ? 'Log in' : 'Sign up'}</button></div>
  </dialog>;
}

function Composer({ user, onPublish, openAuth, expire }) {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [loadingImage, setLoadingImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  async function selectImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLoadingImage(true); setError('');
    try { setImage(await prepareImage(file)); }
    catch (err) { setError(err.message); }
    finally { setLoadingImage(false); }
  }
  async function submit(event) {
    event.preventDefault();
    if (!user) return openAuth('login');
    setBusy(true); setError('');
    try {
      await onPublish({ text: text.trim(), image });
      setText(''); setImage('');
    } catch (err) { if (err.status === 401) expire(); setError(err.message); }
    finally { setBusy(false); }
  }

  return <form className="card composer" id="create-post" onSubmit={submit}>
    <h2 className="composer-title">Create a post</h2>
    <div className="composer-entry"><Avatar name={user?.username || 'Guest'}/>
      {user ? <textarea aria-label="Post text" rows={3} maxLength={2000} value={text} placeholder="What's on your mind?" onChange={e => setText(e.target.value)}/> :
        <button type="button" className="composer-placeholder" onClick={() => openAuth('login')}>What's on your mind?</button>}
    </div>
    {image && <div className="image-preview"><img src={image} alt="Preview of your upload"/><button type="button" className="remove-image" onClick={() => setImage('')} aria-label="Remove image" disabled={busy}><X size={18}/></button></div>}
    <ErrorNotice>{error}</ErrorNotice>
    <div className="composer-footer">
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} hidden/>
      <button type="button" className="photo-btn" disabled={busy || loadingImage} onClick={() => user ? fileInput.current.click() : openAuth('login')}>{loadingImage ? <LoaderCircle size={19} className="spin"/> : <ImagePlus size={20}/>} <span>{loadingImage ? 'Preparing…' : 'Add photo'}</span></button>
      {text.length > 0 && <span className="character-count">{text.length}/2000</span>}
      <button className="primary-btn" disabled={!!user && (busy || loadingImage || (!text.trim() && !image))}>{busy ? <LoaderCircle className="spin" size={18}/> : <Send size={17}/>} Publish</button>
    </div>
  </form>;
}

function PostCard({ post, user, token, update, openAuth, expire }) {
  const [showComments, setShowComments] = useState(false);
  const [showLikes, setShowLikes] = useState(false);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const likes = post.likes || [];
  const comments = post.comments || [];
  const liked = !!user && likes.some(person => person.userId === user.id);
  async function handleLike() {
    if (!user) return openAuth('login');
    if (busy) return;
    const original = post;
    const optimistic = liked ? likes.filter(person => person.userId !== user.id) : [...likes, { userId: user.id, username: user.username }];
    setBusy('like'); setError('');
    update({ ...post, likes: optimistic, likeCount: optimistic.length });
    try {
      const data = await api('/posts/' + post._id + '/like', { method: 'PUT', token, body: { liked: !liked } });
      update(data.post);
    } catch (err) {
      update(original);
      if (err.status === 401) expire();
      setError(err.message);
    } finally { setBusy(''); }
  }
  async function sendComment(event) {
    event.preventDefault();
    if (!user) return openAuth('login');
    if (busy || !comment.trim()) return;
    setBusy('comment'); setError('');
    try {
      const data = await api('/posts/' + post._id + '/comments', { method: 'POST', token, body: { text: comment.trim() } });
      update(data.post);
      setComment('');
    } catch (err) {
      if (err.status === 401) expire();
      setError(err.message);
    } finally { setBusy(''); }
  }

  return <article className="card post-card">
    <header className="post-header"><Avatar name={post.author.username}/><div className="post-author-info"><div className="post-author">{post.author.username}{user?.id === post.author.userId && <span className="self-tag">You</span>}</div><div className="post-byline"><span>@{post.author.username}</span><span aria-hidden="true">·</span><time dateTime={post.createdAt}>{relativeTime(post.createdAt)}</time></div></div></header>
    {post.text && <p className="post-text">{post.text}</p>}
    {post.image && <img className="post-image" src={post.image} alt={'Photo shared by ' + post.author.username} loading="lazy"/>}
    <div className="post-stats">
      <button className="count-btn" onClick={() => setShowLikes(v => !v)} aria-expanded={showLikes}><span className="mini-heart"><Heart size={12} fill="currentColor"/></span>{likes.length} {likes.length === 1 ? 'like' : 'likes'}</button>
      <button className="count-btn" onClick={() => setShowComments(v => !v)} aria-expanded={showComments}>{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</button>
    </div>
    {showLikes && <div className="likers"><strong>Liked by</strong>{likes.length ? <div className="liker-list">{likes.map(person => <span key={person.userId}>@{person.username}</span>)}</div> : <span>No likes yet.</span>}</div>}
    <div className="post-actions">
      <button className={'action-btn' + (liked ? ' is-liked' : '')} disabled={!!busy} onClick={handleLike} aria-pressed={liked}><Heart size={21} fill={liked ? 'currentColor' : 'none'}/>{liked ? 'Liked' : 'Like'}</button>
      <button className={'action-btn' + (showComments ? ' active-action' : '')} onClick={() => setShowComments(v => !v)} aria-expanded={showComments}><MessageCircle size={21}/> Comment</button>
    </div>
    <ErrorNotice>{error}</ErrorNotice>
    {showComments && <section className="discussion" aria-label="Comments">
      {comments.length === 0 ? <p className="muted no-comments">No comments yet. Start the conversation.</p> : <div className="comments-list">{comments.map(item => <div className="comment" key={item._id}><Avatar name={item.username} size="small"/><div className="comment-body"><div className="comment-meta"><strong>{item.username}</strong><time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time></div><p>{item.text}</p></div></div>)}</div>}
      {user ? <form className="comment-form" onSubmit={sendComment}><Avatar name={user.username} size="small"/><input aria-label="Write a comment" maxLength={500} placeholder="Write a comment…" value={comment} onChange={e => setComment(e.target.value)}/><button className="send-btn" disabled={!!busy || !comment.trim()} aria-label="Send comment">{busy === 'comment' ? <LoaderCircle className="spin" size={18}/> : <Send size={18}/>}</button></form> : <button className="text-btn join-comment" onClick={() => openAuth('login')}>Log in to comment <ArrowRight size={16}/></button>}
    </section>}
  </article>;
}

export default function App() {
  const [token, setToken] = useState(storedToken);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('');
  const [tab, setTab] = useState('feed');
  const [theme, setTheme] = useState(readTheme);
  const [sort, setSort] = useState('latest');
  const [queryText, setQueryText] = useState('');
  const [searchText, setSearchText] = useState('');
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [toast, setToast] = useState('');
  const [reload, setReload] = useState(0);
  const generation = useRef(0);
  const paginating = useRef(false);
  const userId = user?.id;
  const notify = useCallback(message => setToast(message), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#111827' : '#f3f6fb');
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* no persistence */ }
  }, [theme]);

  const logout = useCallback(() => { saveToken(''); setToken(''); setUser(null); setTab('feed'); }, []);
  const expire = useCallback(() => { logout(); setAuthMode('login'); notify('Please log in again to continue.'); }, [logout, notify]);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    api('/auth/me', { token, signal: controller.signal }).then(data => setUser(data.user)).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) logout();
      else notify(error.message);
    });
    return () => controller.abort();
  }, [token, logout, notify]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  const author = tab === 'mine' ? userId : undefined;
  const feedQuery = useCallback(cursor => {
    const query = new URLSearchParams({ limit: '5', sort });
    if (author) query.set('author', author);
    if (searchText) query.set('q', searchText);
    if (cursor) query.set('cursor', cursor);
    return query;
  }, [author, sort, searchText]);
  useEffect(() => {
    const controller = new AbortController();
    const request = ++generation.current;
    paginating.current = false;
    setLoading(true); setLoadingMore(false); setFeedError(''); setPosts([]); setNextCursor(null);
    api('/posts?' + feedQuery(), { signal: controller.signal }).then(data => {
      if (request !== generation.current) return;
      setPosts(data.posts); setNextCursor(data.nextCursor);
    }).catch(error => {
      if (!controller.signal.aborted && request === generation.current) setFeedError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted && request === generation.current) setLoading(false);
    });
    return () => controller.abort();
  }, [feedQuery, reload]);

  async function loadMore() {
    if (!nextCursor || paginating.current) return;
    const request = generation.current;
    paginating.current = true; setLoadingMore(true);
    try {
      const data = await api('/posts?' + feedQuery(nextCursor));
      if (request !== generation.current) return;
      setPosts(previous => [...previous, ...data.posts.filter(post => !previous.some(existing => existing._id === post._id))]);
      setNextCursor(data.nextCursor);
    } catch (error) { if (request === generation.current) notify(error.message); }
    finally { if (request === generation.current) { paginating.current = false; setLoadingMore(false); } }
  }

  function chooseTab(next) {
    if (next === 'mine' && !user) return setAuthMode('login');
    setTab(next); setQueryText(''); setSearchText('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goToComposer() {
    if (!user) return setAuthMode('login');
    const composer = document.getElementById('create-post');
    composer?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    composer?.querySelector('textarea')?.focus({ preventScroll: true });
  }
  function onLogin(data) {
    saveToken(data.token); setToken(data.token); setUser(data.user); setAuthMode('');
    notify('Welcome, ' + data.user.username + '!');
  }
  async function onPublish(body) {
    const data = await api('/posts', { method: 'POST', token, body });
    // Refresh first page so concurrent posts never get skipped in pagination.
    setSort('latest'); setQueryText(''); setSearchText('');
    setReload(n => n + 1);
    notify('Your post has been published.');
    return data;
  }
  const update = post => setPosts(previous => previous.map(existing => existing._id === post._id ? post : existing));

  return <>
    <header className="topbar">
      <div className="topbar-inner"><button className="brand-button" onClick={() => chooseTab('feed')} aria-label="Commonplace home"><Brand/></button>
        <div className="top-actions"><button className="icon-btn theme-toggle" onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>{theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}</button>{user ? <><span className="header-user"><Avatar name={user.username} size="small"/> <strong>{user.username}</strong></span><button className="quiet-btn logout-btn" onClick={() => { logout(); notify('Logged out.'); }}><LogOut size={18}/><span>Log out</span></button></> : <><button className="quiet-btn" onClick={() => setAuthMode('login')}>Log in</button><button className="primary-btn" onClick={() => setAuthMode('signup')}>Sign up <ArrowRight size={17}/></button></>}</div>
      </div>
    </header>
    <div className="shell">
      <aside className="sidebar">
        
        <nav aria-label="Main navigation">
          <button className={'nav-item ' + (tab === 'feed' ? 'selected' : '')} onClick={() => chooseTab('feed')} aria-current={tab === 'feed' ? 'page' : undefined}><Home size={21}/> Feed</button>
          <button className={'nav-item ' + (tab === 'mine' ? 'selected' : '')} onClick={() => chooseTab('mine')} aria-current={tab === 'mine' ? 'page' : undefined}><MessageCircle size={21}/> My posts</button>
        </nav>
        <button className="primary-btn sidebar-create" onClick={goToComposer}><Plus size={20}/> New post</button>
      </aside>
      <main className="main-feed">
        <div className="feed-heading"><div><h1>{tab === 'mine' ? 'My posts' : 'Social feed'}</h1></div><button className="icon-btn refresh" onClick={() => setReload(n => n + 1)} disabled={loading} aria-label="Refresh feed"><RefreshCw size={19} className={loading ? 'spin' : ''}/></button></div>
        <form className="search-form" onSubmit={event => { event.preventDefault(); setSearchText(queryText.trim()); }}>
          <Search size={20} aria-hidden="true"/>
          <input aria-label="Search posts and users" value={queryText} onChange={e => setQueryText(e.target.value)} placeholder="Search posts and users" maxLength={80}/>
          {(queryText || searchText) && <button type="button" className="icon-btn" onClick={() => { setQueryText(''); setSearchText(''); }} aria-label="Clear search"><X size={18}/></button>}
          <button className="search-submit" type="submit">Search</button>
        </form>
        <Composer key={userId || 'guest'} user={user} onPublish={onPublish} openAuth={setAuthMode} expire={expire}/>
        <div className="feed-label"><h2>{searchText ? 'Search results' : tab === 'mine' ? 'Your activity' : 'Explore posts'}</h2></div>
        <div className="feed-filters" role="group" aria-label="Sort feed">
          {feedOrders.map(({ id, label, icon: OrderIcon }) => <button key={id} className={'filter-btn' + (sort === id ? ' filter-active' : '')} onClick={() => setSort(id)} aria-pressed={sort === id}><OrderIcon size={16}/>{label}</button>)}
        </div>
        {loading ? <div className="card feed-state"><LoaderCircle size={28} className="spin"/><p>Loading posts…</p></div> : feedError ? <div className="card feed-state"><CircleAlert size={31}/><h3>Couldn't load the feed</h3><p>{feedError}</p><button className="primary-btn" onClick={() => setReload(n => n + 1)}>Try again</button></div> :
          posts.length === 0 ? <div className="card feed-state empty"><span className="empty-icon"><MessageCircle size={33}/></span><h3>{searchText ? 'No matching posts' : tab === 'mine' ? 'Nothing shared yet' : 'Be the first to share'}</h3><p>{searchText ? 'Try another username or keyword.' : tab === 'mine' ? 'Your posts will appear right here.' : 'Share a thought or a photo to get things started.'}</p>{!user && <button className="primary-btn" onClick={() => setAuthMode('signup')}>Join the community <ArrowRight size={17}/></button>}</div> :
          <div className="post-list">{posts.map(post => <PostCard key={post._id} post={post} user={user} token={token} update={update} openAuth={setAuthMode} expire={expire}/>)}{nextCursor ? <button className="load-more" disabled={loadingMore} onClick={loadMore}>{loadingMore ? <LoaderCircle size={17} className="spin"/> : <ChevronDown size={17}/>} {loadingMore ? 'Loading…' : 'Load more posts'}</button> : <p className="feed-end">You're all caught up.</p>}</div>}
      </main>
      <aside className="rightbar">
        <div className="card community-card"><div className="community-art" aria-hidden="true"><span className="art-circle one"/><span className="art-circle two"/><span className="art-circle three"/><span className="art-icon"><UsersRound size={37} strokeWidth={1.5}/></span></div>
          <div className="community-content"><h2>{user ? 'Good to see you!' : 'Find your people.'}</h2><p>{user ? 'Keep the conversation going with your next post.' : 'Small moments make great conversations. Join and share yours.'}</p>
          {user ? <div className="profile-summary"><Avatar name={user.username}/><div><strong>{user.username}</strong><span>Community member</span></div></div> : <button className="primary-btn full-btn" onClick={() => setAuthMode('signup')}>Create an account <ArrowRight size={17}/></button>}</div>
        </div>
        
      </aside>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation"><button className={tab === 'feed' ? 'active' : ''} onClick={() => chooseTab('feed')}><Home size={22}/> Feed</button><button className="mobile-create" onClick={goToComposer}><Plus size={23}/> New post</button><button className={tab === 'mine' ? 'active' : ''} onClick={() => chooseTab('mine')}><MessageCircle size={22}/> My posts</button><button onClick={() => user ? (logout(), notify('Logged out.')) : setAuthMode('login')}>{user ? <LogOut size={22}/> : <LogIn size={22}/>} {user ? 'Log out' : 'Log in'}</button></nav>
    {authMode && <AuthDialog mode={authMode} setMode={setAuthMode} close={() => setAuthMode('')} onLogin={onLogin} notify={notify}/>}
    {toast && <div role="status" className="toast"><span className="toast-mark"><Check size={16}/></span>{toast}<button className="icon-btn" onClick={() => setToast('')} aria-label="Dismiss message"><X size={16}/></button></div>}
  </>;
}
