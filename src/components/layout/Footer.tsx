'use client';

export function Footer() {
  return (
    <footer className="bg-uofa-green text-white mt-auto">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-sm text-white/80">
            <p>
              This tool is for planning purposes only. Always consult with your Co-op advisor before making changes to your sequence.
            </p>
          </div>
          <div className="text-sm">
            <p className="text-uofa-gold">
              © {new Date().getFullYear()} Faculty of Engineering
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
