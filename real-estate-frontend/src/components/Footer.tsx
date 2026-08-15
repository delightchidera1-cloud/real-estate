import React from 'react';
import { Building2, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0f1523] text-slate-300 py-12 px-6 lg:px-12 font-sans border-t border-slate-800">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 mb-12">
          
          {/* Column 1: Brand */}
          <div className="space-y-4 pr-4">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-500 p-1.5 rounded-lg">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">ESTATEPRO</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Empowering agents and prospective home buyers through secure decentralized compliance review pipelines, KYC verification, and vetted asset listings.
            </p>
          </div>

          {/* Column 2: Vetting Procedures */}
          <div>
            <h4 className="text-white text-xs font-bold tracking-widest uppercase mb-4">Vetting Procedures</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li><Link to="#" className="hover:text-white transition-colors">National Identity Matching</Link></li>
              <li><Link to="#" className="hover:text-white transition-colors">Broker Compliance Audit</Link></li>
              <li><Link to="#" className="hover:text-white transition-colors">Property Title Deed Audits</Link></li>
              <li><Link to="#" className="hover:text-white transition-colors">Anti-Money Laundering Safeguards</Link></li>
            </ul>
          </div>

          {/* Column 3: Platform Tools */}
          <div>
            <h4 className="text-white text-xs font-bold tracking-widest uppercase mb-4">Platform Tools</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li><Link to="#" className="hover:text-white transition-colors">All Listings</Link></li>
              <li><Link to="#" className="hover:text-white transition-colors">Publisher Registration</Link></li>
              <li><Link to="#" className="hover:text-white transition-colors">Documentation</Link></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <div>
            © 2026 ESTATEPRO Inc. Certified Real Estate Compliance Registry. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              <span>Compliance Terms</span>
            </div>
            <span className="text-slate-700">|</span>
            <span className="hover:text-white cursor-pointer transition-colors">Privacy Safeguard</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
