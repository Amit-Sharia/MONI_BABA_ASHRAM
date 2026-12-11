export const servicesData = [
  {
    id: 1,
    titleKey: 'accommodation',
    title: 'Accommodation',
    description: 'Clean, serene, well-ventilated living rooms designed specifically for elderly mobility, safety, and comfort.',
    features: ['Spacious shared & single rooms', 'Elder-friendly non-skid flooring', 'Supportive grab bars & clean bedding'],
    icon: 'Home',
    color: 'from-orange-500 to-amber-500'
  },
  {
    id: 2,
    titleKey: 'food',
    title: 'Food & Nutrition',
    description: 'Freshly prepared, wholesome vegetarian meals cooked daily with attention to dietary restrictions and senior wellness.',
    features: ['Nutritious breakfast, lunch & dinner', 'Diabetic-friendly & low-salt options', 'Herbal teas and fresh fruit'],
    icon: 'Soup',
    color: 'from-amber-500 to-yellow-500'
  },
  {
    id: 3,
    titleKey: 'medical',
    title: 'Medical Support',
    description: 'Routine healthcare checkups, vital signs tracking, medicine assistance, and coordination with local physicians.',
    features: ['Daily blood pressure & vitals check', 'Timely prescription medicine dosage', 'Regular doctor consultations'],
    icon: 'Stethoscope',
    color: 'from-rose-500 to-red-600'
  },
  {
    id: 4,
    titleKey: 'nursing',
    title: 'Nursing & Attendant Care',
    description: 'Dedicated caregivers providing daily physical support, assistance with mobility, and loving care for vulnerable elders.',
    features: ['Mobility & walking assistance', 'Compassionate bedside care', 'Continuous health monitoring'],
    icon: 'HeartHandshake',
    color: 'from-orange-600 to-rose-500'
  },
  {
    id: 5,
    titleKey: 'personal',
    title: 'Personal Care',
    description: 'Dignified assistance with personal hygiene, bathing, dressing, laundry, and grooming for all residents.',
    features: ['Bathing & dressing support', 'Daily fresh laundered clothing', 'Haircuts & grooming sessions'],
    icon: 'UserCheck',
    color: 'from-amber-600 to-orange-500'
  },
  {
    id: 6,
    titleKey: 'recreational',
    title: 'Recreational Activities',
    description: 'Stimulating cultural programs, morning garden walks, devotional music, light yoga, and indoor games to foster joy.',
    features: ['Morning Pranayama & stretching', 'Musical Bhajan & Ghazal evenings', 'Board games & storytelling circles'],
    icon: 'Sun',
    color: 'from-yellow-500 to-amber-600'
  },
  {
    id: 7,
    titleKey: 'companionship',
    title: 'Companionship',
    description: 'A warm, tight-knit ashram family where elders build deep lifelong friendships, share memories, and never feel alone.',
    features: ['Caring community atmosphere', 'Volunteer listening visits', 'Festival & birthday celebrations'],
    icon: 'Smile',
    color: 'from-pink-500 to-rose-500'
  },
  {
    id: 8,
    titleKey: 'environment',
    title: 'Safe Living Environment',
    description: 'A tranquil, peaceful sanctuary surrounded by greenery, secure gates, and continuous compassionate oversight.',
    features: ['Tranquil spiritual campus', 'Clean green garden courtyards', 'Safe & respectful atmosphere'],
    icon: 'ShieldCheck',
    color: 'from-emerald-500 to-teal-600'
  }
];

/* ── Verified Ashram Content & Curated Media Data ───────────────
   Only real, verified data and authentic Ashram photography are used.
   ───────────────────────────────────────────────────────────────── */

