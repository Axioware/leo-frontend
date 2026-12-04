export const env = {
  /** Future backend base URL. Unused while the app is frontend-only. */
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
} as const
