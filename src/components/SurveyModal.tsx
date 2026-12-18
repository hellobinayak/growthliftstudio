import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

const FORMSPREE_URL = "https://formspree.io/f/mrerjnge";
const CALENDAR_URL =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ3WQLsy4iqUWW3mXx-POE-rP0_oq5fbsQd3BghhvJYwVYXvfPILrApICS1xwGIx5Ws_M_D5T8i8?gv=true";

const TRADES = [
  "Bathroom remodeling",
  "Kitchen remodeling",
  "Windows and doors",
  "Roofing",
  "HVAC or plumbing",
  "Landscaping",
  "Other home service",
];

const JOBS = [
  "0–2 jobs a month",
  "3–6 jobs a month",
  "7–12 jobs a month",
  "12+ jobs a month",
];

const CHALLENGES = [
  "Not enough leads",
  "Leads don't turn into jobs",
  "Busy one month, empty the next",
  "No time for marketing",
];

const ADS = [
  "Yes, and it worked",
  "Yes, but I wasted money",
  "Never tried paid ads",
  "Running ads now",
];

const BUDGETS = [
  "Under $500 a month",
  "$500–$1,500 a month",
  "$1,500–$3,000 a month",
  "$3,000+ a month",
];

const STEP_TITLES = [
  "Where should we send your audit?",
  "Tell us about the business",
  "Where are you today?",
  "Last one: ads and budget",
];

type FormData = {
  name: string;
  email: string;
  phone: string;
  business: string;
  trade: string;
  jobs: string;
  challenge: string;
  ads: string;
  budget: string;
};

const EMPTY: FormData = {
  name: "",
  email: "",
  phone: "",
  business: "",
  trade: "",
  jobs: "",
  challenge: "",
  ads: "",
  budget: "",
};

