import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { useLanguage } from '../context/LanguageContext';

export const NotFoundPage = () => {
  const { translateText } = useLanguage();
  useSEO('404 — Page Not Found', 'The requested page on Vriddhanand Ashram website could not be found.');

  return (
    <div className="min-h-screen pt-32 pb-20 bg-gray-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-lg w-full bg-white p-10 rounded-3xl shadow-xl border border-gray-100 space-y-6">
        <div className="w-20 h-20 bg-orange-100 text-orange-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <Compass className="w-10 h-10 animate-pulse" />
        </div>

        <div className="space-y-2">
          <span className="px-3.5 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wide">
            {translateText ? translateText("Error 404") : "Error 404"}
          </span>
          <h1 className="text-3xl font-extrabold text-gray-900">{translateText ? translateText("Page Not Found") : "Page Not Found"}</h1>
          <p className="text-gray-500 text-xs leading-relaxed max-w-sm mx-auto">
            {translateText ? translateText("The page you are looking for might have been moved, renamed, or does not exist on Vriddhanand Ashram platform.") : "The page you are looking for might have been moved, renamed, or does not exist on Vriddhanand Ashram platform."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Link
            to="/"
            className="flex-1 py-3.5 px-5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs rounded-2xl shadow-lg hover:shadow-orange-500/20 transition-all flex items-center justify-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>{translateText ? translateText("Return to Homepage") : "Return to Homepage"}</span>
          </Link>
          <button
            onClick={() => window.history.back()}
            className="flex-1 py-3.5 px-5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-2xl transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{translateText ? translateText("Go Back") : "Go Back"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
