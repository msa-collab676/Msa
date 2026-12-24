/**
 * My Story Abroad (MSA) — Zero-Build Configuration Template (Supabase Free Tier)
 * Copy to js/config.js and fill in your Supabase Project URL and Anon Key
 * (Supabase Dashboard -> Settings -> API).
 *
 * NOTE: Do NOT put the service_role key here! Only the public "anon" key.
 * Do NOT use .env / import.meta.env (zero-build static HTML/JS).
 */
export const MSA_CONFIG = {
  // Set false to force offline Local JSON Preview mode even if keys are filled
  useSupabase: true,

  // Supabase Free Tier config (Dashboard -> Project Settings -> API)
  supabase: {
    url: "",
    anonKey: ""
  },

  // Optional Cloudinary unsigned upload (IMAGES ONLY, max 10 MB)
  // Keep videos as local assets/ paths, Mixkit/CDN MP4 URLs, or YouTube URLs.
  cloudinary: {
    cloudName: "",
    uploadPreset: "",
    folder: "msa-website",
    maxImageBytes: 10 * 1024 * 1024 // 10 MB
  },

  // Live site / root preview link from admin/ pages
  liveSiteUrl: "../index.html",
  dataBasePath: "data"
};
