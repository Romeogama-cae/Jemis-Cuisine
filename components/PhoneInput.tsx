'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  composePhoneValue,
  DEFAULT_COUNTRY_ISO,
  findCountryByIso,
  parsePhoneValue,
  WORLD_COUNTRIES,
  type CountryOption,
} from '@/lib/countries';
import type { SiteLanguage } from '@/lib/types';

export interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (fullPhone: string) => void;
  lang?: SiteLanguage;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  variant?: 'box' | 'underline';
  defaultCountryIso?: string;
  autoComplete?: string;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
}

export function PhoneInput({
  id,
  value,
  onChange,
  lang = 'fr',
  required = false,
  disabled = false,
  placeholder,
  variant = 'box',
  defaultCountryIso = DEFAULT_COUNTRY_ISO,
  autoComplete = 'tel',
  className = '',
  inputClassName = '',
  'aria-label': ariaLabel,
}: PhoneInputProps) {
  const parsed = useMemo(
    () => parsePhoneValue(value, defaultCountryIso),
    [value, defaultCountryIso]
  );

  // Conserve le choix manuel du pays lorsque le numéro local est encore vide
  const [selectedIso, setSelectedIso] = useState<string>(parsed.country.iso);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dropdownRect, setDropdownRect] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeCountry: CountryOption = useMemo(() => {
    if (value.trim().startsWith('+') || value.trim().startsWith('00')) {
      return parsed.country;
    }
    return findCountryByIso(selectedIso);
  }, [value, parsed.country, selectedIso]);

  const localValue = useMemo(() => {
    if (value.trim().startsWith('+') || value.trim().startsWith('00')) {
      return parsed.local;
    }
    return value;
  }, [value, parsed.local]);

  const updatePosition = useCallback(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const preferredHeight = 288;
    const openUpward = spaceBelow < 210 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, Math.min(preferredHeight, openUpward ? spaceAbove : spaceBelow));
    const width = Math.min(window.innerWidth - 16, Math.max(rect.width, 268));
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setDropdownRect(
      openUpward
        ? { bottom: window.innerHeight - rect.top + 6, left, width, maxHeight }
        : { top: rect.bottom + 6, left, width, maxHeight }
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
        setQuery('');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    const t = setTimeout(() => searchInputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      clearTimeout(t);
    };
  }, [open, updatePosition]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = WORLD_COUNTRIES.slice().sort((a, b) => {
      // RDC, Congo, France, Belgique, États-Unis en tête si aucune recherche
      if (!q) {
        const pinned = ['CD', 'CG', 'FR', 'BE', 'US', 'GB', 'CA', 'AE', 'ZA', 'RW', 'AO', 'CI', 'SN', 'CM'];
        const ia = pinned.indexOf(a.iso);
        const ib = pinned.indexOf(b.iso);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
      }
      const na = lang === 'en' ? a.nameEn : a.nameFr;
      const nb = lang === 'en' ? b.nameEn : b.nameFr;
      return na.localeCompare(nb, lang === 'en' ? 'en' : 'fr');
    });

    if (!q) return list;
    return list.filter(
      (c) =>
        c.nameFr.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [query, lang]);

  const handleSelectCountry = (country: CountryOption) => {
    setSelectedIso(country.iso);
    setOpen(false);
    setQuery('');
    if (localValue.trim()) {
      onChange(composePhoneValue(country.dial, localValue));
    }
  };

  const handleLocalChange = (raw: string) => {
    const trimmed = raw.trimStart();
    if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
      const auto = parsePhoneValue(trimmed, selectedIso);
      setSelectedIso(auto.country.iso);
      onChange(trimmed);
      return;
    }
    const cleaned = raw.replace(/[^\d\s()-]/g, '');
    onChange(composePhoneValue(activeCountry.dial, cleaned));
  };

  const defaultPlaceholder =
    placeholder || (activeCountry.iso === 'CD' ? '81 240 1180' : '6 12 34 56 78');

  const isUnderline = variant === 'underline';

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div
        className={
          isUnderline
            ? 'flex items-center border-b border-white/25 focus-within:border-[#F59B0A] transition-colors'
            : 'flex items-center border border-white/15 bg-[#121110] focus-within:border-[#F59B0A] transition-colors min-h-[44px]'
        }
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={
            lang === 'en'
              ? `Country code: ${activeCountry.nameEn} ${activeCountry.dial}`
              : `Indicatif pays : ${activeCountry.nameFr} ${activeCountry.dial}`
          }
          className={`flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer select-none transition-colors disabled:opacity-50 ${
            isUnderline
              ? 'py-2.5 pr-2.5 mr-2.5 border-r border-white/15 text-[#F4EFE6] hover:text-[#F59B0A]'
              : 'min-h-[42px] px-2.5 border-r border-white/10 bg-[#1A1917] text-[#F4EFE6] hover:bg-[#23211E]'
          }`}
        >
          <span className="text-base leading-none" aria-hidden="true">
            {activeCountry.flag}
          </span>
          <span className="font-mono-tabular text-xs font-medium text-[#F4EFE6]">
            {activeCountry.dial}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#ABA295] transition-transform ${
              open ? 'rotate-180 text-[#F59B0A]' : ''
            }`}
          />
        </button>

        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-label={ariaLabel}
          value={localValue}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={defaultPlaceholder}
          className={`min-w-0 flex-1 bg-transparent text-sm font-mono-tabular text-[#F5F2EC] placeholder:text-[#6E675C] focus:outline-none disabled:opacity-50 ${
            isUnderline ? 'py-2.5' : 'min-h-[42px] px-3'
          } ${inputClassName}`}
        />
      </div>

      {open &&
        dropdownRect &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={lang === 'en' ? 'Select country dial code' : 'Choisir l’indicatif pays'}
            style={{
              position: 'fixed',
              top: dropdownRect.top,
              bottom: dropdownRect.bottom,
              left: dropdownRect.left,
              width: dropdownRect.width,
              maxHeight: dropdownRect.maxHeight,
            }}
            className="z-[200] bg-[#151412] border border-white/20 shadow-2xl shadow-black/85 flex flex-col overflow-hidden"
          >
            <div className="p-2.5 border-b border-white/10 bg-[#0E0D0C] flex items-center gap-2 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#ABA295] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Search country or code (+243, France...)'
                    : 'Rechercher un pays ou code (+243, France...)'
                }
                className="w-full bg-transparent text-xs text-[#F5F2EC] placeholder:text-[#7E766B] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={lang === 'en' ? 'Clear search' : 'Effacer'}
                  className="text-[#ABA295] hover:text-[#F5F2EC] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="overflow-y-auto divide-y divide-white/[0.04] flex-1 min-h-0">
              {filteredCountries.length === 0 ? (
                <div className="px-3 py-4 text-xs text-center text-[#7E766B]">
                  {lang === 'en' ? 'No country found.' : 'Aucun pays trouvé.'}
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const isSelected = country.iso === activeCountry.iso;
                  const label = lang === 'en' ? country.nameEn : country.nameFr;
                  return (
                    <button
                      key={country.iso}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectCountry(country)}
                      className={`w-full px-3 py-2.5 min-h-[40px] text-left flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F59B0A]/15 text-[#F4EFE6]'
                          : 'text-[#D8D1C5] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base leading-none shrink-0" aria-hidden="true">
                          {country.flag}
                        </span>
                        <span className="truncate font-medium">{label}</span>
                      </span>
                      <span
                        className={`font-mono-tabular shrink-0 ${
                          isSelected ? 'text-[#F59B0A] font-semibold' : 'text-[#ABA295]'
                        }`}
                      >
                        {country.dial}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
