// بديل مبسّط لـ sdk/db للاختبار المحلي فقط (ليس جزءًا من النشر).

const tables = new Map();

function makeColumn(tableName, key, columnName) {
  return { __kind: "column", __table: tableName, __key: key, __column: columnName };
}

export function table(name, columns) {
  const t = { __kind: "table", __name: name, __rows: [], __cols: {} };
  for (const [key, def] of Object.entries(columns)) {
    t[key] = makeColumn(name, key, def?.columnName || key);
    t.__cols[key] = t[key];
  }
  tables.set(name, t);
  return t;
}

function columnFactory(sqlType) {
  return (name, opts = {}) => {
    const def = {
      sqlType,
      columnName: name,
      mode: opts.mode,
      primaryKey: () => def,
      notNull: () => def,
      unique: () => def,
      default: () => def,
      constraint: () => def,
      deprecated: () => def,
      generatedAlwaysAs: () => def,
    };
    return def;
  };
}

export const integer = columnFactory("INTEGER");
export const text = columnFactory("TEXT");
export const real = columnFactory("REAL");
export const numeric = columnFactory("NUMERIC");
export const boolean = columnFactory("INTEGER");
export const json = columnFactory("TEXT");
export const blob = columnFactory("BLOB");
export const index = () => ({ on: () => ({}) });
export const unique = () => ({ on: () => ({}) });
export const uniqueIndex = () => ({ on: () => ({}) });
export const check = () => ({});
export const sql = (strings, ...values) => ({ __sql: strings.join("?"), values });
sql.raw = (text) => ({ __sql: text });

export const eq = (col, value) => ({ op: "eq", col, value });
export const ne = (col, value) => ({ op: "ne", col, value });
export const and = (...conds) => ({ op: "and", conds });
export const or = (...conds) => ({ op: "or", conds });

function matches(row, cond) {
  if (!cond) return true;
  if (cond.op === "and") return cond.conds.every((c) => matches(row, c));
  if (cond.op === "or") return cond.conds.some((c) => matches(row, c));
  if (cond.op === "eq") return row[cond.col.__key] === cond.value;
  if (cond.op === "ne") return row[cond.col.__key] !== cond.value;
  return true;
}

function select() {
  let tableRef = null;
  let cond = null;
  let limitCount = null;

  const builder = {
    from(t) {
      tableRef = t;
      return builder;
    },
    where(c) {
      cond = c;
      return builder;
    },
    orderBy() {
      return builder;
    },
    limit(n) {
      limitCount = n;
      return builder;
    },
    offset() {
      return builder;
    },
    async all() {
      let rows = tableRef.__rows.filter((row) => matches(row, cond));
      if (limitCount) rows = rows.slice(0, limitCount);
      return rows;
    },
    async get() {
      const rows = await builder.all();
      return rows[0] || null;
    },
    then(resolve, reject) {
      return builder.all().then(resolve, reject);
    },
  };
  return builder;
}

function insert(t) {
  let values = null;
  let conflict = null;
  let returning = false;

  const builder = {
    values(v) {
      values = v;
      return builder;
    },
    onConflictDoUpdate(config) {
      conflict = { type: "update", ...config };
      return builder;
    },
    onConflictDoNothing() {
      conflict = { type: "nothing" };
      return builder;
    },
    returning() {
      returning = true;
      return builder;
    },
    async run() {
      const input = Array.isArray(values) ? values : [values];
      const inserted = [];

      for (const row of input) {
        let existing = null;
        if (conflict?.target) {
          const key = conflict.target.__key;
          existing = t.__rows.find((candidate) => candidate[key] === row[key]) || null;
        }
        if (existing) {
          if (conflict?.type === "update") Object.assign(existing, conflict.set);
          inserted.push(existing);
        } else {
          t.__rows.push({ ...row });
          inserted.push(t.__rows[t.__rows.length - 1]);
        }
      }
      return returning ? inserted : { rowsAffected: input.length, rows: [] };
    },
  };

  return builder;
}

function update(t) {
  let changes = null;
  let cond = null;
  const builder = {
    set(values) {
      changes = values;
      return builder;
    },
    where(c) {
      cond = c;
      return builder;
    },
    async run() {
      const rows = t.__rows.filter((row) => matches(row, cond));
      rows.forEach((row) => Object.assign(row, changes));
      return { rowsAffected: rows.length, rows: [] };
    },
  };
  return builder;
}

export const db = {
  select,
  insert,
  update,
  delete(t) {
    let cond = null;
    return {
      where(c) {
        cond = c;
        return this;
      },
      async run() {
        const keep = t.__rows.filter((row) => !matches(row, cond));
        const removed = t.__rows.length - keep.length;
        t.__rows.length = 0;
        t.__rows.push(...keep);
        return { rowsAffected: removed, rows: [] };
      },
    };
  },
  async $count(t) {
    return t.__rows.length;
  },
};

export default db;
