import ClaveteoReview from "@/pages/ClaveteoReview";
import { ToastProvider } from "@/lib/toast";

export default function App() {
  return (
    <ToastProvider>
      <div className="min-h-screen">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-4">
            <h1 className="text-lg font-semibold text-slate-900">
              MincaAI · Claveteo
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Vehicle codification review (CVEGS / AMIS)
            </p>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-6 py-6">
          <ClaveteoReview />
        </main>
      </div>
    </ToastProvider>
  );
}
