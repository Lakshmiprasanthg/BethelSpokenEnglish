// ===== INTRO SPLASH SCREEN — CINEMATIC CURTAIN REVEAL =====
(function () {
  const overlay  = document.getElementById('introOverlay');
  const titleEl  = document.getElementById('introTitle');
  if (!overlay || !titleEl) return;

  // Lock scroll
  document.body.style.overflow = 'hidden';

  // Build letter-by-letter spans for the title
  const TEXT = 'Bethel Spoken English Institute';
  TEXT.split('').forEach((ch, i) => {
    const span = document.createElement('span');
    span.classList.add('intro-letter');
    if (ch === ' ') { span.classList.add('space'); span.textContent = '\u00a0'; }
    else { span.textContent = ch; }
    // Letters animate after curtains open (0.65s) + stagger
    span.style.animationDelay = (0.72 + i * 0.042) + 's';
    titleEl.appendChild(span);
  });

  // Step 1 — after brief pause, open curtains + reveal stage
  setTimeout(() => {
    overlay.classList.add('reveal');
  }, 520);

  // Step 2 — exit entire overlay
  setTimeout(() => {
    overlay.classList.add('exit');
    setTimeout(() => {
      overlay.classList.add('hidden');
      document.body.style.overflow = '';
    }, 600);
  }, 3100);
})();

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
const navLinks = document.getElementById('navLinks');
const hamburger = document.getElementById('hamburger');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

// Close menu on link click
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ===== ACTIVE NAV LINK =====
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY + 100;
  sections.forEach(sec => {
    const top = sec.offsetTop, h = sec.offsetHeight, id = sec.getAttribute('id');
    if (scrollY >= top && scrollY < top + h) {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      const active = document.querySelector(`.nav-link[href="#${id}"]`);
      if (active) active.classList.add('active');
    }
  });
});

// ===== SCROLL ANIMATIONS =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.course-card, .why-card, .slide, .contact-card, .feature-item, .camp-info-item, .social-contact-card').forEach(el => {
  el.classList.add('fade-up');
  observer.observe(el);
});

