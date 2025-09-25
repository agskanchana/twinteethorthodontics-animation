

class ScrollAnimationController {
  constructor() {
    // Configuration
    this.SCROLL_THRESHOLD = 0.6; // Section becomes active when 60% visible
    this.THROTTLE_DELAY = 16; // ~60fps throttling

    // Element references
    this.sections = document.querySelectorAll('.content-section');
    this.imageElement = document.getElementById('activeImage');
    this.indicators = document.querySelectorAll('.indicator');
    this.resetBtn = document.getElementById('resetBtn');

    // State
    this.currentSection = 1;
    this.isTransitioning = false;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Throttled scroll handler
    this.throttledScrollHandler = this.throttle(this.handleScroll.bind(this), this.THROTTLE_DELAY);

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.handleScroll(); // Initial check

    // Preload images for smoother transitions
    this.preloadImages();

    console.log('Scroll animation controller initialized');
  }

  setupEventListeners() {
    // Scroll event with throttling
    window.addEventListener('scroll', this.throttledScrollHandler, { passive: true });

    // Control bar interactions
    this.resetBtn?.addEventListener('click', () => this.goToSection(1));

    this.indicators.forEach(indicator => {
      indicator.addEventListener('click', (e) => {
        const section = parseInt(e.target.dataset.section);
        this.goToSection(section);
      });

      // Keyboard support
      indicator.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const section = parseInt(e.target.dataset.section);
          this.goToSection(section);
        }
      });
    });

    // Handle reduced motion preference changes
    window.matchMedia('(prefers-reduced-motion: reduce)')
      .addEventListener('change', (e) => {
        this.prefersReducedMotion = e.matches;
      });
  }

  handleScroll() {
    if (this.isTransitioning) return;

    const windowHeight = window.innerHeight;
    let activeSection = 1;

    // Determine which section should be active based on scroll position
    this.sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      const sectionTop = rect.top;
      const sectionHeight = rect.height;
      const visibilityThreshold = windowHeight * this.SCROLL_THRESHOLD;
      if (
        sectionTop <= visibilityThreshold &&
        sectionTop + sectionHeight > windowHeight * (1 - this.SCROLL_THRESHOLD)
      ) {
        activeSection = index + 1;
      }
    });

    // If scrolled past the last section, keep the last section active
    const lastSection = this.sections[this.sections.length - 1];
    if (lastSection) {
      const lastRect = lastSection.getBoundingClientRect();
      if (lastRect.bottom <= windowHeight * this.SCROLL_THRESHOLD) {
        activeSection = this.sections.length;
      }
    }

    // Update active section if changed
    if (activeSection !== this.currentSection) {
      this.setActiveSection(activeSection);
    }
  }

  setActiveSection(sectionNumber) {
    if (this.isTransitioning) return;

    this.currentSection = sectionNumber;

    // Update section states
    this.sections.forEach((section, index) => {
      const isActive = (index + 1) === sectionNumber;
      section.classList.toggle('active', isActive);

      // Performance: only set will-change when animating
      if (isActive || section.classList.contains('active')) {
        section.style.willChange = 'opacity, transform';
        setTimeout(() => {
          section.style.willChange = 'auto';
        }, 600);
      }
    });

    // Update image
    this.updateImage(sectionNumber);

    // Update indicators
    this.updateIndicators(sectionNumber);

    // Announce change to screen readers
    this.announceActiveSection(sectionNumber);
  }

  updateImage(sectionNumber) {
    const targetSection = document.querySelector(`[data-section="${sectionNumber}"]`);
    const newImageSrc = targetSection?.dataset.image;

    if (!newImageSrc || newImageSrc === this.imageElement.src) return;

    this.isTransitioning = true;

    // Add changing class for transition effect
    this.imageElement.classList.add('changing');

    // Change image after fade starts
    const transitionDelay = this.prefersReducedMotion ? 150 : 300;

    setTimeout(() => {
      this.imageElement.src = newImageSrc;
      this.imageElement.alt = `Twin Teeth section ${sectionNumber} illustration`;

      // Remove changing class after new image loads
      this.imageElement.onload = () => {
        this.imageElement.classList.remove('changing');
        this.isTransitioning = false;
      };

      // Fallback in case image doesn't load
      setTimeout(() => {
        this.imageElement.classList.remove('changing');
        this.isTransitioning = false;
      }, 1000);

    }, transitionDelay);
  }

  updateIndicators(sectionNumber) {
    this.indicators.forEach((indicator, index) => {
      const isActive = (index + 1) === sectionNumber;
      indicator.classList.toggle('active', isActive);
      indicator.setAttribute('aria-pressed', isActive.toString());
    });
  }

  goToSection(sectionNumber) {
    const targetSection = document.querySelector(`[data-section="${sectionNumber}"]`);
    if (!targetSection) return;

    // Smooth scroll to section
    targetSection.scrollIntoView({
      behavior: this.prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center'
    });

    // Update immediately (scroll handler will catch up)
    setTimeout(() => this.setActiveSection(sectionNumber), 100);
  }

  announceActiveSection(sectionNumber) {
    const targetSection = document.querySelector(`[data-section="${sectionNumber}"]`);
    const heading = targetSection?.querySelector('h2')?.textContent;

    if (heading) {
      // Create announcement for screen readers
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = `Now viewing: ${heading}`;

      document.body.appendChild(announcement);

      // Remove announcement after it's been read
      setTimeout(() => {
        document.body.removeChild(announcement);
      }, 1000);
    }
  }

  preloadImages() {
    // Preload all section images for smoother transitions
    this.sections.forEach(section => {
      const imageSrc = section.dataset.image;
      if (imageSrc) {
        const img = new Image();
        img.src = imageSrc;
      }
    });
  }

  // Utility: Throttle function for performance
  throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  // Public method to manually trigger section change (for external use)
  activateSection(sectionNumber) {
    if (sectionNumber >= 1 && sectionNumber <= this.sections.length) {
      this.goToSection(sectionNumber);
    }
  }

  // Public method to get current active section
  getCurrentSection() {
    return this.currentSection;
  }
}

// Screen reader only class for accessibility announcements
const style = document.createElement('style');
style.textContent = `
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
`;
document.head.appendChild(style);

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.scrollAnimationController = new ScrollAnimationController();
  });
} else {
  window.scrollAnimationController = new ScrollAnimationController();
}

// Export for potential external use
window.ScrollAnimationController = ScrollAnimationController;