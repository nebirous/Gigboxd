/** For comparing names: no accents, no capitals. The database's fold_text() must follow the same rule. */
export const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f·´`]/g, "").toLowerCase().trim();

/** Pattern for the search_* columns, which are stored folded. */
export const containsFolded = (value: string) => `%${fold(value).replace(/[\\%_]/g, "\\$&")}%`;
