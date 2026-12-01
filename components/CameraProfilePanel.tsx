'use client';

import { Camera, Clock, MapPin, RefreshCw } from 'lucide-react';
import {
  DEVICE_PRESETS,
  GPS_CITY_PRESETS,
  formatLocalIsoNow,
  type CameraMetadataProfile,
} from '@/lib/metadata/device-presets';
import type { Translations } from '@/lib/i18n';

interface CameraProfilePanelProps {
  profile: CameraMetadataProfile;
  onChange: (next: CameraMetadataProfile, immediateReprocess: boolean) => void;
  hasQueuedFiles: boolean;
  onApplyToQueue: () => void;
  t: Translations['camera'];
}

export function CameraProfilePanel({
  profile,
  onChange,
  hasQueuedFiles,
  onApplyToQueue,
  t,
}: CameraProfilePanelProps) {
  const handleSelectPreset = (presetId: string) => {
    const found = DEVICE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    onChange(
      {
        ...profile,
        presetId: found.id,
        make: found.make,
        model: found.model,
        lensMake: found.lensMake,
        lensModel: found.lensModel,
        software: found.software,
        focalLengthMm: found.focalLengthMm,
        fNumber: found.fNumber,
        exposureDenom: found.exposureDenom,
        iso: found.iso,
      },
      true
    );
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={profile.enabled}
            onChange={(e) =>
              onChange(
                {
                  ...profile,
                  enabled: e.target.checked,
                  dateTimeIso: profile.dateTimeIso || formatLocalIsoNow(),
                },
                true
              )
            }
            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <Camera className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium text-slate-900">
            {t.toggleLabel}
          </span>
        </label>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          {profile.enabled && (
            <span className="font-mono text-slate-700">
              {profile.make} {profile.model}
            </span>
          )}
          {profile.enabled && hasQueuedFiles && (
            <button
              type="button"
              onClick={onApplyToQueue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.applyQueue}</span>
            </button>
          )}
        </div>
      </div>

      {profile.enabled && (
        <div className="px-4 pb-5 pt-4 border-t border-slate-100 space-y-5">
          {/* Preset selector + Date/Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="device-preset" className="block text-xs font-medium text-slate-600">
                {t.presetLabel}
              </label>
              <select
                id="device-preset"
                value={profile.presetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <optgroup label={t.groupPhones}>
                  {DEVICE_PRESETS.filter((p) => p.category === 'phone').map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.groupCameras}>
                  {DEVICE_PRESETS.filter((p) => p.category === 'camera').map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="capture-datetime" className="block text-xs font-medium text-slate-600">
                {t.dateTimeLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="capture-datetime"
                  type="datetime-local"
                  step="1"
                  value={profile.dateTimeIso}
                  onChange={(e) => onChange({ ...profile, dateTimeIso: e.target.value }, false)}
                  className="flex-1 px-3 py-2 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => onChange({ ...profile, dateTimeIso: formatLocalIsoNow() }, false)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>{t.nowBtn}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Device & Lens Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.make}</label>
              <input
                type="text"
                value={profile.make}
                onChange={(e) => onChange({ ...profile, make: e.target.value }, false)}
                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.model}</label>
              <input
                type="text"
                value={profile.model}
                onChange={(e) => onChange({ ...profile, model: e.target.value }, false)}
                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.lensMake}</label>
              <input
                type="text"
                value={profile.lensMake}
                onChange={(e) => onChange({ ...profile, lensMake: e.target.value }, false)}
                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.software}</label>
              <input
                type="text"
                value={profile.software}
                onChange={(e) => onChange({ ...profile, software: e.target.value }, false)}
                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs text-slate-500">{t.lensModel}</label>
              <input
                type="text"
                value={profile.lensModel}
                onChange={(e) => onChange({ ...profile, lensModel: e.target.value }, false)}
                className="w-full px-3 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.focalLength}</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={profile.focalLengthMm}
                onChange={(e) =>
                  onChange({ ...profile, focalLengthMm: Number(e.target.value) || 24 }, false)
                }
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.aperture}</label>
              <input
                type="number"
                step="0.01"
                min="0.7"
                value={profile.fNumber}
                onChange={(e) =>
                  onChange({ ...profile, fNumber: Number(e.target.value) || 1.8 }, false)
                }
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.shutterSpeed}</label>
              <input
                type="number"
                step="1"
                min="1"
                value={profile.exposureDenom}
                onChange={(e) =>
                  onChange({ ...profile, exposureDenom: Number(e.target.value) || 125 }, false)
                }
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-500">{t.iso}</label>
              <input
                type="number"
                step="10"
                min="10"
                value={profile.iso}
                onChange={(e) =>
                  onChange({ ...profile, iso: Number(e.target.value) || 100 }, false)
                }
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* GPS Section */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={profile.includeGps}
                  onChange={(e) => onChange({ ...profile, includeGps: e.target.checked }, true)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <MapPin className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>{t.gpsToggle}</span>
              </label>

              {profile.includeGps && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {GPS_CITY_PRESETS.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() =>
                        onChange(
                          {
                            ...profile,
                            gpsLatitude: city.lat,
                            gpsLongitude: city.lon,
                            gpsAltitude: city.alt,
                          },
                          false
                        )
                      }
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      {t.cities[city.id] ?? city.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {profile.includeGps && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-500">{t.latitude}</label>
                  <input
                    type="number"
                    step="0.0001"
                    min="-90"
                    max="90"
                    value={profile.gpsLatitude}
                    onChange={(e) =>
                      onChange({ ...profile, gpsLatitude: Number(e.target.value) || 0 }, false)
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-500">{t.longitude}</label>
                  <input
                    type="number"
                    step="0.0001"
                    min="-180"
                    max="180"
                    value={profile.gpsLongitude}
                    onChange={(e) =>
                      onChange({ ...profile, gpsLongitude: Number(e.target.value) || 0 }, false)
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-500">{t.altitude}</label>
                  <input
                    type="number"
                    step="1"
                    value={profile.gpsAltitude}
                    onChange={(e) =>
                      onChange({ ...profile, gpsAltitude: Number(e.target.value) || 0 }, false)
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed pt-1 border-t border-slate-100">
            {t.notePrefix} {t.noteSuffix}
          </p>
        </div>
      )}
    </section>
  );
}
