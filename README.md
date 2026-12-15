# طوارئ الشبكات

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

## النشر على Vercel أو استضافة خارجية

يتضمن المشروع إعداد Vercel للواجهة الثابتة ووظيفة Express API. يحتاج حفظ البيانات وتسجيل الإدارة إلى قاعدة MySQL/MariaDB ومتغيرات البيئة. راجع [دليل النشر العربي](DEPLOY-AR.md) لإعداد Vercel وقاعدة البيانات والأسرار وترحيلاتها. لا ترفع ملف `.env` أو أسرار الخدمة إلى Git.

Start with the Webdev skill's default-template guide. Platform login, storage, payments and service contracts live in its shared references; read the relevant capability before extending its helper.

`server/_core/publicConfig.ts` exposes only named public runtime values. Private keys stay server-side. The platform serves managed `/manus-storage/` assets; the application does not register a second proxy.

Platform configuration is readable and editable through `webdev.config`. Default settings are initial values, not enforced constraints. The agent may modify the files, commands and configuration or follow the flexible guide for another stack.
