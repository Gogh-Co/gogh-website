import { normalizeThemes, slimThemes } from '../../app/utils/themeData';

export default defineEventHandler(async (event) => slimThemes(normalizeThemes(await event.$fetch('/api/themes'))));
