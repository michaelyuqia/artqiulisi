import { createHash } from 'node:crypto';
export function planIntake(catalogue, reservations) {
  const seen = new Set();
  return [...catalogue, ...reservations].map((row, i) => {
    const reserved = i >= catalogue.length;
    if (
      !(reserved ? /^qs-w-\d{4}$/ : /^qs-c-\d{3}$/).test(row.id) ||
      seen.has(row.id)
    )
      throw Error('Invalid or duplicate legacy ID');
    seen.add(row.id);
    return {
      legacy_id: row.id,
      source_type: reserved ? 'reservation' : 'catalogue',
      source_hash: createHash('sha256')
        .update(JSON.stringify(row))
        .digest('hex'),
    };
  });
}
