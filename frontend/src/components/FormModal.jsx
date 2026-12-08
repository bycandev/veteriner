import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from './Modal.jsx';

/**
 * Alan tanımlarından otomatik form üreten pencere.
 * fields: [{ name, label, type, required, options, validate, full, hidden, onChange, placeholder, default }]
 * type: text | email | password | number | date | time | textarea | select | datalist
 */
export default function FormModal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Kaydet', width = 720 }) {
  const [values, setValues] = useState(() => {
    const v = {};
    fields.forEach((f) => {
      const val = initial[f.name] ?? f.default ?? '';
      v[f.name] = val === null ? '' : String(val);
    });
    return v;
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const setField = (name, val) => {
    setValues((prev) => {
      const next = { ...prev, [name]: val };
      const f = fields.find((x) => x.name === name);
      if (f?.onChange) Object.assign(next, f.onChange(val, next) || {});
      return next;
    });
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const validate = () => {
    const e = {};
    fields.forEach((f) => {
      if (f.hidden?.(values)) return;
      const v = values[f.name];
      const empty = v === '' || v === null || v === undefined;
      if (f.required && empty) e[f.name] = `${f.label} alanı zorunludur.`;
      else if (!empty && f.validate) {
        const msg = f.validate(String(v), values);
        if (msg) e[f.name] = msg;
      }
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  };

  const renderInput = (f) => {
    const common = {
      id: `f-${f.name}`,
      name: f.name,
      value: values[f.name],
      onChange: (e) => setField(f.name, e.target.value),
      placeholder: f.placeholder,
      className: errors[f.name] ? 'invalid' : '',
      disabled: f.disabled,
    };
    switch (f.type) {
      case 'textarea':
        return <textarea rows={f.rows || 3} {...common} />;
      case 'select': {
        const options = typeof f.options === 'function' ? f.options(values) : f.options || [];
        return (
          <select {...common}>
            <option value="">{f.placeholder || 'Seçiniz...'}</option>
            {options.map((o) => <option key={o.value} value={String(o.value)}>{o.label}</option>)}
          </select>
        );
      }
      case 'datalist':
        return (
          <>
            <input type="text" list={`dl-${f.name}`} autoComplete="off" {...common} />
            <datalist id={`dl-${f.name}`}>
              {(f.options || []).map((o) => <option key={o} value={o} />)}
            </datalist>
          </>
        );
      default:
        return <input type={f.type || 'text'} step={f.step} min={f.min} max={f.max} autoComplete="off" {...common} />;
    }
  };

  const footer = (
    <>
      <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>Vazgeç</button>
      <button type="submit" form="entity-form" className="btn btn-primary" disabled={saving}>
        {saving ? 'Kaydediliyor...' : submitLabel}
      </button>
    </>
  );

  return (
    <Modal title={title} onClose={onClose} width={width} footer={footer}>
      <form id="entity-form" className="form-grid" onSubmit={submit} noValidate>
        {serverError && (
          <div className="alert alert-error full"><AlertCircle size={18} /> {serverError}</div>
        )}
        {fields.filter((f) => !f.hidden?.(values)).map((f) => (
          <div key={f.name} className={`form-field ${f.full ? 'full' : ''}`}>
            <label htmlFor={`f-${f.name}`}>
              {f.label}{f.required && <span className="req">*</span>}
            </label>
            {renderInput(f)}
            {errors[f.name] ? <small className="field-error">{errors[f.name]}</small>
              : f.hint && <small className="field-hint">{f.hint}</small>}
          </div>
        ))}
      </form>
    </Modal>
  );
}
