import type { UserValidateEvent } from '@netlify/functions';
import { publicAlertSignupEnabled } from '../../src/lib/alert-signup.js';

export default {
  userValidate(event: UserValidateEvent) {
    if (!publicAlertSignupEnabled) return event.deny();
  },
};
