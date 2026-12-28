import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";

let recaptchaVerifier = null;
let recaptchaContainerEl = null;
let confirmationResult = null;

// DEVELOPMENT DEMO ONLY:
// Disable app verification only in dev mode, or when explicitly opted in via VITE_FIREBASE_TEST_OTP=true.
export const isFirebaseTestOtpMode =
  import.meta.env.DEV || import.meta.env.VITE_FIREBASE_TEST_OTP === "true";

if (isFirebaseTestOtpMode) {
  auth.settings.appVerificationDisabledForTesting = true;
}

export const resetOtpSession = () => {
  confirmationResult = null;
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors if the container was already unmounted.
    }
    recaptchaVerifier = null;
    recaptchaContainerEl = null;
  }
};

export const sendTestOtp = async (mobileNumber) => {
  const phoneNumber = `+91${mobileNumber}`;

  if (!/^\d{10}$/.test(mobileNumber)) {
    throw new Error("Enter a valid 10-digit mobile number.");
  }

  const container = document.getElementById("recaptcha-container");
  if (!container) {
    throw new Error("Verification container is not ready. Please try again.");
  }

  // Recreate the verifier if the page remounted (e.g., switching between farmer and customer registration).
  if (!recaptchaVerifier || recaptchaContainerEl !== container) {
    resetOtpSession();
    recaptchaVerifier = new RecaptchaVerifier(auth, container, {
      size: "normal",
    });
    recaptchaContainerEl = container;
  }

  try {
    confirmationResult = await signInWithPhoneNumber(
      auth,
      phoneNumber,
      recaptchaVerifier
    );
    return true;
  } catch (error) {
    resetOtpSession();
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