// ===== CONTACT FORM =====
document.addEventListener('DOMContentLoaded', function () {
const form = document.getElementById('contactForm');
if (!form) return;
const courseMailTemplates = {
  'Spoken English': {
    subject: 'Spoken English course enquiry',
    intro: 'I am interested in the Spoken English course and would like to know more about the batch timings, fees, and joining process.'
  },
  'Basic Grammar': {
    subject: 'Basic Grammar course enquiry',
    intro: 'I am interested in the Basic Grammar course and would like to know more about the syllabus, duration, and admission details.'
  },
  'Advanced Grammar': {
    subject: 'Advanced Grammar course enquiry',
    intro: 'I am interested in the Advanced Grammar course and would like to know more about the syllabus, duration, and admission details.'
  },
  'Summer English Camp': {
    subject: 'Summer English Camp enquiry',
    intro: 'I am interested in the Summer English Camp and would like to know more about the schedule, activities, and registration process.'
  },
  '90 Days Program': {
    subject: '90 Days Program enquiry',
    intro: 'I am interested in the 90 Days Program and would like to know more about the schedule, structure, and admission process.'
  }
};

// --- Success banner helper ---
function showFormSuccess(courseName) {
  // Remove any existing banner
  const existing = document.getElementById('formSuccessBanner');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'formSuccessBanner';
  banner.innerHTML = `
    <span class="fsb-icon">✅</span>
    <div class="fsb-text">
      <strong>Mail draft opened!</strong>
      <span>Your enquiry about <em>${courseName}</em> is ready to send in your mail app.</span>
    </div>
    <button class="fsb-close" aria-label="Dismiss">✕</button>
  `;
  banner.querySelector('.fsb-close').addEventListener('click', () => banner.remove());
  form.parentElement.insertBefore(banner, form);

  // Auto-dismiss after 6 seconds
  setTimeout(() => { if (banner.parentElement) banner.remove(); }, 6000);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name    = document.getElementById('name').value.trim();
  const phone   = document.getElementById('phone').value.trim();
  const email   = document.getElementById('email').value.trim();
  const course  = document.getElementById('course').value;
  const message = document.getElementById('message').value.trim();

  if (!name || !phone || !email || !course) {
    // Shake invalid empty fields
    ['name','phone','email','course'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.value.trim()) {
        el.classList.add('field-error');
        setTimeout(() => el.classList.remove('field-error'), 700);
      }
    });
    return;
  }

  const recipient = 'bethelspokenenglishinstitute@gmail.com';
  const template  = courseMailTemplates[course] || {
    subject: `${course} course enquiry`,
    intro:   `I am interested in the ${course} course and would like to know more.`
  };

  const subject = template.subject;
  const body = [
    template.intro,
    '',
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Course: ${course}`,
    '',
    'Message:',
    message || 'No additional message provided.'
  ].join('\n');

  const composeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipient)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailtoUrl  = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const btn = form.querySelector('button[type="submit"]');

  // Show loading state immediately (still within user gesture)
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-spinner"></span> Opening Mail Draft…';

  // Open Gmail compose — NO third argument so the browser treats it as a
  // normal target="_blank" link (third arg triggers popup blockers)
  const draftWindow = window.open(composeUrl, '_blank');

  if (!draftWindow) {
    // Popup was blocked — silently fall back to mailto via hidden anchor
    // (avoids navigating away from the page)
    const a = document.createElement('a');
    a.href = mailtoUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // Show success feedback
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = '✅ Draft Opened!';
    showFormSuccess(course);
    form.reset();

    setTimeout(() => {
      btn.textContent = 'Send Message';
    }, 3000);
  }, 900);
});
}); // end DOMContentLoaded

// Video section removed — placeholder handler cleaned up

// ===== FLOATING CTA GROUP HIDE ON TOP =====
const floatingCtaGroup = document.getElementById('floatingCtaGroup');
const floatingCta = document.getElementById('floatingCta');
const floatingWa = document.getElementById('floatingWa');

function updateFloating() {
  const visible = window.scrollY > 300;
  if (floatingCtaGroup) {
    floatingCtaGroup.style.opacity = visible ? '1' : '0';
    floatingCtaGroup.style.pointerEvents = visible ? 'all' : 'none';
  }
}
window.addEventListener('scroll', updateFloating);
if (floatingCtaGroup) {
  floatingCtaGroup.style.opacity = '0';
  floatingCtaGroup.style.transition = 'opacity 0.35s ease';
}

// ===== GALLERY SLIDER =====
const gallerySlider = document.getElementById('gallerySlider');
if (gallerySlider) {
  const track = gallerySlider.querySelector('.slider-track');
  const slides = Array.from(gallerySlider.querySelectorAll('.slide'));
  const prevBtn = gallerySlider.querySelector('.slider-prev');
  const nextBtn = gallerySlider.querySelector('.slider-next');
  const dotsContainer = document.getElementById('sliderDots');
  let current = 0;
  let autoplayInterval = null;

  // Create dots
  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.classList.add('slider-dot');
    dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    dot.addEventListener('click', () => { goTo(i); resetAutoplay(); });
    if (dotsContainer) dotsContainer.appendChild(dot);
    return dot;
  });

  function updateDots() {
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function goTo(index) {
    current = index;
    track.style.transform = 'translateX(' + (-current * 100) + '%)';
    updateDots();
  }

  function next() { goTo((current + 1) % slides.length); }
  function prev() { goTo((current - 1 + slides.length) % slides.length); }

  nextBtn && nextBtn.addEventListener('click', () => { next(); resetAutoplay(); });
  prevBtn && prevBtn.addEventListener('click', () => { prev(); resetAutoplay(); });

  function startAutoplay() {
    stopAutoplay();
    autoplayInterval = setInterval(next, 3500);
  }
  function stopAutoplay() { if (autoplayInterval) clearInterval(autoplayInterval); }
  function resetAutoplay() { stopAutoplay(); startAutoplay(); }

  gallerySlider.addEventListener('mouseenter', stopAutoplay);
  gallerySlider.addEventListener('mouseleave', startAutoplay);

  slides.forEach(slide => { slide.style.width = '100%'; });
  goTo(0);
  startAutoplay();

  // Touch/swipe support for gallery
  let touchStartX = 0;
  gallerySlider.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  gallerySlider.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) { diff > 0 ? next() : prev(); resetAutoplay(); }
  }, { passive: true });
}

// ===== REVIEW CAROUSEL =====
const reviewCarousel = document.querySelector('.rev-slider-container');
if (reviewCarousel) {
  const viewport = document.getElementById('revViewport');
  const track = document.getElementById('revTrack');
  const cards = Array.from(track ? track.querySelectorAll('.rev-card') : []);
  const prevBtn = document.getElementById('revPrev');
  const nextBtn = document.getElementById('revNext');
  const dotsContainer = document.getElementById('revDots');
  let current = 0;
  let visibleCount = 3;
  let maxPage = 0;
  let autoplayInterval = null;
  let dots = [];

  function getVisibleCount() {
    if (window.innerWidth <= 600) return 1;
    if (window.innerWidth <= 900) return 2;
    return 3;
  }

  function getStepSize() {
    if (!cards.length) return 0;
    const firstCard = cards[0];
    const gapValue = getComputedStyle(track).gap || getComputedStyle(track).columnGap || '0';
    const gap = parseFloat(gapValue) || 0;
    return firstCard.getBoundingClientRect().width + gap;
  }

  function updateDots() {
    dots.forEach((dot, index) => dot.classList.toggle('active', index === current));
  }

  function updateTrack() {
    if (!track) return;
    track.style.transform = 'translateX(' + (-current * getStepSize()) + 'px)';
    updateDots();
  }

  function goTo(index) {
    current = Math.max(0, Math.min(index, maxPage));
    updateTrack();
  }

  function next() {
    goTo(current === maxPage ? 0 : current + 1);
  }

  function prev() {
    goTo(current === 0 ? maxPage : current - 1);
  }

  function renderDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    dots = [];

    for (let index = 0; index <= maxPage; index += 1) {
      const dot = document.createElement('button');
      dot.className = 'rev-dot';
      dot.setAttribute('aria-label', 'Go to review page ' + (index + 1));
      dot.addEventListener('click', () => {
        goTo(index);
        resetAutoplay();
      });
      dotsContainer.appendChild(dot);
      dots.push(dot);
    }
  }

  function refresh() {
    visibleCount = getVisibleCount();
    maxPage = Math.max(0, cards.length - visibleCount);
    current = Math.min(current, maxPage);
    renderDots();
    updateTrack();
  }

  function startAutoplay() {
    stopAutoplay();
    autoplayInterval = setInterval(next, 4500);
  }

  function stopAutoplay() {
    if (autoplayInterval) {
      clearInterval(autoplayInterval);
      autoplayInterval = null;
    }
  }

  function resetAutoplay() {
    startAutoplay();
  }

  prevBtn && prevBtn.addEventListener('click', () => { prev(); resetAutoplay(); });
  nextBtn && nextBtn.addEventListener('click', () => { next(); resetAutoplay(); });

  if (reviewCarousel) {
    reviewCarousel.addEventListener('mouseenter', stopAutoplay);
    reviewCarousel.addEventListener('mouseleave', startAutoplay);
    reviewCarousel.addEventListener('touchstart', e => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    reviewCarousel.addEventListener('touchend', e => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        diff > 0 ? next() : prev();
        resetAutoplay();
      }
    }, { passive: true });
  }

  let touchStartX = 0;
  window.addEventListener('resize', refresh);
  refresh();
  startAutoplay();
}

// ===== COURSE MODAL SYSTEM =====
const GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfHZjaLII7DlOMeN93R4E5yiTmymqRNbdJpEf-od3MQXaqYOA/viewform?fbzx=-2530893630769273335';

const courseData = {
  'spoken-english': {
    icon: '🗣️',
    title: 'Spoken English',
    subtitle: 'Build real-world fluency & confidence in everyday communication',
    description: 'Our Spoken English program is designed to help you break the fear of speaking and communicate naturally in any situation — whether at work, school, or social settings. Through structured daily practice and interactive exercises, you\'ll develop a confident voice.',
    highlights: [
      { icon: '🎯', label: 'Focus Area', value: 'Real-world conversation' },
      { icon: '📅', label: 'Duration', value: 'Flexible batches' },
      { icon: '👥', label: 'Batch Size', value: 'Small groups (5–10)' },
      { icon: '🏆', label: 'Outcome', value: 'Fluency & confidence' }
    ],
    features: [
      'Daily conversation practice with real-life scenarios',
      'Pronunciation coaching & accent neutralization',
      'Public speaking & presentation skills',
      'Vocabulary building through contextual usage',
      'Interactive group discussions & debates',
      'Confidence-building activities & role plays'
    ]
  },
  'grammar': {
    icon: '📖',
    title: 'Basic & Advanced Grammar',
    subtitle: 'Master English grammar from fundamentals to advanced concepts',
    description: 'This comprehensive grammar course takes you from the very basics — parts of speech, tenses, and sentence construction — all the way to advanced writing and comprehension. Ideal for students, job seekers, and professionals looking to improve accuracy in written and spoken English.',
    highlights: [
      { icon: '📝', label: 'Level', value: 'Basic to Advanced' },
      { icon: '📅', label: 'Duration', value: 'Progressive modules' },
      { icon: '👥', label: 'Batch Size', value: 'Small groups' },
      { icon: '🏆', label: 'Outcome', value: 'Grammar mastery' }
    ],
    features: [
      'Parts of speech — nouns, verbs, adjectives & more',
      'All 12 tenses with usage in real contexts',
      'Sentence structure, clauses & phrase building',
      'Error correction & editing exercises',
      'Writing skills — paragraphs, essays & letters',
      'Reading comprehension & critical analysis'
    ]
  },
  'summer-camp': {
    icon: '🏕️',
    title: 'Summer English Camp',
    subtitle: '30-day intensive transformation — learn English the fun way!',
    description: 'Bethel\'s Summer English Camp is our flagship intensive program — a 30-day adventure in English learning packed with games, group activities, conversations, and daily challenges. Students emerge with dramatically improved fluency, confidence, and a love for the language.',
    highlights: [
      { icon: '📅', label: 'Duration', value: '30 Days Intensive' },
      { icon: '🎮', label: 'Method', value: 'Activity-based learning' },
      { icon: '👥', label: 'Batch Size', value: 'Small groups' },
      { icon: '🏆', label: 'Outcome', value: 'Certificate on completion' }
    ],
    features: [
      '30-day structured intensive curriculum',
      'Daily English conversation challenges',
      'Fun games, skits & role-playing activities',
      'Group dynamics & teamwork exercises',
      'Storytelling, debates & public speaking',
      'Completion certificate from Bethel Institute'
    ]
  },
  '90-days': {
    icon: '🏆',
    title: '90 Days Program',
    subtitle: 'A complete English transformation in just 3 months',
    description: 'The 90 Days Program is our most comprehensive offering — a structured 3-month journey that covers spoken English, grammar, writing, and communication skills. With daily lessons, weekly assessments, and personalized feedback, this program guarantees measurable improvement.',
    highlights: [
      { icon: '📅', label: 'Duration', value: '90 Days (3 Months)' },
      { icon: '📊', label: 'Assessments', value: 'Weekly progress tests' },
      { icon: '👥', label: 'Batch Size', value: 'Small groups' },
      { icon: '🏆', label: 'Outcome', value: 'Certificate + fluency' }
    ],
    features: [
      '90-day structured day-by-day curriculum',
      'Spoken English, grammar & writing combined',
      'Daily practice sessions & activities',
      'Weekly assessments & personalized feedback',
      'One-on-one coaching sessions included',
      'Completion certificate from Bethel Institute'
    ]
  }
};

// Modal elements
const courseModal   = document.getElementById('courseModal');
const modalTitle    = document.getElementById('modalCourseTitle');
const modalSubtitle = document.getElementById('modalCourseSubtitle');
const modalIcon     = document.getElementById('modalCourseIcon');
const modalBody     = document.getElementById('modalCourseBody');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalDismissX = document.getElementById('modalDismissX');

function openCourseModal(courseKey) {
  const data = courseData[courseKey];
  if (!data || !courseModal) return;

  // Populate header
  modalIcon.textContent = data.icon;
  modalTitle.textContent = data.title;
  modalSubtitle.textContent = data.subtitle;

  // Build body HTML
  modalBody.innerHTML = `
    <p class="modal-desc">${data.description}</p>
    <div class="modal-highlights">
      ${data.highlights.map(h => `
        <div class="modal-highlight-item">
          <span class="modal-hl-icon">${h.icon}</span>
          <div>
            <strong>${h.label}</strong>
            <span>${h.value}</span>
          </div>
        </div>
      `).join('')}
    </div>
    <div class="modal-features">
      <h4>What You'll Learn</h4>
      <ul>
        ${data.features.map(f => `<li>${f}</li>`).join('')}
      </ul>
    </div>
  `;

  courseModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCourseModal() {
  if (!courseModal) return;
  courseModal.classList.remove('active');
  document.body.style.overflow = '';
}

// Attach triggers to all .modal-trigger buttons
document.querySelectorAll('.modal-trigger').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const key = btn.getAttribute('data-course');
    openCourseModal(key);
  });
});

// Close on button clicks
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeCourseModal);
if (modalDismissX) modalDismissX.addEventListener('click', closeCourseModal);

// Close on backdrop click
if (courseModal) {
  courseModal.addEventListener('click', (e) => {
    if (e.target === courseModal) closeCourseModal();
  });
}

// Close on ESC key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCourseModal();
});

// ===== TESTIMONIALS SLIDER =====
(function () {
  const slides   = Array.from(document.querySelectorAll('.tslide'));
  const dotsWrap = document.getElementById('tDots');
  const prevBtn  = document.getElementById('tPrev');
  const nextBtn  = document.getElementById('tNext');
  const wrapper  = document.querySelector('.tslider-wrap');
  if (!slides.length) return;

  let current = 0;
  let timer   = null;

  // Build dots
  const dots = slides.map((_, i) => {
    const d = document.createElement('button');
    d.className = 'tdot';
    d.setAttribute('aria-label', 'Review ' + (i + 1));
    d.addEventListener('click', () => { goTo(i); resetTimer(); });
    dotsWrap.appendChild(d);
    return d;
  });

  function goTo(idx) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = (idx + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  prevBtn && prevBtn.addEventListener('click', () => { prev(); resetTimer(); });
  nextBtn && nextBtn.addEventListener('click', () => { next(); resetTimer(); });

  function startTimer() { timer = setInterval(next, 5000); }
  function stopTimer()  { clearInterval(timer); }
  function resetTimer() { stopTimer(); startTimer(); }

  // Pause on hover
  if (wrapper) {
    wrapper.addEventListener('mouseenter', stopTimer);
    wrapper.addEventListener('mouseleave', startTimer);
  }

  // Touch/swipe
  let tx = 0;
  document.querySelector('.tslider') && document.querySelector('.tslider').addEventListener('touchstart', e => {
    tx = e.touches[0].clientX;
  }, { passive: true });
  document.querySelector('.tslider') && document.querySelector('.tslider').addEventListener('touchend', e => {
    const diff = tx - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); resetTimer(); }
  }, { passive: true });

  // Init
  goTo(0);
  startTimer();
})();


