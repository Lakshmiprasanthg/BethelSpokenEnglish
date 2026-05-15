// ===== TOAST NOTIFICATION =====
function showToast(message) {
  let toast = document.getElementById('appToast');
  
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  
  toast.textContent = message;
  toast.classList.remove('hide');
  
  setTimeout(() => {
    toast.classList.add('hide');
  }, 3000);
}

// ===== COURSE LINK FALLBACK =====
document.querySelectorAll('.course-link').forEach(link => {
  if (!link.classList.contains('modal-trigger')) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const courseName = link.previousElementSibling.textContent || 'This course';
      showToast(`${courseName} - Contact form will open`);
      setTimeout(() => {
        document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
      }, 500);
    });
  }
});

// ===== LEARN MORE BUTTONS (for any future use) =====
document.querySelectorAll('[data-action="learn-more"]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const title = btn.getAttribute('data-title') || 'Feature';
    showToast(`Learn more about ${title} - Scroll to contact to enroll!`);
  });
});

console.log('UI handlers initialized');