type Errors = Partial<Record<keyof FormData, string>>;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function sendToFormspree(payload: Record<string, string>) {
  try {
    const res = await fetch(FORMSPREE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function validate(step: number, d: FormData): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (d.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim()))
      e.email = "Enter a valid email address.";
    if (d.phone.replace(/\D/g, "").length < 10)
      e.phone = "Enter a phone number with at least 10 digits.";
  }
  if (step === 1) {
    if (d.business.trim().length < 2) e.business = "Enter your business name.";
    if (!d.trade) e.trade = "Pick the trade that fits best.";
  }
  if (step === 2) {
    if (!d.jobs) e.jobs = "Pick one.";
    if (!d.challenge) e.challenge = "Pick one.";
  }
  if (step === 3) {
    if (!d.ads) e.ads = "Pick one.";
    if (!d.budget) e.budget = "Pick one.";
  }
  return e;
}

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                     */
/* ------------------------------------------------------------------ */

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel";
}) {
  const id = `survey-${props.label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#c8dae8]">
        {props.label}
      </label>
      <input
        id={id}
        type={props.type ?? "text"}
        inputMode={props.inputMode}
        autoComplete={props.autoComplete}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={!!props.error}
        aria-describedby={props.error ? `${id}-err` : undefined}
        className={`w-full rounded-xl border bg-[#0d1b2a] px-4 py-3 text-base text-white placeholder:text-[#5a7a95] outline-none transition-colors focus:border-[#00C2E0] focus:ring-2 focus:ring-[#00C2E0]/30 ${
          props.error ? "border-red-400" : "border-[#1e3a50]"
        }`}
      />
      {props.error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-red-300">
          {props.error}
        </p>
      )}
    </div>
  );
}

function Choice(props: {
  legend: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
  columns?: 1 | 2;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-[#c8dae8]">{props.legend}</legend>
      <div className={`grid gap-2 ${props.columns === 2 ? "sm:grid-cols-2" : "grid-cols-1"}`}>
        {props.options.map((opt) => {
          const selected = props.value === opt;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={selected}
              onClick={() => props.onChange(opt)}
              className={`flex min-h-[48px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2E0] ${
                selected
                  ? "border-[#00C2E0] bg-[#00C2E0]/10 text-white"
                  : "border-[#1e3a50] bg-[#0d1b2a] text-[#c8dae8] hover:border-[#2d5a7a]"
              }`}
            >
              <span>{opt}</span>
              {selected && <Check className="h-4 w-4 shrink-0 text-[#00C2E0]" aria-hidden />}
            </button>
          );
        })}
      </div>
      {props.error && <p className="mt-1.5 text-sm text-red-300">{props.error}</p>}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export default function SurveyModal({ isOpen, onClose }: Props) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(false);

  const partialSent = useRef(false);
  const sendingRef = useRef(false); // blocks double submits even before state updates
  const bodyRef = useRef<HTMLDivElement>(null);

  const set = useCallback(
    (key: keyof FormData) => (value: string) => {
      setData((d) => ({ ...d, [key]: value }));
      setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
    },
    []
  );

  const handleClose = useCallback(() => {
    onClose();
    // Keep answers if they close by accident. Reset only after a finished submission.
    if (done) {
      setTimeout(() => {
        setStep(0);
        setData(EMPTY);
        setDone(false);
        partialSent.current = false;
      }, 300);
    }
  }, [onClose, done]);

  // Lock page scroll while open, and restore it on close or unmount.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Escape closes the modal.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, handleClose]);

  // Move focus to the first field on each step and scroll the card back to the top.
  useEffect(() => {
    if (!isOpen || done) return;
    const t = setTimeout(() => {
      bodyRef.current?.scrollTo({ top: 0 });
      bodyRef.current?.querySelector<HTMLElement>("input, button[aria-pressed]")?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [step, isOpen, done]);

  const payload = (status: "partial" | "complete") => ({
    _subject:
      status === "complete"
        ? `New audit request: ${data.business || data.name}`
        : `Partial lead (step 1 only): ${data.name}`,
    status,
    name: data.name.trim(),
    email: data.email.trim(),
    phone: data.phone.trim(),
    business: data.business.trim(),
    trade: data.trade,
    jobs_per_month: data.jobs,
    biggest_challenge: data.challenge,
    ran_ads_before: data.ads,
    monthly_budget: data.budget,
    _gotcha: "", // spam trap for Formspree
  });

  const next = async () => {
    const found = validate(step, data);
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }

    // Step 1 captured the contact details. Save the lead now so nothing is lost if they quit later.
    if (step === 0 && !partialSent.current) {
      partialSent.current = true;
      void sendToFormspree(payload("partial"));
    }

    if (step < 3) {
      setStep(step + 1);
      return;
    }

    // Final step: submit.
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSubmitError("");
    const ok = await sendToFormspree(payload("complete"));
    sendingRef.current = false;
    setSending(false);
    if (ok) setDone(true);
    else
      setSubmitError(
        "We couldn't send that. Check your connection and try again. If it keeps failing, email binayak@growthliftstudio.in."
      );
  };

  const back = () => {
    setErrors({});
    setSubmitError("");
    setStep((s) => Math.max(0, s - 1));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault(); // Enter key advances the step instead of reloading the page
    void next();
  };

  const fade = reduceMotion
    ? { initial: false as const, animate: {}, exit: {} }
    : {
        initial: { opacity: 0, x: 16 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -16 },
      };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0D1B2A]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Pipeline audit request"
            className="flex max-h-[94dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-3xl border border-[#1e3a50] bg-[#111f30] shadow-2xl sm:rounded-3xl"
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#1e3a50] bg-[#0d1b2a] px-5 py-4">
              <div>
                <p className="text-sm font-bold text-white">Growth Lift Studio</p>
                <p className="text-xs text-[#5a7a95]">
                  {done ? "Request received" : `Question ${step + 1} of 4`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#c8dae8] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2E0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Progress */}
            <div className="h-1 w-full bg-[#1e3a50]">
              <div
                className="h-full bg-[#00C2E0] transition-all duration-300"
                style={{ width: done ? "100%" : `${((step + 1) / 4) * 100}%` }}
              />
            </div>

            {/* Body */}
            <div ref={bodyRef} className="overflow-y-auto px-5 py-6 sm:px-7">
              {done ? (
                <div>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00C2E0]/15">
                      <Check className="h-5 w-5 text-[#00C2E0]" aria-hidden />
                    </span>
                    <div>
                      <h2 className="text-xl font-extrabold text-white">You're in. Pick a time.</h2>
                      <p className="text-sm text-[#c8dae8]">
                        Binayak will review your answers before the call.
                      </p>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-[#1e3a50] bg-white">
                    <iframe
                      src={CALENDAR_URL}
                      title="Book your Pipeline Audit"
                      className="h-[560px] w-full border-0"
                      loading="lazy"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate("/contact");
                    }}
                    className="mt-4 text-sm text-[#00C2E0] underline underline-offset-4 hover:text-white"
                  >
                    Calendar not loading? Open the booking page
                  </button>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={step} {...fade} transition={{ duration: 0.15 }}>
                      <h2 className="mb-1 text-xl font-extrabold text-white sm:text-2xl">
                        {STEP_TITLES[step]}
                      </h2>
                      {step === 0 && (
                        <p className="mb-5 text-sm text-[#5a7a95]">
                          Free 30-minute audit. We'll look at your market and where leads are leaking.
                        </p>
                      )}
                      {step === 3 && (
                        <p className="mb-5 text-sm text-[#5a7a95]">
                          For context: $499 one-time setup, no monthly fees, first 5 appointments free, then 1.5% only
                          when you close a job. Ad spend goes straight to Meta or Google.
                        </p>
                      )}
                      {(step === 1 || step === 2) && <div className="mb-5" />}

                      <div className="space-y-5">
                        {step === 0 && (
                          <>
                            <Field label="Full name" value={data.name} onChange={set("name")} error={errors.name} placeholder="Mike Thompson" autoComplete="name" />
                            <Field label="Work email" type="email" inputMode="email" value={data.email} onChange={set("email")} error={errors.email} placeholder="you@yourbusiness.com" autoComplete="email" />
                            <Field label="Phone number" type="tel" inputMode="tel" value={data.phone} onChange={set("phone")} error={errors.phone} placeholder="(555) 000-0000" autoComplete="tel" />
                          </>
                        )}

                        {step === 1 && (
                          <>
                            <Field label="Business name" value={data.business} onChange={set("business")} error={errors.business} placeholder="Thompson Remodeling" autoComplete="organization" />
                            <Choice legend="What do you mainly do?" options={TRADES} value={data.trade} onChange={set("trade")} error={errors.trade} columns={2} />
                          </>
                        )}

                        {step === 2 && (
                          <>
                            <Choice legend="How many jobs are you booking now?" options={JOBS} value={data.jobs} onChange={set("jobs")} error={errors.jobs} columns={2} />
                            <Choice legend="What's your biggest problem?" options={CHALLENGES} value={data.challenge} onChange={set("challenge")} error={errors.challenge} />
                          </>
                        )}

                        {step === 3 && (
                          <>
                            <Choice legend="Have you run paid ads before?" options={ADS} value={data.ads} onChange={set("ads")} error={errors.ads} columns={2} />
                            <Choice legend="What could you put into ads each month?" options={BUDGETS} value={data.budget} onChange={set("budget")} error={errors.budget} columns={2} />
                          </>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {submitError && (
                    <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                      {submitError}
                    </p>
                  )}

                  <div className="mt-7 flex items-center gap-3">
                    {step > 0 && (
                      <button
                        type="button"
                        onClick={back}
                        disabled={sending}
                        className="flex h-12 items-center gap-2 rounded-xl border border-[#1e3a50] px-4 text-[15px] font-semibold text-[#c8dae8] transition-colors hover:border-[#2d5a7a] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2E0]"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                        Back
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={sending}
                      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#00C2E0] px-5 text-[15px] font-extrabold text-[#0D1B2A] transition-colors hover:bg-[#33d0e8] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {sending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                          Sending
                        </>
                      ) : step < 3 ? (
                        "Continue"
                      ) : (
                        "Send and pick a time"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
