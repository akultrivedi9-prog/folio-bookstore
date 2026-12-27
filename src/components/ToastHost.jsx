import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function ToastHost() {
  const { toasts } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.type === 'success'
            ? 'bg-[#1F1C18] text-[#FAF7F2] border-[#2F5241]'
            : t.type === 'error'
              ? 'bg-[#8E3524] text-white border-[#6E2619]'
              : 'bg-white text-[#1F1C18] border-[#DCD2C1]';
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
