import 'i18next';
import type { Messages } from './ru';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: Messages };
  }
}
