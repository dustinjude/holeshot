import { integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

export const vegasLives = pgTable('vegas_lives', {
  owner: text().primaryKey(), revision: integer().notNull(), snapshot: jsonb().notNull(),
});

// Plate One's cloud save (/api/tour-life): the same shape as the Velvet Mile's, in a table of its own.
export const tourLives = pgTable('tour_lives', {
  owner: text().primaryKey(), revision: integer().notNull(), snapshot: jsonb().notNull(),
});
