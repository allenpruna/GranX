import { useId, useState } from 'react';

export interface AccordionItem {
  title: string;
  content: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
}

export function Accordion({ items, allowMultiple = false }: AccordionProps) {
  const [open, setOpen] = useState<number[]>([0]);
  const uid = useId();

  const toggle = (i: number) => {
    setOpen((prev) => {
      if (prev.includes(i)) return prev.filter((x) => x !== i);
      if (allowMultiple) return [...prev, i];
      return [i];
    });
  };

  return (
    <div className="space-y-4">
      {items.map((item, i) => {
        const isOpen = open.includes(i);
        return (
          <div key={item.title} className="rounded-2xl border border-brand-border bg-brand-panel overflow-hidden">
            <button
              type="button"
              onClick={() => toggle(i)}
              aria-expanded={isOpen}
              aria-controls={`${uid}-panel-${i}`}
              id={`${uid}-trigger-${i}`}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="font-semibold text-brand-text">{item.title}</span>
              <span className={`shrink-0 text-brand-accent transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`} aria-hidden>
                +
              </span>
            </button>
            <div
              id={`${uid}-panel-${i}`}
              role="region"
              aria-labelledby={`${uid}-trigger-${i}`}
              className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
            >
              <div className="overflow-hidden">
                <div className="px-6 pb-6 text-sm text-brand-muted leading-relaxed">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
