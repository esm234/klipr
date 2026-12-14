export default function OverlayApp() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/30">
      <div className="rounded-xl border border-white/20 bg-white/95 px-4 py-2 text-sm font-medium text-ink shadow-lg backdrop-blur-md">
        Capture Overlay
      </div>
    </div>
  );
}
