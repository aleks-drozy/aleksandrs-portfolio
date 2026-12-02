// A-02 (plan section 5.2, WP-11a): "Skip to main content" is the first
// focusable element on every route. It stays visually hidden until it has
// focus, then shows above the sticky header. It targets the route's
// <main id="main" tabIndex={-1}>, so activating it moves focus into main and
// the next Tab lands on the first focusable element there.

export const MAIN_ID = 'main'

export function SkipLink() {
  return (
    <a href={`#${MAIN_ID}`} className="skip-link">
      Skip to main content
    </a>
  )
}