export const mockAlbums = [
  {
    id: 1,
    title: 'Ashram Sanctuaries & Hill View Grounds',
    category: 'Campuses',
    date: 'Anandham & Nigdi Campuses',
    coverPhoto: '/ashram-media/hero-hillview.webp',
    description: 'Picturesque surroundings of Anandham Hill View Stay at Kalhat Maval and the peaceful grounds of our Ashram.',
    subPhotos: [
      { id: 101, url: '/ashram-media/hero-hillview.webp', caption: 'Anandham Hill View campus nestled against the Maval mountain peaks' },
      { id: 102, url: '/ashram-media/campus-cottages.webp', caption: 'Comfortable red-roofed cottages and paved courtyard' },
      { id: 103, url: '/ashram-media/campus-entrance.webp', caption: 'Main entrance gate of the ashram campus with mountain view' },
      { id: 104, url: '/ashram-media/ashram-signboard.webp', caption: 'Official Sant Baba Moni Sahib Vriddh Anand Ashram campus signboard' },
      { id: 105, url: '/ashram-media/valley-overview.webp', caption: 'Elevated view over the tranquil green valley and residential cottages' }
    ]
  },
  {
    id: 2,
    title: 'Elder Care & Daily Living',
    category: 'Daily Living',
    date: 'Sanctuary Facilities',
    coverPhoto: '/ashram-media/elder-room.webp',
    description: 'Clean living rooms, assisted accommodations, hygienic communal dining, and caring nursing support.',
    subPhotos: [
      { id: 201, url: '/ashram-media/elder-room.webp', caption: 'Spacious, clean, and dignified elder residential room' },
      { id: 202, url: '/ashram-media/dining-hall.webp', caption: 'Communal dining hall where nutritious vegetarian meals are served' },
      { id: 203, url: '/ashram-media/official-appeal-care.webp', caption: 'Medical care assistance and mobility support for residents' },
      { id: 204, url: '/ashram-media/staircase-ramp.webp', caption: 'Accessible stairways with support handrails for senior safety' }
    ]
  },
  {
    id: 3,
    title: 'Spiritual Serenity & Meditation',
    category: 'Spiritual Life',
    date: 'Sacred Spaces',
    coverPhoto: '/ashram-media/buddha-garden.webp',
    description: 'Daily prayers, tranquil temple mandir, sacred shrines, and meditative open-air courtyards.',
    subPhotos: [
      { id: 301, url: '/ashram-media/buddha-garden.webp', caption: 'Buddha meditation courtyard surrounded by green trees and potted plants' },
      { id: 302, url: '/ashram-media/temple-shrine.webp', caption: 'Sacred ashram mandir shrine under canopy for morning and evening prayers' },
      { id: 303, url: '/ashram-media/shiva-statue.webp', caption: 'Lord Shiva meditative statue in serene garden surroundings' },
      { id: 304, url: '/ashram-media/palm-walkway.webp', caption: 'Palm tree lined paved path for peaceful contemplation and morning walks' }
    ]
  },
  {
    id: 4,
    title: 'Recreation & Community Bonding',
    category: 'Recreation',
    date: 'Ashram Life',
    coverPhoto: '/ashram-media/elders-recreation.webp',
    description: 'Friendly games of carrom, conversations under the garden gazebo, and gentle walks in nature.',
    subPhotos: [
      { id: 401, url: '/ashram-media/elders-recreation.webp', caption: 'Residents happily engaged in carrom games on the veranda' },
      { id: 402, url: '/ashram-media/garden-gazebo.webp', caption: 'Covered outdoor gazebo with comfortable sitting chairs and garden swing' },
      { id: 403, url: '/ashram-media/elder-courtyard.webp', caption: 'Resident elder enjoying an afternoon stroll in the fresh hill air' }
    ]
  },
  {
    id: 5,
    title: 'Historic Milestone: Ghazal Bahaar',
    category: 'Cultural Milestone',
    date: 'Cultural Event',
    coverPhoto: '/ashram-media/ghazal-bahaar-concert.webp',
    description: 'Grand cultural musical concert for humanity featuring maestros Anup Jalota, Ashok Khosla, and Shivani Vaswani.',
    subPhotos: [
      { id: 501, url: '/ashram-media/ghazal-bahaar-concert.webp', caption: 'Official Ghazal Bahaar concert brochure and donation appeal' },
      { id: 502, url: '/ashram-media/official-appeal-care.webp', caption: 'SBMS Vriddh Anand Ashram appeal for humanitarian senior care' }
    ]
  },
  {
    id: 6,
    title: 'Ashram Life — Real Moments',
    category: 'Ashram Life',
    date: 'Recent Events',
    coverPhoto: '/ashram-media/pickimage/ashram-pick-1.jpeg',
    description: 'Authentic moments from daily life, seva, celebrations, and community at SBMS Vriddh Anand Ashram.',
    subPhotos: [
      { id: 601, url: '/ashram-media/pickimage/ashram-pick-1.jpeg', caption: 'Ashram community gathering and elder care moments' },
      { id: 602, url: '/ashram-media/pickimage/ashram-pick-2.jpeg', caption: 'Spiritual blessings and prayer assembly' },
      { id: 603, url: '/ashram-media/pickimage/ashram-pick-3.jpeg', caption: 'Ashram campus grounds and landscape' },
      { id: 604, url: '/ashram-media/pickimage/ashram-pick-4.jpeg', caption: 'Elder residents in daily activities' },
      { id: 605, url: '/ashram-media/pickimage/ashram-pick-5.jpeg', caption: 'Volunteer seva and compassionate care' },
      { id: 606, url: '/ashram-media/pickimage/ashram-pick-6.jpeg', caption: 'Nutritious vegetarian meals served daily' },
      { id: 607, url: '/ashram-media/pickimage/ashram-pick-7.jpeg', caption: 'Cultural celebrations and festive events' },
      { id: 608, url: '/ashram-media/pickimage/ashram-pick-8.jpeg', caption: 'Morning devotion at the ashram temple' },
      { id: 609, url: '/ashram-media/pickimage/ashram-pick-9.jpeg', caption: 'Medical care and wellness for residents' },
      { id: 610, url: '/ashram-media/pickimage/ashram-pick-10.jpeg', caption: 'Garden walks and nature therapy' },
      { id: 611, url: '/ashram-media/pickimage/ashram-pick-11.jpeg', caption: 'Festive events at the ashram' },
      { id: 612, url: '/ashram-media/pickimage/ashram-pick-12.jpeg', caption: 'Community bonding and togetherness' },
      { id: 613, url: '/ashram-media/pickimage/ashram-pick-13.jpeg', caption: 'Ashram infrastructure and facilities' },
      { id: 614, url: '/ashram-media/pickimage/ashram-pick-14.jpeg', caption: 'Elder personal care and assistance' },
      { id: 615, url: '/ashram-media/pickimage/ashram-pick-15.jpeg', caption: 'Recreation and indoor activities' },
      { id: 616, url: '/ashram-media/pickimage/ashram-pick-16.jpeg', caption: 'Elders in harmony and community' },
      { id: 617, url: '/ashram-media/pickimage/ashram-pick-17.jpeg', caption: 'Ashram garden views and greenery' },
      { id: 618, url: '/ashram-media/pickimage/ashram-pick-18.jpeg', caption: 'Cultural programme and events' },
      { id: 619, url: '/ashram-media/pickimage/ashram-pick-19.jpeg', caption: 'Resident life and comfortable living' },
      { id: 620, url: '/ashram-media/pickimage/ashram-pick-20.jpeg', caption: 'Support and compassionate seva' },
      { id: 621, url: '/ashram-media/pickimage/ashram-pick-21.jpeg', caption: 'Ashram dining and nutrition' },
      { id: 622, url: '/ashram-media/pickimage/ashram-pick-22.jpeg', caption: 'Spiritual retreat and meditation' },
      { id: 623, url: '/ashram-media/pickimage/ashram-pick-23.jpeg', caption: 'Elder welfare and healthcare' },
      { id: 624, url: '/ashram-media/pickimage/ashram-pick-24.jpeg', caption: 'Campus life in the morning' },
      { id: 625, url: '/ashram-media/pickimage/ashram-pick-25.jpeg', caption: 'Community prayer circle' },
      { id: 626, url: '/ashram-media/pickimage/ashram-pick-26.jpeg', caption: 'Festival celebration at ashram' },
      { id: 627, url: '/ashram-media/pickimage/ashram-pick-27.jpeg', caption: 'Devoted volunteers at work' },
      { id: 628, url: '/ashram-media/pickimage/ashram-pick-28.jpeg', caption: 'Ashram hill view grounds' },
      { id: 629, url: '/ashram-media/pickimage/ashram-pick-29.jpeg', caption: 'Senior care excellence' },
      { id: 630, url: '/ashram-media/pickimage/ashram-pick-30.jpeg', caption: 'Ashram chapel and sanctuary' },
      { id: 631, url: '/ashram-media/pickimage/ashram-pick-31.jpeg', caption: 'Daily life at the ashram' },
      { id: 632, url: '/ashram-media/pickimage/ashram-pick-32.jpeg', caption: 'Seva and humanitarian work' },
      { id: 633, url: '/ashram-media/pickimage/ashram-pick-33.jpeg', caption: 'Ashram family portrait' }
    ]
  }
];

