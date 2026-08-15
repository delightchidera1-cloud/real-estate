import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import api from '../api/axios';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Re-check auth state whenever the route changes or authChange event fires
  useEffect(() => {
    const loadUser = () => {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      
      if (storedUser && token) {
        try {
          setUser(JSON.parse(storedUser));
          // Only fetch notifications if not suspended
          const parsed = JSON.parse(storedUser);
          if (!parsed.isSuspended) {
            fetchNotifications();
          }
        } catch (e) {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };

    loadUser();
    
    window.addEventListener('authChange', loadUser);
    return () => window.removeEventListener('authChange', loadUser);
  }, [location.pathname]);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notif: any) => {
    try {
      if (!notif.isRead) {
        await api.put(`/notifications/${notif.id}/read`);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
      }
      setShowNotifications(false);
      if (notif.link) {
        navigate(notif.link);
      }
    } catch (error) {
      console.error("Failed to mark notification as read", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <nav className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50 font-sans">
      <div className="container mx-auto flex justify-between items-center max-w-7xl">
        <Link to="/" className="text-2xl font-extrabold tracking-wider">
          E-STATE<span className="text-blue-500">PRO</span>
        </Link>
        <div className="flex items-center space-x-6">
          <Link to="/" className="text-sm font-semibold hover:text-blue-400 transition">Properties</Link>
          
          {(user?.role === 'AGENT' || user?.role === 'PUBLISHER' || user?.role === 'agent' || user?.role === 'publisher') && (
            <Link to="/agent/properties" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
              My Properties
            </Link>
          )}

          {user?.role === 'ADMIN' && (
            <Link to="/admin" className="text-sm font-semibold text-rose-400 hover:text-rose-300 transition">
              Admin Panel
            </Link>
          )}
          
          {user ? (
            <div className="flex items-center gap-4 border-l border-slate-700 pl-6">
              <div className="flex items-center gap-3">
                {/* NOTIFICATIONS */}
                <div className="relative mr-4" ref={notificationRef}>
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full transition"
                  >
                    <Bell className="w-5 h-5" />
                    {notifications.some(n => !n.isRead) && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.8)]"></span>
                    )}
                  </button>

                  {/* Dropdown */}
                  {showNotifications && (
                    <div className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-slate-900">
                      <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                        <span className="font-bold text-sm text-slate-800">Notifications</span>
                        <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded font-semibold">{notifications.filter(n => !n.isRead).length} New</span>
                      </div>
                      <div className="max-h-[320px] overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notif) => (
                            <div 
                              key={notif.id} 
                              onClick={() => handleNotificationClick(notif)}
                              className={`px-4 py-3 border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition flex flex-col gap-1 ${!notif.isRead ? 'bg-indigo-50/30' : ''}`}
                            >
                              <div className="flex justify-between items-start">
                                <span className={`text-sm ${!notif.isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>{notif.title}</span>
                                {!notif.isRead && <span className="w-2 h-2 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0"></span>}
                              </div>
                              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{notif.message}</p>
                            </div>
                          ))
                        ) : (
                          <div className="px-4 py-6 text-center text-slate-400 text-sm">
                            No notifications yet.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <div className="w-9 h-9 rounded-full bg-indigo-600 border border-indigo-400 flex items-center justify-center text-sm font-bold text-white uppercase shadow-md">
                    {user.email ? user.email.charAt(0) : 'U'}
                  </div>
                  {user.isSuspended && (
                    <div className="absolute -top-1 -right-1 group cursor-help">
                      <div className="w-4 h-4 bg-red-600 rounded-full flex items-center justify-center border-2 border-slate-900 shadow-sm">
                        <span className="text-[10px] text-white leading-none font-bold">!</span>
                      </div>
                      <div className="absolute hidden group-hover:block w-max bg-red-600 text-white text-xs px-2 py-1 rounded top-5 right-0 shadow-lg z-[100] font-medium">
                        Suspended
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-col hidden sm:flex">
                  <span className="text-sm font-bold text-white truncate max-w-[120px]">{user.email?.split('@')[0]}</span>
                  <span className="text-xs text-indigo-300 font-medium capitalize tracking-wide">{user.role?.toLowerCase()}</span>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-rose-400 hover:bg-slate-700 transition ml-2 border border-slate-700"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link to="/login" className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-sm font-bold transition shadow-lg shadow-blue-900/20">
              Log in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;