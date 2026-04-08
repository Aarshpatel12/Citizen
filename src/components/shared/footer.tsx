import Link from 'next/link';
import { Mail, MapPin, Phone, ExternalLink } from 'lucide-react';

const DigitalIndiaLogo = () => (
  <svg viewBox="0 0 200 40" className="h-10 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="10" y="28" fontFamily="Arial, sans-serif" fontSize="24" fontWeight="bold" fill="#000">Digital India</text>
  </svg>
);

const MakeInIndiaLogo = () => (
  <svg viewBox="0 0 200 40" className="h-10 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="10" y="28" fontFamily="Arial, sans-serif" fontSize="24" fontWeight="bold" fill="#000">Make in India</text>
  </svg>
);

const MyGovLogo = () => (
  <svg viewBox="0 0 150 40" className="h-10 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="10" y="28" fontFamily="Arial, sans-serif" fontSize="24" fontWeight="bold" fill="#000">MyGov</text>
  </svg>
);


export function Footer() {
  const lastUpdated = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <footer className="bg-white border-t">
      {/* Tier 1: Logos */}
      <div className="bg-gray-100 py-6">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-wrap justify-around items-center gap-x-8 gap-y-6">
            <a href="https://digitalindia.gov.in" target="_blank" rel="noopener noreferrer" className="opacity-70 hover:opacity-100 transition-opacity">
              <DigitalIndiaLogo />
            </a>
            <a href="https://www.makeinindia.com" target="_blank" rel="noopener noreferrer" className="opacity-70 hover:opacity-100 transition-opacity">
              <MakeInIndiaLogo />
            </a>
            <a href="https://www.mygov.in" target="_blank" rel="noopener noreferrer" className="opacity-70 hover:opacity-100 transition-opacity">
              <MyGovLogo />
            </a>
          </div>
        </div>
      </div>

      {/* Tier 2: Main Footer */}
      <div className="bg-[#003366] text-gray-200 py-12">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Column 1: About */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">About the Portal</h3>
              <ul className="space-y-2">
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">About Us</Link></li>
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">Our Mission</Link></li>
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">Statistics</Link></li>
              </ul>
            </div>

            {/* Column 2: Help & Support */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Help & Support</h3>
              <ul className="space-y-2">
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">FAQs</Link></li>
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">Helpdesk</Link></li>
                <li><Link href="#" className="text-gray-300 hover:text-white hover:underline">User Manual</Link></li>
              </ul>
            </div>

            {/* Column 3: Important Links */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Important Links</h3>
              <ul className="space-y-2">
                <li><a href="https://www.india.gov.in/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-gray-300 hover:text-white hover:underline">National Portal of India <ExternalLink className="h-4 w-4" /></a></li>
                 <li><a href="https://www.meity.gov.in/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-gray-300 hover:text-white hover:underline">MeitY <ExternalLink className="h-4 w-4" /></a></li>
              </ul>
            </div>

            {/* Column 4: Contact Us */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Contact Us</h3>
              <address className="not-italic space-y-2">
                <p className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 mt-1 shrink-0" />
                  <span>Office of the Deputy Commissioner, District Name, City, Pincode</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-5 w-5 shrink-0" />
                  <a href="tel:+91-123-4567890" className="hover:underline">+91-123-4567890</a>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0" />
                  <a href="mailto:contact@gov.in" className="hover:underline">contact@gov.in</a>
                </p>
              </address>
            </div>
          </div>
        </div>
      </div>

      {/* Tier 3: Bottom Bar */}
      <div className="bg-gray-900 text-gray-400 py-4">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-center text-center md:text-left gap-4">
            <p className="text-xs">&copy; {new Date().getFullYear()} Content Owned & Maintained by the Office of the Deputy Commissioner</p>
            <p className="text-xs font-medium text-white">Last Updated: {lastUpdated}</p>
            <p className="text-xs">Hosted by National Informatics Centre (NIC)</p>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-700 flex flex-wrap justify-center md:justify-start gap-x-4 gap-y-2">
            <Link href="#" className="text-xs text-gray-400 hover:text-white hover:underline">Website Policy</Link>
            <span className="text-gray-600 hidden md:inline">|</span>
            <Link href="#" className="text-xs text-gray-400 hover:text-white hover:underline">Copyright Policy</Link>
             <span className="text-gray-600 hidden md:inline">|</span>
            <Link href="#" className="text-xs text-gray-400 hover:text-white hover:underline">Disclaimer</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