export const historicalEventsData = [
  {
    id: 'ghazal-bahaar',
    title: 'Ghazal Bahaar — Musical Concert for Humanity',
    category: 'Cultural & Humanitarian Milestone',
    dateLabel: 'Historic Cultural Milestone',
    description: 'A grand live musical concert organized to raise awareness and support for the cause of humanity and elderly succour, featuring revered maestros Anup Jalota, Ashok Khosla, and Shivani Vaswani.',
    artists: ['Anup Jalota', 'Ashok Khosla', 'Shivani Vaswani'],
    purpose: 'Raising support for elderly care and spreading the divine message of compassion.',
    image: '/ashram-media/ghazal-bahaar-concert.webp'
  }
];

export const testimonialsData = [
  {
    id: 1,
    quote: 'In Sant Baba Moni Sahib Vriddh Anand Ashram, I found not just shelter, but loving respect and family after years of feeling forgotten.',
    author: 'Resident Elder',
    role: 'Resident in Ashram Care',
    rating: 5
  },
  {
    id: 2,
    quote: 'Knowing our elderly relative is cared for with clean food, daily medical attention, and dignity brings immense peace of mind to our family.',
    author: 'Family Guardian',
    role: 'Guardian of Resident',
    rating: 5
  },
  {
    id: 3,
    quote: 'Serving these 80+ elderly souls in our ashram is the most fulfilling seva of our lives. The atmosphere is peaceful, dignified, and sacred.',
    author: 'Ashram Caregiver',
    role: 'Sevak & Staff Attendant',
    rating: 5
  }
];

