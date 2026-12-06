import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  Award,
  Bell,
  BookOpen,
  Bot,
  Brain,
  Compass,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareHeart,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AuraLogo } from './AuraLogo';

const NAV_GROUPS = [
  {
    title: 'Principal',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/pills', label: 'LUME — Pílulas', icon: BookOpen },
      { to: '/hierarchy', label: 'Hierarquia', icon: Compass },
      { to: '/badges', label: 'Medalhas', icon: Award },
      { to: '/ranking', label: 'Ranking', icon: Trophy },
      { to: '/agent', label: 'Mentoria AURA', icon: Bot },
    ],
  },
  {
    title: 'Ecossistema AURA',
    items: [
      { to: '/modules/behavioral-intelligence', label: 'Inteligência Comportamental', icon: Brain },
      { to: '/modules/social-intelligence', label: 'Inteligência Social', icon: Users },
      { to: '/modules/threat-intelligence', label: 'Inteligência de Ameaças', icon: ShieldAlert },
      { to: '/modules/safety-bumps', label: 'Lombadas de Segurança', icon: ShieldCheck },
      { to: '/modules/reminders', label: 'Lembretes', icon: Bell },
      { to: '/modules/threat-radar', label: 'Radar de Ameaças', icon: Radar },
      { to: '/modules/support-forum', label: 'Comunidade AURA', icon: MessageSquareHeart },
      { to: '/modules/protection-center', label: 'Central de Proteção', icon: LifeBuoy },
    ],
  },
  {
    title: 'Conta e Acessibilidade',
    items: [
      { to: '/profile', label: 'Perfil', icon: User },
      { to: '/preferences', label: 'Preferências e AURA Inclusive', icon: Accessibility },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo principal
      </a>

      <header className="mobile-topbar">
        <div className="row">
          <AuraLogo size={30} />
          <strong>AURA</strong>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          aria-expanded={menuOpen}
          aria-controls="aura-sidebar"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
          <span>Menu</span>
        </button>
      </header>

      <aside
        id="aura-sidebar"
        className={`app-sidebar ${menuOpen ? 'open' : ''}`}
        aria-label="Navegação principal"
      >
        <div className="sidebar-brand">
          <AuraLogo size={36} />
          <div>
            <strong style={{ display: 'block', fontSize: '1.05rem' }}>AURA</strong>
            <span style={{ fontSize: '0.78rem', color: '#cfc9ff' }}>
              Autonomia e Proteção Digital
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="sidebar-group-title">{group.title}</div>
              <div className="stack" style={{ gap: '0.2rem' }}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontSize: '0.85rem', color: '#d7d2ff' }}>
            Conectada como <strong>@{user?.avatarName}</strong>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={() => void handleLogout()}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Encerrar sessão</span>
          </button>
        </div>
      </aside>

      <div className="app-main-wrapper">
        <main id="main-content" className="app-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
