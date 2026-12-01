const line = document.getElementById('building-line');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (line && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    motion.removeEventListener('change', updateMotionPreference);

    try {
      const { mountBuildingNow } = await import('./BuildingNow.jsx');
      mountBuildingNow(line, document.getElementById('building-toggle'));
    } catch (error) {
      console.error('Could not load the Building now animation.', error);
    }
  });

  function updateMotionPreference() {
    if (motion.matches) observer.unobserve(line);
    else observer.observe(line);
  }

  motion.addEventListener('change', updateMotionPreference);
  updateMotionPreference();
}