export const foundersData = [
  {
    id: 'ashok-khosla',
    name: 'Dr. Ashok Khosla',
    role: 'Chairman & Founder Trustee | Global Sustainability Pioneer',
    image: '/ashram-media/founder-ashok-khosla.jpg',
    wikipedia: 'https://en.wikipedia.org/wiki/Ashok_Khosla',
    quote: 'True sustainability is about human dignity, compassion for every living being, and living in harmonious balance with nature.',
    bio: 'Dr. Ashok Khosla is an internationally acclaimed Indian environmentalist and pioneer in sustainable development. He earned his PhD in experimental physics from Harvard University and an M.A. in Natural Sciences from Cambridge University. In 1972, he established the Office of Environmental Planning and Coordination (OEPC) for the Government of India, serving as the nation\'s first director of environment under Prime Minister Indira Gandhi. He later served as Director of INFOTERRA at the United Nations Environment Programme (UNEP) and in 1983 founded Development Alternatives (DA) to pioneer eco-technologies and sustainable livelihoods across India. Dr. Khosla served as President of the International Union for Conservation of Nature (IUCN, 2008–2012), President of the Club of Rome (2005–2012), and Co-Chair of the UNEP International Resource Panel. His global leadership has been honoured with the UN Sasakawa Environment Prize, the Zayed International Prize, the WWF Duke of Edinburgh Medal, and the Order of the British Empire (OBE).',
    credentials: [
      'PhD in Experimental Physics (Harvard University)',
      'Former President, International Union for Conservation of Nature (IUCN)',
      'Former President, Club of Rome (2005–2012)',
      'Founder, Development Alternatives (1983)',
      'UN Sasakawa Environment Prize & Zayed International Prize Laureate',
      'Officer of the Order of the British Empire (OBE)'
    ]
  }
];

export const creatorsData = [
  {
    name: 'Ishtiyaq',
    role: 'Platform Engineer & Contributor',
    github: 'https://github.com/ddj069010-sys?tab=repositories',
    linkedin: 'https://www.linkedin.com/in/ishtiyaq-ansari-36247930a/',
    bio: 'Contributed to architecting the platform, integrating core user experience, responsive mobile interfaces, and digital accessibility for elder admission workflows.'
  },
  {
    name: 'Amit Sharia',
    role: 'Lead Full-Stack Engineer & Project Maintainer',
    github: 'https://github.com/Amit-Sharia',
    linkedin: 'https://in.linkedin.com/in/amit-sharia-45a3882a3',
    bio: 'Designed and maintained repository architecture, secure Razorpay integration, automated deployment pipelines, and NGO digital infrastructure.'
  }
];

export const galleryData = mockAlbums;
