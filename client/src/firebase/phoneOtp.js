
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";

let recaptchaVerifier = null;
let confirmationResult = null;

// DEVELOPMENT DEMO ONLY.
// Do not disable app verification in production.
auth.settings.appVerificationDisabledForTesting = true;

export const sendTestOtp = async (mobileNumber) => {
  const phoneNumber = `+91${mobileNumber}`;

  if (!/^\d{10}$/.test(mobileNumber)) {
    throw new Error("Enter a valid 10-digit mobile number.");
  }

  if (!recaptchaVerifier) {
    recaptchaVerifier = new RecaptchaVerifier(
      auth,
      "recaptcha-container",
      { size: "normal" }
    );
  }

  try {
    confirmationResult = await signInWithPhoneNumber(
      auth,
      phoneNumber,
      recaptchaVerifier
    );
    return true;
  } catch (error) {
    recaptchaVerifier.clear();
    recaptchaVerifier = null;
    throw error;
  }
};

export const verifyTestOtp = async (code) => {
  if (!confirmationResult) {
    throw new Error("Please request an OTP first.");
  }

  if (!/^\d{6}$/.test(code)) {
    throw new Error("Enter the 6-digit verification code.");
  }

  const result = await confirmationResult.confirm(code);
  confirmationResult = null;

  await signOut(auth);
  return result;
};
