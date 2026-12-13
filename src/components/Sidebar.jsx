
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  BookOpen,
  TrendingUp,
  NotebookPen,
  Target,
  ChartNoAxesColumn
} from 'lucide-react';

function Sidebar() {
  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'My Library', path: '/library', icon: Library },
    { name: 'PDF Reader', path: '/reader', icon: BookOpen },
    { name: 'Reading Progress', path: '/progress', icon: TrendingUp },
    { name: 'Knowledge Notebook', path: '/notebook', icon: NotebookPen },
    { name: 'Reading Goals', path: '/goals', icon: Target },
    { name: 'Analytics', path: '/analytics', icon: ChartNoAxesColumn }
  ];

  return (
    <aside className="sidebar">
      <h3 className="brand">📚 ReadFlow</h3>
      <p className="sidebar-label">MENU</p>

      {menuItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              isActive ? 'menu-link active' : 'menu-link'
            }
          >
            <Icon size={19} />
            <span>{item.name}</span>
          </NavLink>
        );
      })}
    </aside>
  );
}

export default Sidebar;
