import { z } from "zod";

// Individual social URL schemas with safe empty-string fallback handling
const socialUrlSchema = z
  .preprocess(
    (val: unknown) => {
      if (val === "" || val === undefined) return null;
      return val;
    },
    z.string().nullable()
  )
  .superRefine((val, ctx) => {
    // If it's explicitly null or undefined, skip validation entirely
    if (val === null || val === undefined) {
      return;
    }

    // Validate formatting if a string value is present
    try {
      new URL(val);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid URL format (must start with http:// or https://)",
      });
    }
  }).nullable().optional();

const instagramUrlSchema = socialUrlSchema;
const facebookUrlSchema = socialUrlSchema;
const twitterUrlSchema = socialUrlSchema;
const threadsUrlSchema = socialUrlSchema;
const youtubeUrlSchema = socialUrlSchema;
const websiteUrlSchema = socialUrlSchema;

// Legacy social_links schema for backward compatibility
export const artistSocialLinksSchema = z.record(z.string(), z.string()).optional().default({});

export const createArtistSchema = z.object({
  name: z.string().min(1, "Artist name is required").max(255, "Name too long"),
  display_name: z.string().max(255).optional().nullable(),
  bio: z.string().max(5000, "Bio can be up to 5000 characters").optional().nullable(), // Boosted limit safely
  country: z.string().max(255).optional().nullable(),
  genres: z.array(z.string().max(100)).max(20).optional().default([]), // Expanded parameters safely
  instagram_url: instagramUrlSchema,
  facebook_url: facebookUrlSchema,
  twitter_url: twitterUrlSchema,
  threads_url: threadsUrlSchema,
  youtube_url: youtubeUrlSchema,
  website_url: websiteUrlSchema,
  social_links: artistSocialLinksSchema,
  is_active: z.boolean().default(true),
  is_verified: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_trending: z.boolean().default(false),
  is_recommended: z.boolean().default(false),
  published: z.boolean().default(true),
  visibility: z.enum(["public", "private", "unlisted"]).default("public"),
  discovery_priority: z.coerce.number().int().min(0).max(100).default(0),
  display_order: z.number().int().min(0).default(0),
  photo_url: z.string().url().or(z.literal("")).optional().nullable(),
  photo_storage_path: z.string().optional().nullable(),
  banner_url: z.string().url().or(z.literal("")).optional().nullable(),
  banner_storage_path: z.string().optional().nullable(),
  cover_image_url: z.string().url().or(z.literal("")).optional().nullable(),
  cover_image_public_id: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export const updateArtistSchema = createArtistSchema.partial().extend({
  id: z.string().uuid(),
});

export type CreateArtistInput = z.infer<typeof createArtistSchema>;
export type UpdateArtistInput = z.infer<typeof updateArtistSchema>;
