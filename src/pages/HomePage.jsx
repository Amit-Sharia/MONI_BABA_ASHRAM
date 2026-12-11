import React, { useState, useEffect } from 'react';
import { reviewsApi } from '../api/client';
import { Link } from 'react-router-dom';
import { Hero } from '../components/sections/Hero';
import { KindnessTicker } from '../components/common/KindnessTicker';
import { Stats } from '../components/sections/Stats';
import { ServicesGrid } from '../components/sections/ServicesGrid';
import { Heart, Quote, Star, Users, MapPin, Phone, ArrowRight, Music, Images, Calendar, Sparkles, MessageSquare, X, Send, CheckCircle2 } from 'lucide-react';
import { testimonialsData, galleryData, historicalEventsData } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import { useSEO } from '../hooks/useSEO';
import FadeInWhenVisible from '../components/common/FadeInWhenVisible';
import { StorySpotlight } from '../components/sections/StorySpotlight';
import { FundraisingSpotlight } from '../components/sections/FundraisingSpotlight';
import { AshramVideoTour } from '../components/sections/AshramVideoTour';
import { RealCampusesSection } from '../components/sections/RealCampusesSection';
import { AshramPhotoStrip } from '../components/common/AshramImageShowcase';

export const HomePage = ({ showToast }) => {
  const { t, getHistoricalEvents, getTestimonials, translateText } = useLanguage();
  useSEO(
    'Sant Baba Moni Sahib Vriddh Anand Ashram (SBMS) | Akurdi, Pune',
    'Providing care, support and a dignified living environment for 80+ elderly people in need since 2005 in Akurdi, Pune. Currently constructing a Third Old Age Home at Lonavala.'
  );

  // Take top 4 preview albums
  const previewAlbums = galleryData.slice(0, 4);
  const historicalEvents = getHistoricalEvents();
  const ghazalEvent = historicalEvents[0] || historicalEventsData[0];
  const testimonials = getTestimonials();
  const [reviewsList, setReviewsList] = useState([]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newReview, setNewReview] = useState({ name: '', relationship: 'Visitor & Well-wisher', rating: 5, comment: '' });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    reviewsApi.getApproved()
      .then(res => {
        if (res && res.reviews && res.reviews.length > 0) {
          setReviewsList(res.reviews);
        } else {
          setReviewsList(testimonials.map(t => ({
            id: t.id,
            name: t.author,
            relationship: t.role,
            rating: t.rating,
            comment: t.quote
          })));
        }
      })
      .catch(() => {
        setReviewsList(testimonials.map(t => ({
          id: t.id,
          name: t.author,
          relationship: t.role,
          rating: t.rating,
          comment: t.quote
        })));
      });
  }, []);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.comment.trim()) return;
    setIsSubmittingReview(true);
    try {
      await reviewsApi.submit(newReview);
      showToast?.('Thank you! Your reflection has been received and will appear after administrator approval.', 'success');
      setShowReviewModal(false);
      setNewReview({ name: '', relationship: 'Visitor & Well-wisher', rating: 5, comment: '' });
    } catch (err) {
      showToast?.(err.message || 'Error submitting reflection', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };


  return (
    <div className="space-y-0">
      {/* 1. Hero Section */}
      <Hero />

      {/* Live Kindness Wall & Seva Marquee */}
      <KindnessTicker />

      {/* 2. Impact Statistics */}
      <FadeInWhenVisible><Stats /></FadeInWhenVisible>

      {/* 3. Care & Facilities (8 Cards) */}
      <FadeInWhenVisible><ServicesGrid /></FadeInWhenVisible>

      {/* 4. Lonavala Expansion Spotlight */}
      <FadeInWhenVisible><RealCampusesSection /></FadeInWhenVisible>
      <FadeInWhenVisible><AshramVideoTour /></FadeInWhenVisible>
      <FadeInWhenVisible><FundraisingSpotlight /></FadeInWhenVisible>

      {/* 5. Real Ashram Moments — Infinite Photo Strip */}
      <section className="py-12 bg-cream border-t border-b border-orange-100/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold uppercase tracking-wider inline-block border border-orange-200">
                Real Ashram Moments
              </span>
              <p className="text-gray-500 text-xs mt-1.5">Hover to pause — 33 authentic photos from our ashram life</p>
            </div>
            <Link to="/gallery" className="text-orange-600 hover:text-orange-800 text-xs font-bold underline underline-offset-4 decoration-orange-300 flex items-center space-x-1 shrink-0">
              <span>View Full Gallery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <AshramPhotoStrip />
        </div>
      </section>

      {/* 6. Historical Milestone: Ghazal Bahaar Musical Concert */}
      {ghazalEvent && (
        <FadeInWhenVisible>
          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-gradient-to-br from-amber-50 via-orange-50/50 to-white rounded-3xl p-8 sm:p-12 border border-orange-200/80 shadow-lg grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
                    <Music className="w-3.5 h-3.5 text-amber-700" />
                    <span>{t("eventsPage.ghazalBadge", "Historical Cultural Milestone")}</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-serif-display">
                    {ghazalEvent.title}
                  </h3>
                  <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
                    {ghazalEvent.description}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {ghazalEvent.artists.map((artist, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-full bg-white text-orange-800 text-xs font-bold border border-orange-200 shadow-sm"
                      >
                        ♪ {artist}
                      </span>
                    ))}
                  </div>
                  <div className="pt-2">
                    <Link
                      to="/events"
                      className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
                    >
                      <span>{t("eventsPage", "regularSchedule") || "Read Event History & Activities"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <div className="relative rounded-2xl overflow-hidden shadow-md border-2 border-white">
                    <img loading="lazy" decoding="async"
                      src={ghazalEvent.image}
                      alt={ghazalEvent.title}
                      className="w-full h-56 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-900/70 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 text-white text-xs font-bold">
                      {t("homeCta", "concertBadge") || "Musical Concert for the Cause of Humanity"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </FadeInWhenVisible>
      )}

      {/* 7. Heartfelt Stories & Community Reflections */}
      <section className="py-20 bg-sage-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-12 gap-4">
            <div className="text-center sm:text-left space-y-2">
              <span className="px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase">
                {t("homeReviews", "badge") || "Community Reflections"}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 font-serif-display">
                {t("homeReviews", "title") || "Voices of Joy & Gratitude"}
              </h2>
              <p className="text-gray-600 text-xs sm:text-sm">
                {t("homeReviews", "desc") || "Authentic reflections from our visitors, volunteer sevaks, and resident family members."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowReviewModal(true)}
              className="px-5 py-2.5 bg-orange-700 hover:bg-orange-800 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition-all flex items-center space-x-2 cursor-pointer shrink-0"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{t("homeReviews", "offerBtn") || "Offer a Reflection"}</span>
            </button>
          </div>

          {/* Modal for Submitting Review */}
          {showReviewModal && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-gray-100 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900 text-base font-serif-display flex items-center space-x-2">
                    <MessageSquare className="w-5 h-5 text-orange-600" />
                    <span>{t("homeReviews", "modalTitle") || "Share Your Ashram Experience"}</span>
                  </h3>
                  <button 
                    type="button" 
                    onClick={() => setShowReviewModal(false)}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-xs text-gray-500">
                  {t("homeReviews", "modalSub") || "Your heartfelt reflections inspire our caregiving family. All submissions are moderated by the trust before appearing publicly."}
                </p>

                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t("homeReviews", "fullName") || "Your Full Name *"}</label>
                    <input
                      type="text"
                      required
                      value={newReview.name}
                      onChange={e => setNewReview({ ...newReview, name: e.target.value })}
                      placeholder="e.g. Ramesh Kulkarni"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-orange-500 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">{t("homeReviews", "relationship") || "Your Relationship"}</label>
                      <select
                        value={newReview.relationship}
                        onChange={e => setNewReview({ ...newReview, relationship: e.target.value })}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      >
                        <option value="Visitor & Well-wisher">{t("homeReviews", "relVisitor") || "Visitor & Well-wisher"}</option>
                        <option value="Volunteer Seva">{t("homeReviews", "relVolunteer") || "Volunteer Seva"}</option>
                        <option value="Family Member">{t("homeReviews", "relFamily") || "Family Member"}</option>
                        <option value="Donor & Patron">{t("homeReviews", "relDonor") || "Donor & Patron"}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">{t("homeReviews", "rating") || "Rating"}</label>
                      <select
                        value={newReview.rating}
                        onChange={e => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-xs outline-none focus:border-orange-500 bg-white"
                      >
                        <option value="5">★★★★★ (5 / 5)</option>
                        <option value="4">★★★★☆ (4 / 5)</option>
                        <option value="3">★★★☆☆ (3 / 5)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">{t("homeReviews", "reflectionLabel") || "Your Reflection / Message *"}</label>
                    <textarea
                      rows={4}
                      required
                      value={newReview.comment}
                      onChange={e => setNewReview({ ...newReview, comment: e.target.value })}
                      placeholder={t("homeReviews", "reflectionPlaceholder") || "Describe the peaceful atmosphere, elder care, meals, or companionship you witnessed at the ashram..."}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-orange-500 bg-white"
                    />
                  </div>

                  <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(false)}
                      className="px-4 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                    >
                      {t("homeReviews", "cancel") || "Cancel"}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="px-5 py-2.5 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700 disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingReview ? (t('homeReviews', 'submitting') || 'Submitting...') : (t('homeReviews', 'submitReflection') || 'Submit Reflection')}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Reviews Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {reviewsList.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-8 rounded-3xl bg-gradient-to-b from-orange-50/40 to-white border border-orange-100/80 shadow-md flex flex-col justify-between"
              >
                <div>
                  <Quote className="w-10 h-10 text-orange-400 opacity-60 mb-4" />
                  <p className="text-gray-700 italic text-sm leading-relaxed mb-6">
                    "{translateText ? translateText(item.comment || item.quote) : (item.comment || item.quote)}"
                  </p>
                </div>
                <div className="pt-4 border-t border-orange-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">{item.name || item.author}</h3>
                    <p className="text-xs text-orange-600 font-medium">{translateText ? translateText(item.relationship || item.role) : (item.relationship || item.role)}</p>
                  </div>
                  <div className="flex text-amber-400">
                    {[...Array(item.rating || 5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Story Spotlight */}
      <StorySpotlight />

      {/* Volunteer CTA Section */}
      <FadeInWhenVisible>
        <section className="py-16 bg-gradient-to-br from-amber-50 via-orange-50/40 to-white border-t border-orange-100/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white p-8 sm:p-12 rounded-3xl border border-orange-200/80 shadow-lg">
              <div className="lg:col-span-8 space-y-4">
                <span className="px-3.5 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider inline-flex items-center space-x-1.5">
                  <Users className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t("volunteerBanner", "badge") || "Join Hands in Seva"}</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 font-serif-display">
                  {t("volunteerBanner", "title") || "Volunteer With Us & Bring Joy to Our Elders"}
                </h2>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                  {t("volunteerBanner", "desc") || "Whether you are a student seeking meaningful community engagement, a working professional giving back on weekends, or a compassionate well-wisher, your time and loving conversations brighten our elders lives."}
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <Link
                    to="/volunteer"
                    className="px-6 py-3.5 bg-orange-700 hover:bg-orange-800 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>{t("volunteerBanner", "exploreBtn") || "Explore Volunteer Opportunities"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="tel:7745070544"
                    className="px-6 py-3.5 bg-orange-50 hover:bg-orange-100 text-orange-800 font-bold text-sm rounded-2xl border border-orange-200 transition-all flex items-center space-x-2"
                  >
                    <Phone className="w-4 h-4 text-orange-600" />
                    <span>{t("volunteerBanner", "callBtn") || "Call Coordinator: 7745070544"}</span>
                  </a>
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className="relative rounded-2xl overflow-hidden shadow-md">
                  <img
                    src="/ashram-media/garden-gazebo.webp"
                    alt="Volunteers sharing joyful moments with elderly residents"
                    className="w-full h-64 object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent" />
                  <span className="absolute bottom-3 left-3 right-3 text-white text-xs font-bold drop-shadow">
                    {t("volunteerBanner", "photoCaption") || "Student, Event & Community Seva at Akurdi, Pune"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </FadeInWhenVisible>

      {/* 9. Contact & Location Quick Snapshot */}
      <section className="py-14 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gray-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center lg:text-left">
              <span className="px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 border border-orange-400/30 text-xs font-bold uppercase inline-flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t('homeCta', 'visitBadge') || 'Two Verified Real Locations'}</span>
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold font-serif-display">
                {t('homeCta', 'visitTitle') || 'Visit Our Ashrams & Hill Sanctuary'}
              </h3>
              <p className="text-gray-300 text-xs sm:text-sm max-w-xl leading-relaxed">
                {t('homeCta', 'visitDesc') || 'Anandham Hill View Stay (Kalhat, Maval • VJ77+WFF) & Moni Sahib Vridh Anand Ashram (Nigdi, Pimpri-Chinchwad • JQW7+8H8).'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0 justify-center">
              <a
                href="tel:7745070544"
                className="px-6 py-3.5 bg-orange-700 hover:bg-orange-800 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center space-x-2"
              >
                <Phone className="w-4 h-4" />
                <span>{t('homeCta', 'callBtn') || 'Call: 7745070544'}</span>
              </a>
              <Link
                to="/locations"
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-2xl border border-white/20 transition-all flex items-center space-x-2"
              >
                <span>{t('homeCta', 'mapBtn') || 'Interactive Map & Directions'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Donation CTA Banner */}
      <FadeInWhenVisible>
        <section className="py-16 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-600 text-white relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 text-center space-y-6 relative z-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold font-serif-display">
              {t('homeCta', 'helpTitle') || 'Help Us Give Seniors the Dignity They Deserve'}
            </h2>
            <p className="text-orange-100 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              {t('homeCta', 'helpDesc') || 'Since 2005, your kind contributions provide nutritious meals, essential medicines, and a peaceful sanctuary for 80+ elderly souls.'}
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link
                to="/admission"
                className="px-8 py-4 bg-white/15 hover:bg-white/25 text-white font-bold rounded-2xl border-2 border-white/30 hover:border-white/60 shadow-xl transition-all flex items-center space-x-2 text-base cursor-pointer backdrop-blur-sm"
              >
                <Users className="w-5 h-5" />
                <span>{t('homeCta', 'admitBtn') || 'Admit an Elder'}</span>
              </Link>
              <Link
                to="/donate"
                className="px-8 py-4 bg-white text-orange-700 hover:bg-orange-50 font-bold rounded-2xl shadow-xl transition-all flex items-center space-x-2 text-base cursor-pointer"
              >
                <Heart className="w-5 h-5 fill-current text-rose-500" />
                <span>{t('homeCta', 'donateBtn') || 'Donate to Support Elder Care'}</span>
              </Link>
            </div>
          </div>
        </section>
      </FadeInWhenVisible>
    </div>
  );
};

export default HomePage;
