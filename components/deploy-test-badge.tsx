// TEMPORARY: checks that the automatic deploy works. Delete this file and its line in app/layout.tsx after the test.
export function DeployTestBadge() {
  return (
    <div className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-black shadow-lg">
      🚀 Deploy test 2 · 10 Oct 2026
    </div>
  );
}
