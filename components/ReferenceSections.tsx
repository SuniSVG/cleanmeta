'use client';

import { useState } from 'react';
import { Check, Copy, Info, Terminal } from 'lucide-react';
import type { Translations } from '@/lib/i18n';

interface ReferenceSectionsProps {
  t: Translations['refs'];
}

export function ReferenceSections({ t }: ReferenceSectionsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="space-y-12 pt-4">
      {/* 1. Format Architecture Matrix */}
      <section id="formats" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900">
            {t.s1Title}
          </h2>
          <p className="text-sm text-slate-600">{t.s1Desc}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-36">{t.colFormat}</th>
                  <th className="py-3 px-4 w-80">{t.colLocation}</th>
                  <th className="py-3 px-4">{t.colStrategy}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {t.formats.map((row) => (
                  <tr key={row.format} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-display font-semibold text-slate-900 align-top whitespace-nowrap">
                      {row.format}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 align-top">
                      {row.locations}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 align-top leading-relaxed">
                      {row.strategy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2. Platform-specific AI Metadata Coverage */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900">
            {t.s2Title}
          </h2>
          <p className="text-sm text-slate-600">{t.s2Desc}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-56">{t.colAiPlatform}</th>
                  <th className="py-3 px-4 w-80">{t.colWhere}</th>
                  <th className="py-3 px-4">{t.colAiMarkers}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {t.platforms.map((row) => (
                  <tr key={row.platform} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-display font-semibold text-slate-900 align-top">
                      {row.platform}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 align-top">
                      {row.where}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 align-top">
                      {row.markers}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. CLI Verification Guide */}
      <section id="verify-cli" className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900">
            {t.s3Title}
          </h2>
          <p className="text-sm text-slate-600">{t.s3Desc}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {t.cliTools.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-display font-semibold text-slate-900">
                    <Terminal className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    <span>{item.tool}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.purpose}</p>
                </div>

                <div className="flex items-center justify-between gap-2 bg-slate-900 text-slate-100 rounded-lg px-3 py-2">
                  <code className="text-xs font-mono truncate">{item.command}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.command)}
                    aria-label={item.tool}
                    className="p-1 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Technical Limitations & Responsible Use Notice */}
      <section id="disclaimer" className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-900">
          <Info className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
          <span>{t.s4Title}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-800">{t.techScopeTitle}</p>
            <p>{t.techScopeBody}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-800">{t.usageTitle}</p>
            <p>{t.usageBody}</p>
          </div>
        </div>
      </section>

      {/* 5. Frequently Asked Questions (aligned with FAQPage JSON-LD) */}
      <section id="faq" className="space-y-4">
        <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900">
          {t.s5Title}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.faqs.map((item) => (
            <div
              key={item.q}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5"
            >
              <h3 className="text-sm font-display font-semibold text-slate-900">{item.q}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
