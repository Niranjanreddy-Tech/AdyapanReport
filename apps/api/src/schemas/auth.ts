import { z } from 'zod';

export const passcodeExchangeBody = z.object({
  passcode: z.string().min(1).max(200),
});

export const patchProfileBody = z.object({
  fullName: z.string().min(1).max(80).trim(),
});

export type PasscodeExchangeBody = z.infer<typeof passcodeExchangeBody>;
export type PatchProfileBody = z.infer<typeof patchProfileBody>;
