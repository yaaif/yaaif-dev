import { Plus, Trash2 } from 'lucide-react';
import type { KeyValue } from '@site/src/api/types';
import styles from './styles.module.css';

interface KeyValueEditorProps {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  kind: 'query' | 'header';
}

export default function KeyValueEditor({ rows, onChange, kind }: KeyValueEditorProps) {
  const label = kind === 'query' ? 'query parameter' : 'header';
  const update = (id: string, patch: Partial<KeyValue>) => {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };
  return (
    <div className={styles.kvEditor}>
      {rows.length > 0 && (
        <div className={styles.kvHead} aria-hidden="true">
          <span />
          <span>KEY</span>
          <span>VALUE</span>
          <span />
        </div>
      )}
      {rows.map((row) => (
        <div className={styles.kvRow} key={row.id}>
          <input
            className={styles.kvCheck}
            type="checkbox"
            checked={row.enabled}
            onChange={(event) => update(row.id, { enabled: event.target.checked })}
            aria-label={`${row.enabled ? 'Disable' : 'Enable'} ${row.key || label}`}
          />
          <input
            value={row.key}
            onChange={(event) => update(row.id, { key: event.target.value })}
            placeholder="Key"
            aria-label={`${label} key`}
            spellCheck={false}
          />
          <input
            value={row.value}
            onChange={(event) => update(row.id, { value: event.target.value })}
            placeholder="Value"
            aria-label={`${label} value for ${row.key || 'new row'}`}
            spellCheck={false}
          />
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
            aria-label={`Remove ${row.key || label}`}
            title={`Remove ${label}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className={styles.addRowButton}
        onClick={() =>
          onChange([...rows, { id: crypto.randomUUID(), key: '', value: '', enabled: true }])
        }
      >
        <Plus size={14} /> Add {label}
      </button>
    </div>
  );
}
