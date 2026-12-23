import { z } from "zod";

export const translationSchema = z.object({
  id: z.string(),
  name: z.string(),
  language: z.string(),
  numberOfBooks: z.number().int().positive(),
  sha256: z.string().optional(),
  license: z.object({ publicDomain: z.literal(true) })
});
export type Translation = z.infer<typeof translationSchema> & { licenseUrl: string };

export const bookSchema = z.object({
  id: z.string().regex(/^[A-Z0-9]{3}$/),
  name: z.string(),
  numberOfChapters: z.number().int().positive()
});
export type Book = z.infer<typeof bookSchema>;

export const fragmentSchema = z.union([
  z.string(),
  z.object({
    text: z.string().optional(),
    noteId: z.number().optional(),
    heading: z.string().optional(),
    lineBreak: z.boolean().optional(),
    poem: z.number().int().nonnegative().optional()
  }).refine((value) => value.text !== undefined || value.noteId !== undefined || value.heading !== undefined || value.lineBreak === true)
]);
export type Fragment = z.infer<typeof fragmentSchema>;
const contentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("verse"), number: z.number(), content: z.array(fragmentSchema) }),
  z.object({ type: z.literal("heading"), content: z.array(z.string()) }),
  z.object({ type: z.literal("hebrew_subtitle"), content: z.array(fragmentSchema) }),
  z.object({ type: z.literal("line_break"), paragraph: z.string().optional() })
]);
export const chapterSchema = z.object({
  number: z.number().int().positive(),
  content: z.array(contentSchema),
  footnotes: z.array(z.object({
    noteId: z.number(),
    text: z.string(),
    reference: z.object({ verse: z.number().optional() }).optional()
  })).default([])
});
export type Chapter = z.infer<typeof chapterSchema>;
