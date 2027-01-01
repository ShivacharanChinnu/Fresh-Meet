// Delivers one-time codes. Development logs them to the server terminal.
// Production has no provider wired in yet, so phone sign-in stays hidden there until one is added below.
export function smsConfigured(): boolean {
  return process.env.NODE_ENV !== "production";
}

export async function sendOtpSms(phone: string, code: string): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[Taaza dev] OTP for ${phone}: ${code}\n`);
    return;
  }
  throw new Error("No SMS provider is configured for production");
}
