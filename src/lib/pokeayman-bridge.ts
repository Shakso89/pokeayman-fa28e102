import { clearLocalBalls, withoutCatchBalls } from "../components/adventure/model.js";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  streamSpeech,
  requestPersistentStorage,
  getCachedAudio,
  saveCachedAudio,
  getAudioCacheStats,
  clearAudioCache,
  prefetchVocabularySpeechList,
} from "@/lib/vocabulary-speech";
import {
  fetchClassStudents,
  removeStudentFromClass,
  adjustStudentCoins,
  fetchClassActiveGameVocabListIds,
  updateClassActiveGameVocabListIds,
  fetchStudentEnrolledClasses,
} from "@/lib/class-students";

export type Result = { error?: string; name?: string; signedIn?: boolean };

export async function profileName(known?: User | null): Promise<string> {
  const u = known ?? (await supabase.auth.getSession()).data.session?.user ?? null;
  if (!u) return "Teacher";
  const userEmail = u.email?.toLowerCase().trim() || "";
  if (userEmail === "ayman.soliman.cc@gmail.com") return "Ayman";

  const [{ data: roles }, { data: p }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", u.id),
    supabase.from("profiles").select("display_name, role").eq("id", u.id).maybeSingle(),
  ]);
  if (
    roles?.some((r) => r.role === "admin") ||
    (p as any)?.role === "admin" ||
    u.user_metadata?.["role"] === "admin"
  ) {
    return "Ayman";
  }
  const name =
    p?.display_name ||
    (u.user_metadata?.["display_name"] as string) ||
    (u.user_metadata?.["full_name"] as string) ||
    u.email?.split("@")[0] ||
    "Teacher";
  return /^(teacher\s+)?ayman$/i.test(name.trim()) ? `${name.trim()} (Teacher)` : name;
}

let activeSpeechController: AbortController | null = null;

