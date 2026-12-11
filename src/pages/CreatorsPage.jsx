import React from "react";
import { ExternalLink, Code2, Heart, Award, Sparkles } from "lucide-react";
import { useSEO } from "../hooks/useSEO";
import { useLanguage } from "../context/LanguageContext";

const GithubIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

export const CreatorsPage = () => {
  const { translateText } = useLanguage();
  useSEO(
    "Engineering Credits & Platform Creators | Sant Baba Moni Sahib Vriddh Anand Ashram",
    "Digital engineering credits and creators behind the official portal for Sant Baba Moni Sahib Vriddh Anand Ashram."
  );

  return (
    <div className="pt-28 pb-20 bg-gradient-to-b from-gray-950 via-gray-900 to-black text-white min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-wider">
            <Code2 className="w-4 h-4 text-orange-400" />
            <span>{translateText ? translateText("Platform Credits & Engineering") : "Platform Credits & Engineering"}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight font-serif-display">
            Created With Devotion & Heart
          </h1>
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
            Dedicated digital platform engineered for Sant Baba Moni Sahib Vriddh Anand Ashram to support elder care, transparent donations, and non-profit community services.
          </p>
        </div>

        {/* Creators Profiles (Only 2: Ishtiyaq on top, Amit Sharia below) */}
        <div className="space-y-8">
          
          {/* 1. Ishtiyaq (Top) */}
          <div className="bg-gradient-to-br from-gray-900/90 via-gray-900/60 to-gray-800/40 border border-orange-500/30 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 relative z-10">
              
              {/* Ishtiyaq SVG Profile Avatar */}
              <div className="relative shrink-0">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl p-1 bg-gradient-to-tr from-orange-500 to-amber-400 shadow-xl shadow-orange-500/20">
                  <svg
                    viewBox="0 0 120 120"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full rounded-xl bg-gray-950"
                  >
                    <circle cx="60" cy="60" r="60" fill="#0f172a" />
                    <circle cx="60" cy="46" r="22" fill="#ea580c" opacity="0.9" />
                    <circle cx="60" cy="44" r="18" fill="#fdba74" />
                    <path
                      d="M42 36C42 26.0589 50.0589 18 60 18C69.9411 18 78 26.0589 78 36C78 38 77 43 77 43C73 40 68 40 60 40C52 40 47 40 43 43C43 43 42 38 42 36Z"
                      fill="#1e293b"
                    />
                    <path
                      d="M26 102C26 84.3269 40.3269 70 58 70H62C79.6731 70 94 84.3269 94 102V106H26V102Z"
                      fill="#ea580c"
                    />
                    <path
                      d="M36 104C36 90.7452 46.7452 80 60 80C73.2548 80 84 90.7452 84 104H36Z"
                      fill="#1e293b"
                    />
                    <circle cx="53" cy="46" r="2.5" fill="#1e293b" />
                    <circle cx="67" cy="46" r="2.5" fill="#1e293b" />
                    <path d="M56 54C58 56 62 56 64 54" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" />
                    <rect x="42" y="60" width="36" height="6" rx="3" fill="#ea580c" />
                  </svg>
                </div>
                <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-extrabold uppercase shadow-md">
                  Lead
                </span>
              </div>

              {/* Details & Links */}
              <div className="space-y-4 text-center sm:text-left flex-1">
                <div>
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-bold mb-2">
                    <Sparkles className="w-3 h-3 text-orange-400" />
                    <span>{translateText ? translateText("Lead Developer & Contributor") : "Lead Developer & Contributor"}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Ishtiyaq
                  </h2>
                  <p className="text-xs sm:text-sm text-orange-300 font-mono mt-0.5">
                    {translateText ? translateText("Platform Engineer & Contributor") : "Platform Engineer & Contributor"}
                  </p>
                </div>

                <p className="text-gray-300 text-xs sm:text-sm leading-relaxed max-w-xl">
                  {translateText ? translateText("Contributed to architecting the platform, integrating core user experience, responsive mobile interfaces, and digital accessibility for elder admission workflows.") : "Contributed to architecting the platform, integrating core user experience, responsive mobile interfaces, and digital accessibility for elder admission workflows."}
                </p>

                {/* GitHub & LinkedIn Links */}
                <div className="pt-2 flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                  <a
                    href="https://www.linkedin.com/in/ishtiyaq-ansari-36247930a/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 text-xs font-bold transition-all flex items-center space-x-2 shadow-md hover:shadow-blue-500/20 cursor-pointer"
                  >
                    <LinkedinIcon className="w-4 h-4" />
                    <span>{translateText ? translateText("LinkedIn Profile") : "LinkedIn Profile"}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                  </a>

                  <a
                    href="https://github.com/ddj069010-sys?tab=repositories"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 hover:text-white border border-gray-700 text-xs font-bold transition-all flex items-center space-x-2 shadow-md cursor-pointer"
                  >
                    <GithubIcon className="w-4 h-4" />
                    <span>{translateText ? translateText("GitHub Profile") : "GitHub Profile"}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                  </a>
                </div>
              </div>

            </div>
          </div>

          {/* 2. Amit Sharia (Below) */}
          <div className="bg-gradient-to-br from-gray-900/90 via-gray-900/60 to-gray-800/40 border border-blue-500/30 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 relative z-10">
              
              {/* Amit Sharia SVG Profile Avatar */}
              <div className="relative shrink-0">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl p-1 bg-gradient-to-tr from-blue-500 to-cyan-400 shadow-xl shadow-blue-500/20">
                  <svg
                    viewBox="0 0 120 120"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full rounded-xl bg-gray-950"
                  >
                    <circle cx="60" cy="60" r="60" fill="#090d16" />
                    <circle cx="60" cy="46" r="22" fill="#2563eb" opacity="0.9" />
                    <circle cx="60" cy="44" r="18" fill="#93c5fd" />
                    <path
                      d="M40 38C40 26.5 49 18 60 18C71 18 80 26.5 80 38C80 40 79 43 77 43C73 41 68 41 60 41C52 41 47 41 43 43C41 43 40 40 40 38Z"
                      fill="#0f172a"
                    />
                    <path
                      d="M26 102C26 84.3269 40.3269 70 58 70H62C79.6731 70 94 84.3269 94 102V106H26V102Z"
                      fill="#2563eb"
                    />
                    <path
                      d="M36 104C36 90.7452 46.7452 80 60 80C73.2548 80 84 90.7452 84 104H36Z"
                      fill="#0f172a"
                    />
                    <circle cx="53" cy="46" r="2.5" fill="#0f172a" />
                    <circle cx="67" cy="46" r="2.5" fill="#0f172a" />
                    <path d="M56 54C58 56 62 56 64 54" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" />
                    <rect x="44" y="60" width="32" height="6" rx="3" fill="#3b82f6" />
                  </svg>
                </div>
                <span className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold uppercase shadow-md">
                  Core
                </span>
              </div>

              {/* Details & Links */}
              <div className="space-y-4 text-center sm:text-left flex-1">
                <div>
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold mb-2">
                    <Award className="w-3 h-3 text-blue-400" />
                    <span>{translateText ? translateText("Lead Developer & Project Maintainer") : "Lead Developer & Project Maintainer"}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Amit Sharia
                  </h2>
                  <p className="text-xs sm:text-sm text-blue-300 font-mono mt-0.5">
                    {translateText ? translateText("Full-Stack Engineer & Maintainer") : "Full-Stack Engineer & Maintainer"}
                  </p>
                </div>

                <p className="text-gray-300 text-xs sm:text-sm leading-relaxed max-w-xl">
                  {translateText ? translateText("Designed and maintained repository architecture, secure Razorpay integration, automated deployment pipelines, and NGO digital infrastructure.") : "Designed and maintained repository architecture, secure Razorpay integration, automated deployment pipelines, and NGO digital infrastructure."}
                </p>

                {/* GitHub & LinkedIn Links */}
                <div className="pt-2 flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                  <a
                    href="https://in.linkedin.com/in/amit-sharia-45a3882a3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 text-xs font-bold transition-all flex items-center space-x-2 shadow-md hover:shadow-blue-500/20 cursor-pointer"
                  >
                    <LinkedinIcon className="w-4 h-4" />
                    <span>{translateText ? translateText("LinkedIn Profile") : "LinkedIn Profile"}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                  </a>

                  <a
                    href="https://github.com/Amit-Sharia"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 hover:text-white border border-gray-700 text-xs font-bold transition-all flex items-center space-x-2 shadow-md cursor-pointer"
                  >
                    <GithubIcon className="w-4 h-4" />
                    <span>{translateText ? translateText("GitHub Profile") : "GitHub Profile"}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
                  </a>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Small Bottom Devotion Banner */}
        <div className="pt-4 text-center">
          <p className="text-xs text-gray-300 inline-flex items-center space-x-1.5 bg-gray-900/60 px-4 py-2 rounded-full border border-gray-800">
            <span>{translateText ? translateText("Crafted with devotion for the elders of Sant Baba Moni Sahib Vriddh Anand Ashram") : "Crafted with devotion for the elders of Sant Baba Moni Sahib Vriddh Anand Ashram"}</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-current inline" />
          </p>
        </div>

      </div>
    </div>
  );
};

export default CreatorsPage;
