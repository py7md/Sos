import { createApplication } from "../server/_core/application";

// Vercel routes /api/* to this catch-all function; the existing Express router
// retains its /api/... paths so the client does not need URL changes.
const app = createApplication();

export default app;
