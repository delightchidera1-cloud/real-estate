import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import PropertyCard from '../components/PropertyCard';
import PropertyMap from '../components/PropertyMap';
import LiveVideoModal from '../components/LiveVideoModal';
import BuyerVideoModal from '../components/BuyerVideoModal';
import toast from 'react-hot-toast';

// 1. Define Types based on your database and the new structure
interface Property {
  id: string;
  title: string;
  price: number;
  location: string;
  description: string;
  images: string[];
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  status: string; // 'FOR_SALE' or 'FOR_RENT'
  publisher?: { id: string, email: string, role: string };
  videoRequests?: { id: string, requesterId: string, status: string }[];
}

export default function Home() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Data State
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  // User State
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  });

  // Automatically refresh the user's profile on load
  useEffect(() => {
    const fetchFreshProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const response = await api.get('/auth/me');
        if (response.data) {
          setCurrentUser(response.data);
          localStorage.setItem('user', JSON.stringify(response.data));
        }
      } catch (error) {
        console.error("Failed to refresh user profile", error);
      }
    };
    fetchFreshProfile();
  }, []);

  // Show Congratulation Message Logic
  const [showCongratulation, setShowCongratulation] = useState(() => {
    const sawAt = localStorage.getItem('agent_congrats_seen_at');
    if (!sawAt) return true;
    return (Date.now() - parseInt(sawAt, 10)) < 2 * 60 * 1000; // hide after 2 mins
  });

  useEffect(() => {
    if ((currentUser?.role === 'AGENT' || currentUser?.role === 'PUBLISHER' || currentUser?.role === 'agent' || currentUser?.role === 'publisher') && showCongratulation) {
      const sawAt = localStorage.getItem('agent_congrats_seen_at');
      if (!sawAt) {
        localStorage.setItem('agent_congrats_seen_at', Date.now().toString());
        const timeout = setTimeout(() => setShowCongratulation(false), 2 * 60 * 1000);
        return () => clearTimeout(timeout);
      } else {
        const timePassed = Date.now() - parseInt(sawAt, 10);
        if (timePassed >= 2 * 60 * 1000) {
          setShowCongratulation(false);
        } else {
          const timeout = setTimeout(() => setShowCongratulation(false), 2 * 60 * 1000 - timePassed);
          return () => clearTimeout(timeout);
        }
      }
    }
  }, [currentUser, showCongratulation]);

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [listingType, setListingType] = useState<'all' | 'FOR_SALE' | 'FOR_RENT'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(500000000); // 500 million max
  const [minBeds, setMinBeds] = useState<number>(0);
  const [showFilters, setShowFilters] = useState(false);

  // Favorites Local State (Persisted in browser)
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('habitat_favorites');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Persist favorites whenever they change
  useEffect(() => {
    localStorage.setItem('habitat_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const handleToggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Prevent opening the property detail drawer
    setFavorites((prev) => 
      prev.includes(id) ? prev.filter((favId) => favId !== id) : [...prev, id]
    );
  };

  // Active Selected Property for Detail Viewer Overlay
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showLiveVideo, setShowLiveVideo] = useState(false);
  const [showBuyerVideo, setShowBuyerVideo] = useState(false);

  const handleRequestVideoTour = async (propertyId: string) => {
    if (!currentUser) {
      toast.error("Please log in to request a video tour.");
      navigate('/login');
      return;
    }
    try {
      // The backend returns { message, request } OR we just re-fetch, but let's assume it doesn't return the request ID yet so we'll mock it temporarily until reload, or ideally backend returns the request ID.
      // Wait, in propertyController.ts, it doesn't return the request object! It just says { message: 'Video tour requested successfully' }.
      // So to be able to cancel it immediately, we should ideally reload or mock a temporary id that can't be deleted without reload.
      // Actually, if we just mock 'temp', cancellation will fail. Let's just fetch the properties again or set a flag.
      await api.post(`/properties/${propertyId}/request-video`);
      toast.success("Video tour requested successfully!");
      // We will reload the page or fetch properties to get the real request ID.
      window.location.reload();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to request video tour.");
    }
  };

  const handleCancelVideoTour = async (requestId: string) => {
    try {
      await api.delete(`/video-requests/${requestId}`);
      toast.success("Video request cancelled.");
      setSelectedProperty(prev => prev ? {
        ...prev,
        videoRequests: (prev.videoRequests || []).filter(r => r.id !== requestId)
      } : null);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to cancel video request.");
    }
  };

  const handleStartVideoTour = async (propertyId: string) => {
    try {
      await api.post(`/properties/${propertyId}/start-video`);
      setShowLiveVideo(true); // Open the webcam modal immediately

      // Update local state
      setSelectedProperty(prev => prev ? {
        ...prev,
        videoRequests: (prev.videoRequests || []).map(r => r.status === 'PENDING' ? { ...r, status: 'STARTED' } : r)
      } : null);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to start live video.");
    }
  };

  // Fetch real properties from your backend
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const response = await api.get('/properties');
        if (response.data) {
          setProperties(response.data);
        }
        setLoading(false);
      } catch (error) {
        console.error("Backend Connection Error:", error);
        setProperties([]);
        setLoading(false);
      }
    };
    fetchProperties();
  }, []);

  // Handle deep linking to a specific property via URL (e.g. from notifications)
  useEffect(() => {
    if (properties.length > 0) {
      const pId = searchParams.get('propertyId');
      if (pId) {
        const prop = properties.find(p => p.id === pId);
        if (prop) {
          setSelectedProperty(prop);
        }
        // Remove the parameter from the URL so it doesn't reopen on refresh
        searchParams.delete('propertyId');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [properties, searchParams, setSearchParams]);

  // Search/Filter matching logic
  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      const matchesSearch =
        prop.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prop.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (prop.description && prop.description.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesType = listingType === 'all' ? true : prop.status === listingType;
      const matchesPrice = prop.price <= maxPrice;
      const matchesBeds = (prop.bedrooms || 0) >= minBeds;
      const matchesFavorites = showFavoritesOnly ? favorites.includes(prop.id) : true;

      return matchesSearch && matchesType && matchesPrice && matchesBeds && matchesFavorites;
    });
  }, [properties, searchQuery, listingType, maxPrice, minBeds, showFavoritesOnly, favorites]);

  return (
    <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6 font-sans pb-20">
      
      {/* --- HERO HEADER --- */}
      <section className="relative rounded-[2rem] overflow-hidden bg-[#0B1121] text-white py-16 px-6 md:px-12 flex flex-col justify-between shadow-xl">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        
        <div className="relative z-10 max-w-2xl space-y-4">
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Find Your Dream <span className="text-[#818cf8]">Perfect Habitat in Abia State</span>
          </h1>
          <p className="text-slate-300 text-sm md:text-lg leading-relaxed max-w-xl">
            Browse through hundreds of premium curated residences, urban apartments, and oceanfront villas verified by our strict multi-factor KYC publishers network.
          </p>
        </div>

        {/* Dynamic call-to-action based on role */}
        {currentUser?.role === 'AGENT' || currentUser?.role === 'PUBLISHER' || currentUser?.role === 'agent' || currentUser?.role === 'publisher' ? (
          showCongratulation && (
            <div className="relative z-10 mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <div>
                  <p className="text-emerald-400 font-bold text-sm uppercase tracking-wider mb-0.5">Agent Verified</p>
                  <p className="text-sm text-slate-300 max-w-md">
                    Congratulations! Your credentials are approved. You can now publish and manage your properties.
                  </p>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="relative z-10 mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-400 max-w-md">
              Are you an authorized property agent, broker, or homeowner? Apply to verify your credentials and list your premium stock today.
            </p>
            {currentUser?.agentApplicationStatus === 'PENDING' ? (
              <button
                disabled
                className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shrink-0 cursor-not-allowed"
              >
                Verification in Review
              </button>
            ) : (
              <button
                onClick={() => navigate(currentUser ? '/verify/personal' : '/signup')}
                className="bg-[#4f46e5] hover:bg-[#4338ca] text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shrink-0"
              >
                Become an Agent
              </button>
            )}
          </div>
        )}
      </section>

      {/* --- CONTROL BAR: SEARCH & ACTIONS --- */}
      <section className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-3">
          
          <div className="relative flex-1">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            <input
              type="text"
              placeholder="Search by neighborhood, city, or property features..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-semibold transition-all ${
                showFavoritesOnly
                  ? 'bg-rose-500 border-rose-500 text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <svg className={`w-4 h-4 ${showFavoritesOnly ? 'fill-white text-white' : 'text-slate-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
              Saved ({favorites.length})
            </button>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-semibold transition-all ${
                showFilters
                  ? 'bg-slate-900 border-slate-900 text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
              Filters
            </button>

            {(currentUser?.role === 'AGENT' || currentUser?.role === 'PUBLISHER' || currentUser?.role === 'agent' || currentUser?.role === 'publisher') && (
              <button
                onClick={() => navigate('/publish')}
                className="flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-semibold transition-all bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700 hover:border-indigo-700 shadow-md whitespace-nowrap"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                Add Property
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Filter Drawer */}
        {showFilters && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6 px-2 pb-2">
            
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Transaction Type</label>
              <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/60">
                {(['all', 'FOR_SALE', 'FOR_RENT'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setListingType(type)}
                    className={`py-2 text-xs font-semibold rounded-lg capitalize transition-all ${
                      listingType === type ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {type === 'all' ? 'All Types' : type === 'FOR_SALE' ? 'For Sale' : 'For Rent'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>Max Price Limit</span>
                <span className="text-indigo-600 font-bold">₦{maxPrice.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={100000}
                max={500000000}
                step={100000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Minimum Bedrooms</label>
              <div className="flex gap-2">
                {[0, 1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setMinBeds(num)}
                    className={`flex-1 py-2 rounded-xl border flex items-center justify-center text-xs font-bold transition-all ${
                      minBeds === num ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    {num === 0 ? 'Any' : `${num}+`}
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}
      </section>

      {/* --- MAIN GRID SECTION --- */}
      <section>
        {loading ? (
           <div className="flex justify-center items-center h-64">
             <p className="text-indigo-500 font-bold animate-pulse text-lg">Fetching live properties from database...</p>
           </div>
        ) : filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm text-center py-20 px-4">
            <svg className="w-12 h-12 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">No property matches found</h3>
            <p className="text-slate-500 max-w-md mx-auto text-sm">
              We couldn't find any listing fitting your active search terms. Try loosening your filters.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setListingType('all'); setMaxPrice(2000000); setMinBeds(0); setShowFavoritesOnly(false); }}
              className="mt-6 text-sm font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 border border-indigo-100 px-6 py-3 rounded-xl transition-all"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProperties.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                onSelect={(p) => { setSelectedProperty(p); setCurrentImageIndex(0); }}
                isFavorite={favorites.includes(prop.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>

      {/* --- PROPERTY DETAILS SLIDING OVERLAY --- */}
      {selectedProperty && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div onClick={() => setSelectedProperty(null)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300" />
          
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out border-l border-slate-100 overflow-y-auto">
            
            <div className="relative h-[320px] bg-slate-900 shrink-0 group">
              {selectedProperty.images && selectedProperty.images.length > 0 ? (
                <>
                  <img src={selectedProperty.images[currentImageIndex]} alt={selectedProperty.title} className="w-full h-full object-cover opacity-90 transition-opacity duration-300" />
                  
                  {/* Slider Controls */}
                  {selectedProperty.images.length > 1 && (
                    <>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex((prev) => prev === 0 ? selectedProperty.images.length - 1 : prev - 1);
                        }}
                        className="absolute top-1/2 left-4 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 backdrop-blur-md transition opacity-0 group-hover:opacity-100"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex((prev) => prev === selectedProperty.images.length - 1 ? 0 : prev + 1);
                        }}
                        className="absolute top-1/2 right-4 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 backdrop-blur-md transition opacity-0 group-hover:opacity-100"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                      </button>
                      
                      {/* Dots */}
                      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                        {selectedProperty.images.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => setCurrentImageIndex(idx)}
                            className={`w-2 h-2 rounded-full transition-all ${currentImageIndex === idx ? 'bg-white scale-125' : 'bg-white/50 hover:bg-white/80'}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-800 text-sm px-6 text-center">
                  <span>[Image Prompt: High-resolution, wide-angle architectural photograph of {selectedProperty.title} showcasing its exterior details.]</span>
                </div>
              )}
              
              <button onClick={() => setSelectedProperty(null)} className="absolute top-6 left-6 bg-black/40 hover:bg-black/60 text-white rounded-full p-2.5 backdrop-blur-md transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
              
              <button onClick={(e) => handleToggleFavorite(e, selectedProperty.id)} className="absolute top-6 right-6 bg-black/40 hover:bg-black/60 text-white rounded-full p-2.5 backdrop-blur-md transition">
                <svg className={`w-5 h-5 transition-colors ${favorites.includes(selectedProperty.id) ? 'text-rose-500 fill-current' : 'text-white'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
              </button>

              <span className={`absolute bottom-6 right-6 ${selectedProperty.status === 'FOR_RENT' ? 'bg-emerald-500' : 'bg-indigo-600'} text-white text-sm font-bold px-4 py-1.5 rounded-full shadow-lg`}>
                {selectedProperty.status === 'FOR_RENT' ? 'For Rent' : 'For Sale'}
              </span>
            </div>

            <div className="p-8 flex-1">
              <h2 className="text-3xl font-extrabold text-slate-900 mb-2 leading-tight">{selectedProperty.title}</h2>
              <div className="flex items-center text-slate-500 mb-6 font-medium">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                <span>{selectedProperty.location}</span>
              </div>
              
              <div className="text-3xl font-extrabold text-slate-900 mb-8 font-mono">
                ₦{selectedProperty.price?.toLocaleString()}
                {selectedProperty.status === 'FOR_RENT' && <span className="text-sm text-slate-500 font-sans font-medium ml-2">/ month</span>}
              </div>

              <div className="bg-slate-50 rounded-2xl p-6 flex justify-between divide-x divide-slate-200 border border-slate-100 mb-8">
                <div className="flex flex-col items-center justify-center flex-1 px-2 text-center">
                  <span className="text-[11px] font-bold text-slate-400 tracking-wider mb-2 uppercase">Bedrooms</span>
                  <div className="flex items-center text-slate-900 font-bold text-lg">
                    <svg className="w-5 h-5 text-indigo-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path></svg>
                    {selectedProperty.bedrooms || 0}
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center flex-1 px-2 text-center">
                  <span className="text-[11px] font-bold text-slate-400 tracking-wider mb-2 uppercase">Bathrooms</span>
                  <div className="flex items-center text-slate-900 font-bold text-lg">
                    <svg className="w-5 h-5 text-indigo-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                    {selectedProperty.bathrooms || 0}
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center flex-1 px-2 text-center">
                  <span className="text-[11px] font-bold text-slate-400 tracking-wider mb-2 uppercase">Total Area</span>
                  <div className="flex items-center text-slate-900 font-bold text-lg">
                    <svg className="w-5 h-5 text-indigo-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path></svg>
                    {selectedProperty.sqft || 0} sqft
                  </div>
                </div>
              </div>

              <div className="mb-10">
                <h4 className="text-[13px] font-bold text-slate-800 tracking-wider mb-3 uppercase">About This Residence</h4>
                <p className="text-slate-600 leading-relaxed text-[15px]">
                  {selectedProperty.description || "No specific details provided for this property yet. Please contact the agent for a full briefing."}
                </p>
              </div>

              {/* --- MAP INTEGRATION --- */}
              <div className="mb-10">
                <h4 className="text-[13px] font-bold text-slate-800 tracking-wider mb-3 uppercase">Neighborhood Geolocation</h4>
                <div className="h-64 rounded-xl overflow-hidden shadow-sm">
                  <PropertyMap 
                    address={selectedProperty.location} 
                    title={selectedProperty.title} 
                  />
                </div>
              </div>

              <div className="flex flex-col space-y-3 mt-auto">
                <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition shadow-md flex justify-center items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
                  {selectedProperty.status === 'FOR_RENT' ? 'Make Rent Payment' : 'Purchase Property'}
                </button>
                
                {currentUser?.id === selectedProperty.publisher?.id ? (
                  /* AGENT VIEW: Show if there's a pending OR started request */
                  (selectedProperty.videoRequests || []).some(r => r.status === 'PENDING' || r.status === 'STARTED') ? (
                    <button 
                      onClick={() => handleStartVideoTour(selectedProperty.id)}
                      className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-4 rounded-xl transition flex justify-center items-center shadow-md animate-pulse"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                      Start Live Video
                    </button>
                  ) : (
                    <div className="text-center text-slate-400 text-sm py-2">
                      No video tour requests yet.
                    </div>
                  )
                ) : (
                  /* CLIENT VIEW */
                  (selectedProperty.videoRequests || []).some(r => r.requesterId === currentUser?.id) ? (
                    <div className="flex gap-2">
                      {selectedProperty.videoRequests?.find(r => r.requesterId === currentUser?.id)?.status === 'STARTED' ? (
                        <button 
                          onClick={() => setShowBuyerVideo(true)}
                          className="flex-1 bg-emerald-500 hover:bg-emerald-600 border-2 border-emerald-500 text-white font-bold py-4 rounded-xl flex justify-center items-center transition shadow-lg shadow-emerald-500/30 animate-pulse"
                        >
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                          Join Live Tour
                        </button>
                      ) : (
                        <button disabled className="flex-1 bg-slate-100 border-2 border-slate-200 text-slate-400 font-bold py-4 rounded-xl flex justify-center items-center cursor-not-allowed">
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                          Requested (Pending)
                        </button>
                      )}
                      
                      <button 
                        onClick={() => {
                          const req = selectedProperty.videoRequests?.find(r => r.requesterId === currentUser?.id);
                          if (req) handleCancelVideoTour(req.id);
                        }}
                        className="bg-white border-2 border-rose-100 hover:border-rose-500 hover:bg-rose-50 text-rose-500 font-bold px-6 py-4 rounded-xl transition flex justify-center items-center"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleRequestVideoTour(selectedProperty.id)}
                      className="w-full bg-white border-2 border-indigo-100 hover:border-indigo-500 hover:bg-indigo-50 text-indigo-600 font-bold py-4 rounded-xl transition flex justify-center items-center"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                      Request Video Tour
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE VIDEO MODAL */}
      {showLiveVideo && selectedProperty && (
        <LiveVideoModal 
          propertyId={selectedProperty.id}
          propertyTitle={selectedProperty.title} 
          onClose={() => setShowLiveVideo(false)} 
        />
      )}

      {/* BUYER VIDEO MODAL */}
      {showBuyerVideo && selectedProperty && (
        <BuyerVideoModal 
          propertyId={selectedProperty.id}
          propertyTitle={selectedProperty.title} 
          onClose={() => setShowBuyerVideo(false)} 
        />
      )}

    </main>
  );
}