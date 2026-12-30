import {
  MapPin,
  Map,
  Users,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

function Sidebar({
  user,
  collapsed,
  setCollapsed,
  activePage,
  setActivePage,
  handleLogout
}) {

  const menuItems = [
    {
      name: "Live Map",
      icon: Map
    },
    {
      name: "Friends",
      icon: Users
    },
    {
      name: "Profile",
      icon: User
    }
  ];

  return (

    <aside
      className={`sidebar ${
        collapsed ? "collapsed" : ""
      }`}
    >

      {/* Logo */}

      <div className="sidebar-logo">

        <div className="logo-icon">
          <MapPin size={25} />
        </div>

        <h2>FriendTrack</h2>

      </div>

      {/* Collapse Button */}

      <button
        className="collapse-btn"
        aria-label="Toggle sidebar"
        onClick={() => setCollapsed(!collapsed)}
      >

        {collapsed
          ? <ChevronRight size={18} />
          : <ChevronLeft size={18} />
        }

      </button>

      {/* Navigation */}

      <nav className="sidebar-menu">

        {menuItems.map((item) => {

          const Icon = item.icon;

          return (

            <button
              key={item.name}
              title={item.name}
              aria-label={item.name}
              className={`menu-item ${
                activePage === item.name
                  ? "active"
                  : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >

              <Icon size={22} />

              <span>{item.name}</span>

            </button>

          );
        })}

      </nav>

      {/* User Profile */}

      <div className="sidebar-bottom">

        <div className="sidebar-profile">

          <div className="avatar">

            {user.name.charAt(0).toUpperCase()}

          </div>

          <div className="profile-info">

            <h4>{user.name}</h4>

            <p>{user.friendId}</p>

          </div>

        </div>

        <button
          className="logout-btn"
          onClick={handleLogout}
          aria-label="Logout"
          title="Logout"
        >

          <LogOut size={21} />

          <span>Logout</span>

        </button>

      </div>

    </aside>

  );
}

export default Sidebar;