import React from 'react';

// We share the exact same Property type used in Home.tsx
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
  status: string;
}

interface PropertyCardProps {
  property: Property;
  onSelect: (property: Property) => void;
  isFavorite: boolean;
  onToggleFavorite: (e: React.MouseEvent, id: string) => void;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ 
  property, 
  onSelect, 
  isFavorite, 
  onToggleFavorite 
}) => {
  const formattedPrice = `₦${property.price?.toLocaleString()}`;

  return (
    <div 
      onClick={() => onSelect(property)} 
      className="group bg-white rounded-[20px] border border-slate-200 overflow-hidden flex flex-col hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
    >
      {/* Top half: Fixed-height image container */}
      <div className="relative h-56 w-full bg-slate-100 overflow-hidden block">
        {property.images && property.images.length > 0 ? (
          <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
            {property.images.length === 1 && (
              <img src={property.images[0]} alt={property.title} className="w-full h-full object-cover" />
            )}
            
            {property.images.length === 2 && (
              <div className="grid grid-cols-2 h-full gap-0.5">
                <img src={property.images[0]} className="w-full h-full object-cover" />
                <img src={property.images[1]} className="w-full h-full object-cover" />
              </div>
            )}

            {property.images.length === 3 && (
              <div className="grid grid-cols-2 h-full gap-0.5">
                <img src={property.images[0]} className="w-full h-full object-cover" />
                <div className="grid grid-rows-2 h-full gap-0.5">
                  <img src={property.images[1]} className="w-full h-full object-cover" />
                  <img src={property.images[2]} className="w-full h-full object-cover" />
                </div>
              </div>
            )}

            {property.images.length === 4 && (
              <div className="grid grid-cols-2 h-full gap-0.5">
                <img src={property.images[0]} className="w-full h-full object-cover" />
                <div className="grid grid-cols-2 grid-rows-2 h-full gap-0.5">
                  <img src={property.images[1]} className="w-full h-full object-cover" />
                  <img src={property.images[2]} className="w-full h-full object-cover" />
                  <img src={property.images[3]} className="w-full h-full object-cover col-span-2" />
                </div>
              </div>
            )}

            {property.images.length >= 5 && (
              <div className="grid grid-cols-2 h-full gap-0.5">
                <img src={property.images[0]} className="w-full h-full object-cover" />
                <div className="grid grid-cols-2 grid-rows-2 h-full gap-0.5">
                  <img src={property.images[1]} className="w-full h-full object-cover" />
                  <img src={property.images[2]} className="w-full h-full object-cover" />
                  <img src={property.images[3]} className="w-full h-full object-cover" />
                  <img src={property.images[4]} className="w-full h-full object-cover" />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-200 text-sm px-4 text-center transition-transform duration-500 group-hover:scale-105">
            <span>[Image Prompt: High-resolution, wide-angle architectural photograph of {property.title} showcasing its exterior.]</span>
          </div>
        )}
        
        {/* Absolute positioned heart icon */}
        <button 
          onClick={(e) => onToggleFavorite(e, property.id)} 
          className="absolute top-3 left-3 bg-white p-2.5 rounded-full shadow-sm transition hover:scale-110 z-10"
        >
          <svg className={`w-4 h-4 transition-colors ${isFavorite ? 'text-rose-500 fill-current' : 'text-slate-400 hover:text-rose-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
          </svg>
        </button>
        
        {/* Absolute positioned badge */}
        <span className={`absolute top-3 right-3 ${property.status === 'FOR_RENT' ? 'bg-emerald-500' : 'bg-indigo-500'} text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm z-10`}>
          {property.status === 'FOR_RENT' ? 'For Rent' : 'For Sale'}
        </span>
      </div>

      {/* Content Area */}
      <div className="p-5 flex-1 flex flex-col pointer-events-none">
        <div className="mb-4">
          <h3 className="text-xl font-extrabold text-slate-900 mb-2 transition-colors group-hover:text-indigo-600">
            {formattedPrice}
            {property.status === 'FOR_RENT' && <span className="text-sm font-normal text-slate-500"> / month</span>}
          </h3>
          <h4 className="text-[16px] font-bold text-slate-800 mb-2 truncate">{property.title}</h4>
          
          <div className="flex items-start text-slate-500 text-[13px] mb-3">
            <svg className="w-4 h-4 text-indigo-500 mr-1.5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
            <p className="truncate">{property.location}</p>
          </div>
        </div>
        
        {/* Specs footer */}
        <div className="flex justify-between items-center pt-4 mt-auto border-t border-slate-100 text-slate-600 text-[13px] font-medium">
          <div className="flex items-center">
            <svg className="w-[18px] h-[18px] text-indigo-500 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path>
            </svg>
            <span>{property.bedrooms || 0} Bed</span>
          </div>
          <div className="flex items-center">
            <svg className="w-[18px] h-[18px] text-indigo-500 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
            </svg>
            <span>{property.bathrooms || 0} Bath</span>
          </div>
          <div className="flex items-center">
            <svg className="w-[18px] h-[18px] text-indigo-500 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"></path>
            </svg>
            <span>{property.sqft || 0} sqft</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;