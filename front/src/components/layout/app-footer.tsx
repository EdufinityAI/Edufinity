export function AppFooter() {
  return (
    <footer className="border-t border-gray-200 bg-gray-25 px-4 py-6 sm:px-6 lg:px-8">
      <nav
        aria-label="Edufinity legal and support"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-sm text-gray-500"
      >
        <span>© 2026 Edufinity</span>
        <a href="mailto:support@edufinity.ai" className="font-medium hover:text-brand-700">
          Support
        </a>
        <a href="#privacy" className="font-medium hover:text-brand-700">
          Privacy
        </a>
        <a href="#terms" className="font-medium hover:text-brand-700">
          Terms
        </a>
      </nav>
    </footer>
  );
}
