interface Option<T> {
  value: T
  label: string
}

interface Props<T> {
  legend: string
  hideLegend?: boolean // when a visible title already names the group; screen readers still get it
  options: Option<T>[]
  selected: T[]
  onChange: (selected: T[]) => void
}

export function CheckboxGroup<T extends string | number>({ legend, hideLegend = false, options, selected, onChange }: Props<T>) {
  const toggle = (value: T) =>
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value])

  return (
    <fieldset>
      <legend className={hideLegend ? 'sr-only' : 'mb-2 text-sm font-semibold'}>{legend}</legend>
      <div className="flex flex-col gap-1.5">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
