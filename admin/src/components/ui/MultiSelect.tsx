import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTr } from '@/lib/i18n';
import { optionRow, Picker } from '@/components/ui/Picker';
import type { Option } from '@/lib/types';

/**
 * Multi-select filter: pick any number of values (empty = all). Each option has a «Faqat» (only this one) shortcut; the
 * «Istisno» toggle turns the choice into "everything but these" (`except`). Labels arrive ready to show: names are data.
 */
export function MultiSelect({ values, except = false, onChange, options, allLabel = 'Barchasi', minWidth }: {
  values: string[];
  except?: boolean;
  onChange: (v: string[], except: boolean) => void;
  options: Option[];
  allLabel?: string;
  minWidth?: number;
}) {
  const tr = useTr();
  const set = new Set(values);
  const active = values.length > 0;
  const toggle = (v: string) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v); else next.add(v);
    onChange([...next], except);
  };
  const summary = !active
    ? tr(allLabel)
    : `${except ? `${tr('Istisno')} · ` : ''}${values.length === 1 ? (options.find(o => o.value === values[0])?.label ?? values[0]) : `${values.length} ${tr('tanlangan')}`}`;

  return (
    <Picker multi active={active} summary={summary} minWidth={minWidth ?? 240}>
      {() => (
        <>
          <div className="mb-1 flex items-center gap-1.5 border-b border-border pb-1.5">
            <button type="button" onClick={() => onChange([], false)} className={cn(optionRow, 'justify-between', !active ? 'bg-accent-bg font-semibold text-accent' : 'text-text2 hover:bg-[var(--fill)]')}>
              {tr(allLabel)}{!active && <Check size={15} className="shrink-0" />}
            </button>
            <button type="button" aria-pressed={except} onClick={() => onChange(values, !except)}
              className={cn('btn btn-sm', except ? 'bg-amber-bg text-amber' : 'btn-quiet')}>{tr('Istisno')}</button>
          </div>
          {options.length === 0 && <div className="px-3 py-4 text-center text-[13px] text-text3">{tr("Ma'lumot yo'q")}</div>}
          {options.map(o => {
            const on = set.has(o.value);
            return (
              <div key={o.value} className="group/opt relative flex items-center">
                <button type="button" role="option" aria-selected={on} onClick={() => toggle(o.value)} className={cn(optionRow, on ? 'font-semibold text-accent' : '', 'hover:bg-[var(--fill)]')}>
                  <span className={cn('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] border', on ? 'border-transparent bg-accent-fill text-white' : 'border-border2')}>
                    {on && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="truncate pr-12">{o.label}</span>
                </button>
                <button type="button" onClick={() => onChange([o.value], false)}
                  className="btn btn-soft btn-sm absolute right-1.5 !min-h-[26px] [@media(pointer:coarse)]:!min-h-[36px] !px-2.5 !text-[12px] opacity-0 transition-opacity focus-visible:opacity-100 group-hover/opt:opacity-100 [@media(pointer:coarse)]:opacity-100">{tr('Faqat')}</button>
              </div>
            );
          })}
        </>
      )}
    </Picker>
  );
}
