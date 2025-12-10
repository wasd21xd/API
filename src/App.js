import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import './App.css';

const useStore = create((set, get) => ({
    users: [],
    posts: {},

    isUsersLoading: false,
    isPostsLoading: false,

    viewMode: 'list',
    lastFetched: null,
    error: null,

    setViewMode: (mode) => set({ viewMode: mode }),

    fetchUsers: async (force = false) => {
        const { users } = get();
        if (!force && users.length > 0) return;

        set({ isUsersLoading: true, error: null });

        try {
            const res = await fetch('https://jsonplaceholder.typicode.com/users');
            if (!res.ok) throw new Error('Failed to fetch users');
            const data = await res.json();

            set({
                users: data,
                lastFetched: new Date().toISOString()
            });
        } catch (err) {
            set({ error: err.message || 'Unknown error' });
        } finally {
            set({ isUsersLoading: false });
        }
    },

    fetchPostsByUser: async (userId) => {
        const key = String(userId);
        const posts = get().posts;

        if (posts[key]) return;

        set({ isPostsLoading: true, error: null });

        try {
            const res = await fetch(`https://jsonplaceholder.typicode.com/users/${userId}/posts`);
            if (!res.ok) throw new Error('Failed to fetch posts');
            const data = await res.json();

            set((state) => ({
                posts: { ...state.posts, [key]: data },
                lastFetched: new Date().toISOString(),
            }));
        } catch (err) {
            set({ error: err.message || 'Unknown error' });
        } finally {
            set({ isPostsLoading: false });
        }
    },

    forceFetchUsers: async () => {
        await get().fetchUsers(true);
    },
}));

function Spinner() {
    return <div className="spinner" aria-label="loading"></div>;
}

function Home() {
    const users = useStore((s) => s.users);
    const isUsersLoading = useStore((s) => s.isUsersLoading);
    const viewMode = useStore((s) => s.viewMode);
    const setViewMode = useStore((s) => s.setViewMode);
    const fetchUsers = useStore((s) => s.fetchUsers);
    const forceFetchUsers = useStore((s) => s.forceFetchUsers);
    const lastFetched = useStore((s) => s.lastFetched);
    const error = useStore((s) => s.error);

    useEffect(() => {
        fetchUsers();
    }, []);

    return (
        <div className="container">
            <header className="header">
                <h1>Пользователи</h1>
                <div className="controls">
                    <div className="toggle">
                        <button className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>List</button>
                        <button className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')}>Grid</button>
                    </div>
                    <button className="btn" onClick={forceFetchUsers}>Обновить данные</button>
                </div>
            </header>

            <div className="meta">
                {lastFetched ? `Последнее обновление: ${new Date(lastFetched).toLocaleString()}` : 'Данных пока нет'}
            </div>

            {error && <div className="error">Ошибка: {error}</div>}

            {isUsersLoading && users.length === 0 ? (
                <div className="center"><Spinner /></div>
            ) : (
                <div className={viewMode === 'grid' ? 'grid' : 'list'}>
                    {users.map((u) => (
                        <div key={u.id} className="card">
                            <div className="card-body">
                                <h2 className="card-title">{u.name}</h2>
                                <div className="muted">{u.email}</div>
                                <div className="card-actions">
                                    <Link to={`/user/${u.id}`} className="link">Детали</Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function UserDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const users = useStore((s) => s.users);
    const posts = useStore((s) => s.posts);
    const fetchPostsByUser = useStore((s) => s.fetchPostsByUser);
    const isPostsLoading = useStore((s) => s.isPostsLoading);
    const error = useStore((s) => s.error);

    const user = users.find((u) => u.id === Number(id));

    useEffect(() => {
        if (user) fetchPostsByUser(id);
    }, [id, user]);

    return (
        <div className="container">
            <button className="btn-ghost" onClick={() => navigate(-1)}>← Назад</button>

            {!user ? (
                <div className="center">
                    <p>Пользователь не найден в кеше. Вернись на главную и обнови данные.</p>
                </div>
            ) : (
                <>
                    <div className="profile">
                        <h1>{user.name}</h1>
                        <div className="muted">{user.email} · {user.phone}</div>
                        <div className="address">
                            <strong>Адрес:</strong> {user.address.street}, {user.address.suite}, {user.address.city}
                        </div>
                    </div>

                    <section className="posts">
                        <h2>Посты</h2>

                        {isPostsLoading && (!posts[id]?.length) ? (
                            <div className="center"><Spinner /></div>
                        ) : (
                            <div className="posts-list">
                                {(posts[id] || []).map((p) => (
                                    <article key={p.id} className="post-card">
                                        <h3>{p.title}</h3>
                                        <p>{p.body}</p>
                                    </article>
                                ))}
                                {(!posts[id] || posts[id].length === 0) && <div className="muted">Постов нет.</div>}
                            </div>
                        )}

                        {error && <div className="error">Ошибка: {error}</div>}
                    </section>
                </>
            )}
        </div>
    );
}

export default function App() {
    return (
        <Router>
            <div className="app">
                <nav className="topbar">
                    <Link to="/" className="brand">Визуализатор Данных</Link>
                    <div className="note">JSONPlaceholder · Zustand</div>
                </nav>

                <main className="main">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/user/:id" element={<UserDetails />} />
                    </Routes>
                </main>

                <footer className="footer">SPA — кеширование пользователей и постов</footer>
            </div>
        </Router>
    );
}