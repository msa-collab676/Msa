/**
 * My Story Abroad (MSA) — Active Zero-Build Configuration (Supabase Free Tier)
 * Connected to live Supabase project: msa-website (Mumbai / ap-south-1).
 */
export const MSA_CONFIG = {
  useSupabase: true,

  supabase: {
    url: "https://rjhnioawmahjjhvaxrsd.supabase.co",
    anonKey: "sb_publishable_JKl6n2FnY9bWNEL5mBEwrw_cc0wENt_"
  },

  cloudinary: {
    cloudName: "",
    uploadPreset: "",
    folder: "msa-website",
    maxImageBytes: 10 * 1024 * 1024 // 10 MB hard limit (IMAGES ONLY)
  },

  liveSiteUrl: "../index.html",
  dataBasePath: "data"
};
