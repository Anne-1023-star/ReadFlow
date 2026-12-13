
import { Search, Bell, UserRound } from 'lucide-react';

function Navbar() {
  return (
    <header className="navbar-area">
      <div>
        <h5>Welcome to ReadFlow 👋</h5>
        <p>Your personal reading space</p>
      </div>

      <div className="navbar-right">
        <Search size={20} />
        <Bell size={20} />
        <UserRound size={20} />
      </div>
    </header>
  );
}

export default Navbar;
