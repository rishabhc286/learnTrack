/** True only in the demo build (npm run build:demo), which runs without the API or sign-in. */
export const DEMO = import.meta.env.VITE_DEMO === 'true';