export function setupPokeaymanBridge({
  user,
  queryClient,
}: {
  user: User | null;
  queryClient: any;
}) {
  if (typeof window === "undefined") return;

  window.pokeaymanStop = () => {
    if (activeSpeechController) {
      activeSpeechController.abort();
      activeSpeechController = null;
    }
  };

  window.pokeaymanSpeak = (text: string, level = "P3", volume = 1) => {
    if (activeSpeechController) {
      activeSpeechController.abort();
    }
    activeSpeechController = new AbortController();
    return streamSpeech("/api/vocabulary-speech", text, level, activeSpeechController.signal, volume);
  };

  // Expose permanent audio cache management & trigger persistent storage request
  requestPersistentStorage().catch(() => {});
  (window as any).pokeaymanAudioCache = {
    getCachedAudio,
    saveCachedAudio,
    getAudioCacheStats,
    clearAudioCache,
    requestPersistentStorage,
    prefetchVocabularySpeechList,
  };
  (window as any).pokeaymanPrefetchVoices = prefetchVocabularySpeechList;

  if (import.meta.env.DEV && location.origin === "http://127.0.0.1:4387") {
    try { clearLocalBalls(localStorage); } catch { /* Leave an unreadable cache untouched. */ }
    (window as any).cleanAdventureCache = withoutCatchBalls;
  }
  if(import.meta.env.PROD || location.origin==="http://127.0.0.1:4387"){
    (window as any).openAdventurePreview = async (host: Window, context: Record<string,any>) => {
      const { mountAdventure } = await import("../components/adventure/mount.jsx");
      try {
        const {classSources}=await import("../components/adventure/sources.js");
        const sources=classSources(context.lists||[],context.decks||[],context.quizzes||[]);
        await mountAdventure(host, {...context,sources,cloud:import.meta.env.PROD});
      } catch { host.alert('Adventure is unavailable. Check your class enrollment and sign in again.'); }
    };
  }

  // The iframe owns the class data. Load the teacher workspace only when needed.
  (window as any).mountClassVocabulary = (node: HTMLElement, host: { win: Window; key: string }) => {
    void import("../components/vocabulary/Studio.jsx")
      .then(({ mountClassVocabulary }) => mountClassVocabulary(node, host))
      .catch(() => { node.hidden = true; });
  };
  window.supabaseClient = supabase;
  window.queryClient = queryClient;
  window.fetchClassStudents = fetchClassStudents;
  window.removeStudentFromClass = removeStudentFromClass;
  window.adjustStudentCoins = adjustStudentCoins;
  (window as any).fetchClassActiveGameVocabListIds = fetchClassActiveGameVocabListIds;
  (window as any).updateClassActiveGameVocabListIds = updateClassActiveGameVocabListIds;
  (window as any).fetchStudentEnrolledClasses = fetchStudentEnrolledClasses;
  (window as any).pokeaymanSupabaseUrl =
    import.meta.env.VITE_SUPABASE_URL || "https://czszbdkdvvxeqkublkgi.supabase.co";
  (window as any).pokeaymanSupabaseKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

  const isAdminUser = Boolean(
    user?.email?.toLowerCase().trim() === "ayman.soliman.cc@gmail.com" ||
    user?.user_metadata?.["role"] === "admin"
  );

  window.pokeaymanAuth = {
    supabase,
    userId: user?.id ?? null,
    email: user?.email ?? null,
    isAdmin: isAdminUser,
    getToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
    getProfile: async () => {
      const name = await profileName(user);
      const isAdmin = name === "Ayman" || isAdminUser;
      if (window.pokeaymanAuth) {
        window.pokeaymanAuth.isAdmin = isAdmin;
      }
      return { name, isAdmin };
    },
    signIn: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error)
        return {
          error: error.message.includes("confirm")
            ? "Please confirm your email first (check your inbox)."
            : "Wrong email or password.",
        };
      const signedInName = await profileName(data.user);
      const signedInIsAdmin =
        signedInName === "Ayman" ||
        data.user?.email?.toLowerCase().trim() === "ayman.soliman.cc@gmail.com";
      if (window.pokeaymanAuth) {
        window.pokeaymanAuth.userId = data.user?.id ?? null;
        window.pokeaymanAuth.email = data.user?.email ?? null;
        window.pokeaymanAuth.isAdmin = signedInIsAdmin;
      }
      return { name: signedInName, isAdmin: signedInIsAdmin };
    },
    signUp: async (email, password, name, school) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/classes`,
          data: { display_name: name, school },
        },
      });
      if (error) return { error: error.message };
      return { signedIn: !!data.session };
    },
    signInWithGoogle: async () => {
      let isAndroid = false;
      try {
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const parentParams = window.parent && window.parent !== window ? new URLSearchParams(window.parent.location.search) : null;
          isAndroid = params.get("platform") === "android" ||
                      parentParams?.get("platform") === "android" ||
                      /Android.*wv/i.test(navigator.userAgent) ||
                      Boolean((window as any).Capacitor?.isNativePlatform?.());
        }
      } catch (_) {}

      const redirectToUrl = isAndroid
        ? "https://pokeayman.pokeayman.workers.dev/classes?platform=android"
        : `${window.location.origin}/classes`;

      if (isAndroid) {
        try {
          const { GoogleAuth } = await import("@codetrix-studio/capacitor-google-auth");
          try {
            GoogleAuth.initialize({
              clientId: "264955410811-hdfrt5djn538e61vjn6aog8v1pf5hmdu.apps.googleusercontent.com",
              scopes: ["profile", "email"],
              grantOfflineAccess: true,
            });
          } catch (_) {}
          const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("Native Google Auth timeout")), 4000));
          const googleUser: any = await Promise.race([GoogleAuth.signIn(), timeout]);
          const idToken = googleUser?.authentication?.idToken || googleUser?.idToken;
          if (idToken) {
            const { data: idData, error: idError } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: idToken,
            });
            if (idError) throw idError;
            if (idData?.session) {
              return { name: await profileName() };
            }
          }
        } catch (nativeErr: any) {
          console.warn("Native Google Auth attempt failed, falling back to OAuth:", nativeErr);
        }
      }

      try {
        sessionStorage.setItem("pokeayman-enter-teacher", "1");
      } catch (_) {}

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectToUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        console.error("Google Sign-In Error:", error.message);
        const m = error.message;
        if (/blocked/i.test(m))
          return { error: "Your browser blocked the Google window. Allow pop-ups for this site, then try again." };
        if (/cancel/i.test(m))
          return { error: "The Google window was closed before signing in. Please try again." };
        if (/preview mode|new tab/i.test(m))
          return { error: "Google sign-in doesn't work in this preview. Open the app in a new tab to sign in." };
        if (/provider|not enabled/i.test(m))
          return { error: "Google sign-in isn't switched on yet. Please use email and password for now." };
        return { error: `Google sign-in failed: ${m}` };
      }

      if (data?.url && typeof window !== "undefined") {
        if (isAndroid) {
          try {
            const { Browser } = await import("@capacitor/browser");
            await Browser.open({ url: data.url });
            return {};
          } catch (_) {}
        }
        window.location.href = data.url;
        return {};
      }
      return { name: await profileName() };
    },
    resetPassword: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return error ? { error: error.message } : {};
    },
    signOut: async () => {
      try {
        sessionStorage.removeItem("pokeayman-enter-teacher");
        sessionStorage.removeItem("pokeayman-login-session-id");
        sessionStorage.removeItem("pokeayman-streak-dismissed-session");
        sessionStorage.removeItem("pokeayman-streak-dismissed");
        const transientKey = /(^|:)(auth|session|current|selected|last[-_]?used|return|route|restore|restoration|teacher)(:|$)/i;
        Object.keys(localStorage).filter((k) => transientKey.test(k)).forEach((k) => localStorage.removeItem(k));
      } catch (_) {}
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error("Sign out error:", err);
      } finally {
        if (typeof window !== "undefined") {
          if (window.top && window.top !== window) {
            try {
              window.top.location.replace("/");
              return;
            } catch (_) {}
          }
          window.location.replace("/");
        }
      }
    },
    email: user?.email ?? null,
    getAccount: async () => {
      const { data } = await supabase.auth.getUser();
      const u = data.user;
      if (!u) return null;
      const { data: p } = await supabase
        .from("profiles")
        .select("display_name, school")
        .eq("id", u.id)
        .maybeSingle();
      return {
        email: u.email ?? "",
        displayName: p?.display_name ?? "",
        school: p?.school ?? "",
      };
    },
    updateProfile: async (name, school) => {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) return { error: "Not signed in" };
      const trimmedName = name.trim().slice(0, 80);
      const trimmedSchool = school.trim().slice(0, 120) || null;
      const { error } = await supabase.from("profiles").upsert({
        id: data.user.id,
        display_name: trimmedName,
        school: trimmedSchool,
      });
      if (error) return { error: error.message };
      try {
        await supabase.auth.updateUser({
          data: {
            display_name: trimmedName,
            school: trimmedSchool,
            full_name: trimmedName,
          },
        });
      } catch (_) {}
      const finalName = await profileName();
      return { name: finalName, school: trimmedSchool };
    },
    updatePassword: async (password, currentPassword) => {
      if (!currentPassword || currentPassword.length > 1024)
        return { error: "Enter your current password." };
      if (password.length < 8 || password.length > 1024)
        return { error: "New password must be between 8 and 1024 characters." };
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user?.email)
        return { error: "Sign in again to change your password." };
      const { data: verified, error: verificationError } =
        await supabase.auth.signInWithPassword({
          email: data.user.email,
          password: currentPassword,
        });
      if (verificationError || verified.user?.id !== data.user.id)
        return { error: "Current password is incorrect." };
      const { error } = await supabase.auth.updateUser({
        password,
        current_password: currentPassword,
      });
      return error ? { error: error.message } : {};
    },
  };
}
