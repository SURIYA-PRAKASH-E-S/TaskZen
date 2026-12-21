import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogOut, Menu, UserRound, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const initials = (user?.fullname || user?.username || 'U').slice(0, 2).toUpperCase()
  const pageTitle = location.pathname === '/profile' ? 'Profile' : 'Overview'

  return (
    <div className="min-vh-100">
      {menuOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar position-fixed d-flex flex-column ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row d-flex align-items-center justify-content-between">
          <Link to="/" className="brand d-inline-flex align-items-center">
            <img src="/taskzen.svg" alt="" width="33" height="33" />
            <span>Task<span className="brand-accent">Zen</span></span>
          </Link>
          <button className="icon-button flex-shrink-0 mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={19} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav d-grid">
          <NavLink to="/" end onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'nav-active' : ''}`}>
            <LayoutDashboard size={18} /> Overview
          </NavLink>
          <NavLink to="/profile" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link d-flex align-items-center ${isActive ? 'nav-active' : ''}`}>
            <UserRound size={18} /> Profile
          </NavLink>
        </nav>
        <div className="mt-auto">
          <div className="user-card d-flex align-items-center">
            <div className="avatar d-grid flex-shrink-0">{initials}</div>
            <div className="user-card-info d-grid">
              <strong>{user?.fullname || user?.username}</strong>
              <span>{user?.email}</span>
            </div>
            <button className="icon-button flex-shrink-0 logout-button" title="Sign out" onClick={handleLogout}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <main className="main-panel min-vh-100">
        <header className="topbar position-sticky top-0 d-flex align-items-center">
          <button className="icon-button flex-shrink-0 mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
          <div className="breadcrumb d-flex align-items-center"><span>TaskZen</span><span className="breadcrumb-divider">/</span><strong>{pageTitle}</strong></div>
        </header>
        <div className="main-content mx-auto">{children}</div>
      </main>
    </div>
  )
}
