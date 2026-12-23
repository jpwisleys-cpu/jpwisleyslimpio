export const ESTADOS = ["nuevo", "contactado", "confirmado", "descartado"] as const;
export type Estado = (typeof ESTADOS)[number];
export const TABLAS = ["contract_requests", "contact_submissions"] as const;
export type Tabla = (typeof TABLAS)[number];
