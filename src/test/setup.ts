import '@testing-library/jest-dom'

// jsdom ships neither matchMedia nor IntersectionObserver, and components
// that read them (framer-motion, the figure scenes) need both. This stub
// matches no media query, so every component renders as it would with no
// preference set.
window.matchMedia = (query: string): MediaQueryList =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
  root = null
  rootMargin = ''
  thresholds = []
}

if (typeof window.IntersectionObserver === 'undefined') {
  window.IntersectionObserver = IntersectionObserverStub as unknown as typeof IntersectionObserver
  globalThis.IntersectionObserver = window.IntersectionObserver
}
