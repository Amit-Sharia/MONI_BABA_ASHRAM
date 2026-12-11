import React, { useState, useEffect } from 'react';
import { eventsApi } from '../api/client.js';
import { Link } from 'react-router-dom';
import { 
  Calendar, Music, Heart, Users, Sparkles, MapPin, 
  Clock, ArrowRight, CheckCircle2, ChevronRight, Images, Sun, Bell, BellRing
} from 'lucide-react';
import AshramEventCalendar from '../components/events/AshramEventCalendar';
import { historicalEventsData } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';

const iconMap = {
  Sun,
  Music,
  Heart,
  Sparkles
};

export const EventsPage = () => {
  const { t, getHistoricalEvents, getActivities, getActivityTabs, translateText } = useLanguage();
  const regularActivities = getActivities();
  const activityTabs = getActivityTabs();
  useSEO(
    'Events & Activities — Sant Baba Moni Sahib Vriddh Anand Ashram',
    'Cultural programs, elder activities, and historic events like Ghazal Bahaar at SBMS Vriddh Anand Ashram, Akurdi, Pune.'
  );

  const [activeTab, setActiveTab] = useState('all');
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [notifMessage, setNotifMessage] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted' && localStorage.getItem('va_events_notifications') === 'true') {
        setNotificationsEnabled(true);
      }
    }
  }, []);

  const handleToggleNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert('Browser notifications are not supported on this browser.');
      return;
    }

    if (Notification.permission === 'denied') {
      alert('Notifications are currently blocked in your browser settings. Please click the padlock / tune icon in your browser address bar and toggle Notifications to "Allow" to receive Ashram event alerts.');
      return;
    }

    setSubscribing(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        localStorage.setItem('va_events_notifications', 'true');
        setNotificationsEnabled(true);
        setNotifMessage('Event alerts enabled! You will be notified on this device.');

        // Dispatch test confirmation notification on mobile or laptop
        try {
          new Notification('🔔 Sant Baba Moni Sahib Vriddhanand Ashram', {
            body: 'Event notifications activated! You will receive gentle reminders for upcoming Satsangs, Bhajan Sandhyas, and festivals.',
            icon: '/favicon.ico',
            badge: '/favicon.ico'
          });
        } catch (e) {}

        const clientId = localStorage.getItem('va_client_id') || ('client_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
        localStorage.setItem('va_client_id', clientId);
        await eventsApi.subscribeNotifications(clientId).catch(() => {});
      } else {
        localStorage.setItem('va_events_notifications', 'false');
        setNotificationsEnabled(false);
      }
    } catch (err) {
      console.error('Notification permission error:', err);
    } finally {
      setSubscribing(false);
    }
  };



  const filteredActivities = activeTab === 'all' 
    ? regularActivities 
    : regularActivities.filter(a => a.category === activeTab);

  const historicalEvents = getHistoricalEvents();
  const ghazalEvent = historicalEvents[0] || historicalEventsData[0];

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 text-orange-600" />
            <span>{t("eventsPage.badge", "Community, Culture & Life")}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 leading-tight font-serif-display">
            {t("eventsPage.title", "Events & Activities")}
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            {t("eventsPage.subtitle", "From daily wellness rituals and devotional music to landmark fundraising initiatives, explore life and celebrations at Sant Baba Moni Sahib Vriddh Anand Ashram.")}
          </p>
        </div>

        {/* Event Notification & Reminder Card for Laptop and Mobile */}
        <div className="rounded-3xl bg-gradient-to-r from-orange-600 via-amber-600 to-amber-700 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none">
            <Bell className="w-56 h-56 text-white" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider backdrop-blur-xs">
                <BellRing className="w-3.5 h-3.5 animate-bounce" />
                <span>{translateText ? translateText('Device Notifications (Mobile & Laptop)') : 'Device Notifications (Mobile & Laptop)'}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-serif-display">
                {translateText ? translateText('Never Miss an Ashram Event, Satsang or Festival') : 'Never Miss an Ashram Event, Satsang or Festival'}
              </h2>
              <p className="text-xs sm:text-sm text-orange-100 max-w-2xl leading-relaxed">
                {translateText ? translateText('Turn on gentle device notifications on your phone or laptop to stay informed before upcoming cultural programs, Bhajan Sandhyas, healthcare camps, and auspicious celebrations.') : 'Turn on gentle device notifications on your phone or laptop to stay informed before upcoming cultural programs, Bhajan Sandhyas, healthcare camps, and auspicious celebrations.'}
              </p>
              {notifMessage && (
                <p className="text-xs text-amber-200 font-bold animate-in fade-in">
                  ✓ {notifMessage}
                </p>
              )}
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={handleToggleNotifications}
                disabled={subscribing}
                className={`px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-extrabold shadow-lg transition-all flex items-center space-x-2 cursor-pointer active:scale-95 ${
                  notificationsEnabled
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white border border-emerald-400'
                    : 'bg-white hover:bg-orange-50 text-orange-700 hover:text-orange-800 border border-white'
                }`}
              >
                {notificationsEnabled ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>{translateText ? translateText('Event Notifications Active') : '✓ Event Notifications Active'}</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4 text-orange-600 animate-pulse" />
                    <span>{subscribing ? (translateText ? translateText('Activating...') : 'Activating...') : (translateText ? translateText('Turn On Event Notifications') : 'Turn On Event Notifications')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Historical Event Spotlight: Ghazal Bahaar */}
        {ghazalEvent && (
          <FadeInWhenVisible>
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-amber-950 via-gray-900 to-stone-900 text-white p-8 sm:p-12 shadow-2xl border border-amber-900/40">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
                    <Music className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t("eventsPage.ghazalBadge", "Historic Cultural Milestone")}</span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight font-serif-display text-white">
                    {ghazalEvent.title}
                  </h2>

                  <p className="text-gray-200 text-sm sm:text-base leading-relaxed max-w-2xl">
                    {ghazalEvent.description}
                  </p>

                  <div className="space-y-2 pt-2">
                    <span className="text-xs text-amber-300 font-bold uppercase tracking-wider block">Featured Renowned Maestros:</span>
                    <div className="flex flex-wrap gap-2.5">
                      {ghazalEvent.artists.map((artist, aIdx) => (
                        <span
                          key={aIdx}
                          className="px-4 py-1.5 rounded-full bg-white/15 border border-white/20 text-white font-bold text-xs sm:text-sm backdrop-blur-sm"
                        >
                          ♪ {artist}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-gray-300 italic pt-1">
                    "{ghazalEvent.purpose}"
                  </p>

                  <div className="pt-2">
                    <Link
                      to="/gallery"
                      className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs sm:text-sm font-bold shadow-lg transition-all cursor-pointer"
                    >
                      <Images className="w-4 h-4" />
                      <span>{t("eventsPage.galleryLink", "Explore Cultural Event Photo Albums")}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <div className="relative rounded-2xl overflow-hidden border-2 border-amber-400/30 shadow-xl">
                    <img loading="lazy" decoding="async"
                      src={ghazalEvent.image}
                      alt={ghazalEvent.title}
                      className="w-full h-64 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-xs text-amber-200 font-semibold">
                      {t("eventsPage.imageCaption", "Musical concert organized for elder care and humanity")}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FadeInWhenVisible>
        )}

        {/* Regular Activities & Programs */}
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">{t("activitySection", "dailyRhythms") || "Daily Rhythms"}</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
                {t("activitySection", "title") || "Elder Activities & Cultural Initiatives"}
              </h2>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {activityTabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-orange-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredActivities.map((act) => {
              const Icon = typeof act.icon === 'string' ? (iconMap[act.icon] || Sparkles) : (act.icon || Sparkles);
              return (
                <FadeInWhenVisible key={act.id} delay={act.id * 0.05}>
                  <div className="bg-white rounded-3xl p-6 sm:p-7 border border-orange-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-r ${act.color} text-white flex items-center justify-center shadow-md`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-[11px] font-bold">
                          {act.categoryLabel}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 font-serif-display">{act.title}</h3>
                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{act.desc}</p>
                    </div>

                    <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-500">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span className="font-semibold text-gray-700">{act.time}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span>{act.location}</span>
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <a
                          href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(act.title + ' - SBMS Vriddhanand Ashram')}&details=${encodeURIComponent(act.desc + ' | Sant Baba Moni Sahib Vriddh Anand Ashram')}&location=${encodeURIComponent(act.location || 'Akurdi, Pune')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-[11px] font-bold transition-all"
                        >
                          <Calendar className="w-3.5 h-3.5 text-orange-600" />
                          <span>Add to Calendar</span>
                        </a>
                        <button
                          onClick={() => {
                            if (!notificationsEnabled) {
                              handleToggleNotifications();
                            } else {
                              try {
                                new Notification(`🔔 Reminder: ${act.title}`, {
                                  body: `${act.desc}\nTime: ${act.time}\nLocation: ${act.location}`,
                                  icon: '/favicon.ico'
                                });
                                alert(`Reminder notification sent for "${act.title}"!`);
                              } catch (e) {}
                            }
                          }}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 text-[11px] font-bold transition-all cursor-pointer"
                        >
                          <Bell className="w-3.5 h-3.5 text-amber-500" />
                          <span>Set Reminder</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </FadeInWhenVisible>
              );
            })}
          </div>
        </div>

        {/* Interactive Event Schedule & RSVP Calendar */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider">
              {t("activitySection", "calendarBadge") || "Calendar & Schedule"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
              {t("activitySection", "calendarTitle") || "Upcoming Schedule & Ashram Visits"}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              {t("activitySection", "calendarDesc") || "Plan your visit or volunteer interaction during our scheduled community sessions."}
            </p>
          </div>

          <div className="bg-white rounded-3xl overflow-hidden border border-orange-100 shadow-md p-4 sm:p-6">
            <AshramEventCalendar />
          </div>
        </div>

      </div>
    </div>
  );
};

export default EventsPage;
