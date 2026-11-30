import { integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

export const vegasLives = pgTable('vegas_lives', {
  owner: text().primaryKey(), revision: integer().notNull(), snapshot: jsonb().notNull(),
});
