import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase";

let recaptchaVerifier = null;
let recaptchaContainerEl = null;
let confirmationResult = null;
let demoOtpCode = null;
let demoOtpMobile = null;

// DEVELOPMENT DEMO ONLY:
// Disable app verification only in dev mode, or when explicitly opted in via VITE_FIREBASE_TEST_OTP=true.
export const isFirebaseTestOtpMode =
  import.meta.env.DEV || import.meta.env.VITE_FIREBASE_TEST_OTP === "true";

if (isFirebaseTestOtpMode) {
  auth.settings.appVerificationDisabledForTesting = true;
}

export const resetOtpSession = ({ keepDemo = false } = {}) => {
  confirmationResult = null;
  if (!keepDemo) {
    demoOtpCode = null;
    demoOtpMobile = null;
  }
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

  demoOtpCode = null;
  demoOtpMobile = null;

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
    return { mode: "firebase" };
  } catch (error) {
    const code = error?.code || "";
    const msg = error?.message || "";
    if (
      code === "auth/billing-not-enabled" ||
      msg.includes("billing-not-enabled")
    ) {
      demoOtpCode = String(Math.floor(100000 + Math.random() * 900000));
      demoOtpMobile = mobileNumber;
      resetOtpSession({ keepDemo: true });
      return { mode: "demo", demoCode: demoOtpCode };
    }
    resetOtpSession();
    throw error;
  }
};

export const verifyTestOtp = async (code) => {
  if (!/^\d{6}$/.test(code)) {
    throw new Error("Enter the 6-digit verification code.");
  }

  if (demoOtpCode) {
    if (code !== demoOtpCode) {
      throw new Error("Invalid verification code. Please check the demo OTP.");
    }
    const verifiedPhone = `+91${demoOtpMobile}`;
    demoOtpCode = null;
    demoOtpMobile = null;
    return { user: { phoneNumber: verifiedPhone }, mode: "demo" };
  }

  if (!confirmationResult) {
    throw new Error("Please request an OTP first.");
  }

  const result = await confirmationResult.confirm(code);
  confirmationResult = null;

  await signOut(auth);
  return result;
};
