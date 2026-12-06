/**
 * Public W3C Web Push (VAPID) configuration for NewsPlot.
 * Safe to commit — only the public key lives here.
 * The matching private key belongs exclusively in GitHub Secrets (`VAPID_PRIVATE_KEY`).
 */
export const VAPID_PUBLIC_KEY = "BAwGDrHu-UFv9ccpvOi0pg0jRdHUrp0PfBpPO2Z5QFjs2dNXJIKYY5yEhFRZ5WW4NuagDH5fZRhryne_s8dMj3Q";
export const VAPID_SUBJECT = "mailto:newsplot-alerts@users.noreply.github.com";
