import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">S</span>
          Salas de estudo
        </Link>

        <nav aria-label="Navegação principal">
          <ul className="nav-links">
            <li>
              <NavLink to="/" end>
                Salas
              </NavLink>
            </li>
            {user && (
              <li>
                <NavLink to="/reservas">As minhas reservas</NavLink>
              </li>
            )}
            {user?.role === 'admin' && (
              <li>
                <NavLink to="/admin">Administração</NavLink>
              </li>
            )}
          </ul>
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="nav-name">{user.name}</span>
              <button type="button" className="btn btn-quiet" onClick={handleLogout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-quiet">
                Entrar
              </Link>
              <Link to="/registo" className="btn btn-primary">
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
