import './Toggle.css';

interface ToggleProps {
  label: string;
  shortLabel?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, shortLabel, checked, onChange }: ToggleProps) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        role="switch"
        className="toggle-input"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      <span className="toggle-label" aria-hidden="true">
        {shortLabel
          ? <><span className="toggle-label-full">{label}</span><span className="toggle-label-short">{shortLabel}</span></>
          : label}
      </span>
    </label>
  );
}
