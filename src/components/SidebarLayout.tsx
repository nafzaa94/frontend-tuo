import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, ClipboardList, FileText, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import '../styles/sidebar.css';
import logoMDT from '../assets/img/LOGO MDT.png';
import logoLUO from '../assets/img/TANGKAK URBAN OBSERVATORY.png';

export default function SidebarLayout() {
  const navigate = useNavigate();
  const { logout, isSuperAdmin, admin } = useAuthStore((s) => ({ 
    logout: s.logout, 
    isSuperAdmin: s.isSuperAdmin,
    admin: s.admin 
  }));
  const location = useLocation();

  const title = (() => {
    if (location.pathname.startsWith('/surveys')) return 'Tugasan';
    if (location.pathname.startsWith('/users')) return 'Pengurusan Pengguna';
    if (location.pathname.startsWith('/audit-logs')) return 'Log Audit';
    return 'Dashboard';
  })();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <img src={logoMDT} alt="MDT" />
          <img src={logoLUO} alt="LUO" />
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/surveys" className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
            <ClipboardList size={18} />
            <span>Tugasan</span>
          </NavLink>
          {isSuperAdmin() && (
            <NavLink to="/users" className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
              <Users size={18} />
              <span>Pengurusan Pengguna</span>
            </NavLink>
          )}
          {isSuperAdmin() && (
            <NavLink to="/audit-logs" className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
              <FileText size={18} />
              <span>Log Audit</span>
            </NavLink>
          )}
        </nav>
        <button className="nav-logout" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Log Keluar</span>
        </button>
      </aside>
      <section className="app-content">
        <div className="page-header">
          <h1>{title}</h1>
          <div className="user-role-badge">
            {admin?.role === 'SUPERADMIN' ? 'Pentadbir Sistem' : 'Pentadbir Tugasan'}
          </div>
        </div>
        <div className="page-body">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
