export function AppFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white px-4 py-6 sm:px-6 lg:px-8">
      <nav
        aria-label="Edufinity legal and support"
        className="mx-auto max-w-7xl text-center text-sm text-gray-500"
      >
        2026 Edufinity{" "}
        <a href="mailto:support@edufinity.ai" className="font-medium hover:text-brand-700">
          Support
        </a>
        {" - "}
        <a href="#privacy" className="font-medium hover:text-brand-700">
          Privacy
        </a>
        {" - "}
        <a href="#terms" className="font-medium hover:text-brand-700">
          Terms
        </a>
      </nav>
    </footer>
  );
}
