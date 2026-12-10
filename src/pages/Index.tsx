import { BlogImage } from "@/components/BlogImage";
import { blogPosts as blogCatalog } from "@/lib/blog";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DecorativeVideo } from "@/components/DecorativeVideo";
import "@/mobile-performance.css";
import { CheckoutModal } from "@/components/CheckoutModal";
import { generateReading, NumerologyReading } from "@/lib/numerology";
import { useToast } from "@/hooks/use-toast";
import LanguageTranslator from "@/components/LanguageTranslator";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Activity,
  Briefcase,
  Calendar as CalendarIcon,
  CheckCircle2,
  Compass,
  Crown,
  Fingerprint,
  Gem,
  Gift,
  Hash,
  HeartHandshake,
  Lightbulb,
  Lock,
  Moon,
  Music,
  Orbit,
  Palette,
  Scale,
  Shield,
  Sparkles,
  Star,
  StarHalf,
  VenetianMask,
  Zap,
  ChevronRight,
  Unlock,
  Menu,
  X,
  BookOpen,
  Check,
  ShieldCheck,
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { generateFreeReportFromDob, FreeNumerologyReport } from "@/lib/numerology";
import { ReviewsSection } from "@/components/ReviewsSection";
import { Footer } from "@/components/Footer";
import { FAQ } from "@/components/FAQ";
import { postNumGuru } from "@/lib/numguruApi";

const ResultPreview = lazy(() => import("@/components/ResultPreview"));

type AppState = "landing" | "preview";

const Index = () => {
  const { symbol, amount, originalAmount, currency } = useCurrency();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  const latestPosts = blogCatalog.slice(0, 6);

  const scrollToTop = () => {
    const topElement = document.getElementById("top");
    if (topElement) {
      topElement.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (!api) return;

    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap());

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });

    const intervalId = setInterval(() => {
      api.scrollNext();
    }, 4000);

    return () => clearInterval(intervalId);
  }, [api]);
  // --- Synchronous Initial Data Extraction ---
  const getInitialData = () => {
    if (typeof window === "undefined") return { state: "landing" as AppState, reading: null, isUnlocked: false };

    // 1. Try URL parameters (highest priority)
    const params = new URLSearchParams(window.location.search);
    const v = params.get("v");
    const sharedData = params.get("data");

    if (v || sharedData) {
      try {
        let name = "";
        let dob = new Date();
        if (v) {
          const decodedRaw = decodeURIComponent(atob(v));
          const [n, d] = decodedRaw.split("|");
          name = n;
          dob = new Date(parseInt(d));
        } else if (sharedData) {
          const decoded = JSON.parse(atob(sharedData));
          name = decoded.n;
          dob = new Date(decoded.d);
        }

        if (name && dob) {
          return {
            state: "preview" as AppState,
            reading: generateReading(name, dob),
            isUnlocked: false,
            isFromUrl: true
          };
        }
      } catch (e) {
        console.error("URL parse error", e);
      }
    }

    // 2. Try localStorage
    const saved = localStorage.getItem("numerology_session");
    if (saved) {
      try {
        const { reading: savedReading, state: savedAppState } = JSON.parse(saved);
        if (savedReading) {
          savedReading.dob = new Date(savedReading.dob);
          return {
            state: (savedAppState as AppState) || "landing",
            reading: savedReading,
            isUnlocked: false
          };
        }
      } catch (e) {
        console.error("Storage parse error", e);
      }
    }

    return { state: "landing" as AppState, reading: null, isUnlocked: false };
  };

  const initial = useMemo(() => getInitialData(), []);

  const [state, setState] = useState<AppState>(initial.state);
  const [reading, setReading] = useState<NumerologyReading | null>(initial.reading);
  const [isUnlocked, setIsUnlocked] = useState(initial.isUnlocked);
  const [reportToken, setReportToken] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [fullDob, setFullDob] = useState<Date | undefined>(undefined);
  const [sampleDob, setSampleDob] = useState<Date | undefined>(undefined);
  const [isSampleDobOpen, setIsSampleDobOpen] = useState(false);
  const [isFullDobOpen, setIsFullDobOpen] = useState(false);
  const [isSampleResultOpen, setIsSampleResultOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [freeReport, setFreeReport] = useState<FreeNumerologyReport | null>(null);

  const { toast } = useToast();

  const today = useMemo(() => new Date(), []);
  const minDob = useMemo(() => new Date(1900, 0, 1), []);

  const [isBrowseOpen, setIsBrowseOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const sections = [
    { id: "top", label: "Home", icon: Moon },
    { id: "insights", label: "Cosmic Insights", icon: Orbit },
    { id: "samples", label: "Free Sample", icon: Sparkles },
    { id: "premium-form-container", label: "Personal Audit", icon: Fingerprint },
    { id: "remedies", label: "Sacred Remedies", icon: Sparkles },
    { id: "what-is-numerology", label: "The Science", icon: BookOpen },
    { id: "how-it-works", label: "How It Works", icon: Activity },
    { id: "cta", label: "Final Reveal", icon: Crown },
  ];

  const scrollToSection = (id: string) => {
    setIsBrowseOpen(false);
    document.body.style.overflow = "auto";

    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      const top = window.scrollY + element.getBoundingClientRect().top - 80;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  };

  // Lock body scroll when Browse is open
  useEffect(() => {
    if (isBrowseOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isBrowseOpen]);

  useEffect(() => {
    // Enforce Dark Mode Only
    document.documentElement.classList.add("dark");

    // Handle URL cleanup and toast after synchronous load
    const params = new URLSearchParams(window.location.search);
    if (params.get("v") || params.get("data")) {
      window.history.replaceState({}, document.title, window.location.pathname);
      if (reading) {
        toast({
          title: "Cosmic Report Loaded! ✨",
          description: `Welcome back, ${reading.name}. Your unique vibration has been restored.`,
        });
      }
    }
  }, [reading, toast]);



  // A saved browser state never grants paid access; the server validates the token on each load.
  useEffect(() => {
    if (reading) {
      localStorage.setItem("numerology_session", JSON.stringify({
        reading,
        state
      }));
    }
  }, [reading, state]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('access') ||
      localStorage.getItem('numguru_report_token');
    if (!token) return;
    let active = true;
    postNumGuru<{ name: string; dob: string }>('/api/report-access', { token })
      .then((report) => {
        if (!active) return;
        setReading(generateReading(report.name, new Date(`${report.dob}T12:00:00`)));
        setState('preview');
        setReportToken(token);
        setIsUnlocked(true);
        localStorage.setItem('numguru_report_token', token);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('numguru_report_token');
        setReportToken(null);
        setIsUnlocked(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const pending = localStorage.getItem('numguru_pending_payment');
    if (!pending) return;
    let active = true;
    try {
      const payment = JSON.parse(pending) as Record<string, string>;
      postNumGuru<{ reportToken: string }>('/api/verify-payment', payment)
        .then(({ reportToken: token }) => postNumGuru<{ name: string; dob: string }>(
          '/api/report-access', { token },
        ).then((report) => ({ token, report })))
        .then(({ token, report }) => {
          if (!active) return;
          localStorage.removeItem('numguru_pending_payment');
          localStorage.setItem('numguru_report_token', token);
          setReading(generateReading(report.name, new Date(`${report.dob}T12:00:00`)));
          setReportToken(token);
          setIsUnlocked(true);
          setState('preview');
        })
        .catch(() => { /* Keep the payment response for another retry or support. */ });
    } catch {
      localStorage.removeItem('numguru_pending_payment');
    }
    return () => { active = false; };
  }, []);

  // Handle auto-scroll to top when transitioning to preview state
  useEffect(() => {
    if (state === "preview") {
      document.body.style.overflow = "auto"; // Force reset body overflow
      window.scrollTo({ top: 0, behavior: "instant" });
      // Extra safety: some browsers need a small delay after render
      const timeoutId = setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
        document.body.style.overflow = "auto";
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [state]);

  const handleReset = () => {
    localStorage.removeItem("numerology_session");
    localStorage.removeItem("numguru_report_token");
    setReading(null);
    setIsUnlocked(false);
    setReportToken(null);
    setLeadId(null);
    setState("landing");
    setFullName("");
    setFullDob(undefined);
    scrollToTop();
  };

  // Removed toggleTheme to enforce dark mode only

  const handleFormSubmit = (name: string, dob: Date) => {
    const newReading = generateReading(name, dob);
    setReading(newReading);
    setState("preview");
  };

  const handleSampleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sampleDob) {
      toast({
        title: "Invalid Date",
        description: "Please select a date of birth.",
        variant: "destructive",
      });
      return;
    }

    try {
      await postNumGuru('/api/leads', { source: 'free_sample', dob: format(sampleDob, 'yyyy-MM-dd') });
      const report = generateFreeReportFromDob(sampleDob);
      setFreeReport(report);
      setIsSampleResultOpen(true);
    } catch {
      toast({ title: 'Please try again', description: 'We could not save your form securely.', variant: 'destructive' });
    }
  };

  const handlePaymentSuccess = (token: string, reportName: string) => {
    if (reading) setReading(generateReading(reportName, reading.dob));
    localStorage.setItem('numguru_report_token', token);
    setReportToken(token);
    setIsUnlocked(true);
    setIsLoading(false);
    setState("preview");
    window.scrollTo({ top: 0, behavior: "instant" });
    toast({
      title: "Report Unlocked! 🎉",
      description: "Your full numerology reading is now unlocked.",
    });
  };

  const handleFullSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const name = fullName.trim();
    if (!name) return;
    if (!fullDob) {
      toast({
        title: "Invalid Date",
        description: "Please select a date of birth.",
        variant: "destructive",
      });
      return;
    }

    try {
      const saved = await postNumGuru<{ leadId: string }>('/api/leads', {
        source: 'premium_form', name, dob: format(fullDob, 'yyyy-MM-dd'),
      });
      setLeadId(saved.leadId);
      setReading(generateReading(name, fullDob));
      setIsCheckoutOpen(true);
    } catch {
      toast({ title: 'Please try again', description: 'We could not save your form securely.', variant: 'destructive' });
    }
  };

  const handleUnlock = () => {
    if (!reading) return;
    setIsCheckoutOpen(true);
  };

  if (state === "landing" || !reading) {
    return (
      <div className="bg-background text-foreground transition-colors duration-300 min-h-screen flex flex-col">
        {/* Vertical Browse Button */}
        <button
          onClick={() => setIsBrowseOpen(true)}
          className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-[60] bg-[#0d000d]/90 backdrop-blur-xl border-l border-y border-secondary/40 py-8 px-2.5 rounded-l-[2rem] group transition-all duration-500 hover:bg-[#1a001a] hover:border-secondary hover:px-4 shadow-[0_0_30px_rgba(234,179,8,0.2)] active:scale-95 flex-col items-center gap-6"
        >
          <div className="flex flex-col gap-1.5 items-center">
            {"BROWSE".split("").map((char, i) => (
              <span key={i} className="text-[12px] font-black text-secondary/70 group-hover:text-secondary transition-colors leading-none tracking-tighter">
                {char}
              </span>
            ))}
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse shadow-[0_0_10px_rgba(234,179,8,0.8)]" />
        </button>

        {/* Mobile Bottom Navigation Bar */}
        <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-4 w-[90vw] max-w-[400px]">
          <button
            onClick={() => setIsBrowseOpen(true)}
            className="flex-1 flex items-center justify-center gap-3 bg-[#0d000d]/90 backdrop-blur-xl border border-secondary/40 py-4 px-6 rounded-2xl text-secondary text-sm font-black uppercase tracking-widest shadow-[0_10px_30px_rgba(0,0,0,0.5)] active:scale-95 transition-all"
          >
            <Compass className="h-5 w-5" />
            Browse
          </button>
          <Link
            to="/blog"
            className="flex-1 flex items-center justify-center gap-3 bg-gradient-to-br from-amber-300 to-amber-600 py-4 px-6 rounded-2xl text-black text-sm font-black uppercase tracking-widest shadow-[0_10px_30px_rgba(234,179,8,0.3)] active:scale-95 transition-all"
          >
            <Orbit className="h-5 w-5" />
            Blogs
          </Link>
        </div>

        {/* Browse Navigation Overlay */}
        <div 
          className={`fixed inset-0 z-[70] transition-all duration-500 ${isBrowseOpen ? "visible opacity-100" : "invisible opacity-0"}`}
        >
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            onClick={() => setIsBrowseOpen(false)}
          />
          
          <div 
              className={`absolute lg:right-0 lg:left-auto lg:inset-y-0 lg:w-full lg:max-w-[340px] inset-x-4 bottom-24 lg:bottom-auto lg:top-0 h-auto max-h-[85vh] lg:max-h-none lg:h-full bg-[#020202] lg:border-l border border-white/5 lg:border-none shadow-2xl transition-all duration-500 ease-out p-6 lg:p-8 flex flex-col rounded-3xl lg:rounded-none ${
                isBrowseOpen 
                  ? "translate-y-0 opacity-100 lg:translate-x-0" 
                  : "translate-y-10 opacity-0 lg:translate-y-0 lg:opacity-100 lg:translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between mb-8 shrink-0">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-secondary">Navigation</span>
                  <h3 className="text-xl lg:text-2xl font-serif font-black text-white tracking-tighter">Explore Index</h3>
                </div>
                <button 
                  onClick={() => setIsBrowseOpen(false)}
                  className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar scroll-smooth flex-grow pb-4">
              {sections.map((section, idx) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className="group flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-300 text-left shrink-0"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/20 group-hover:bg-secondary/10 group-hover:border-secondary/20 group-hover:text-secondary transition-all">
                    <section.icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20 group-hover:text-secondary/60 transition-colors">Section {idx + 1}</span>
                    <span className="text-sm font-bold text-white/60 group-hover:text-white transition-colors">{section.label}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 ml-auto text-white/5 group-hover:text-secondary/40 transition-all group-hover:translate-x-1" />
                </button>
              ))}
            </div>

            <div className="mt-auto pt-8 border-t border-white/5">
              <div className="flex items-center gap-4 text-white/20">
                <Orbit className="h-5 w-5 animate-spin-slow" />
                <span className="text-[10px] font-black uppercase tracking-widest">Aligned with the cosmos</span>
              </div>
            </div>
          </div>
        </div>

        <Dialog open={isSampleResultOpen} onOpenChange={setIsSampleResultOpen}>
          <DialogContent className="w-[95vw] max-w-3xl p-0 border-none bg-transparent shadow-none sm:overflow-hidden overflow-hidden flex flex-col max-h-[90vh]">
            {/* Outer Static Framework - Border & Glow stay here */}
            <div className="relative w-full rounded-[1.5rem] border-2 border-[#D100D1]/40 shadow-[0_0_80px_rgba(0,0,0,0.8)] bg-[#0d000d]/95 backdrop-blur-2xl flex flex-col h-full overflow-hidden">
              <div className="edge-glow z-20 pointer-events-none" />

              {/* Premium Cosmic Background Elements - Fixed position */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-secondary/10 blur-[100px] rounded-full animate-pulse" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[100px] rounded-full" />
              </div>

              {/* Scrollable Content Container */}
              <div className="overflow-y-auto custom-scrollbar relative z-10 p-0 w-full flex-grow">
                <div className="relative px-5 py-6 sm:px-8 sm:py-8">
                  <DialogHeader className="relative text-center mb-4">
                    <div className="reveal-up stagger-1 mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-[8px] sm:text-[9px] font-bold tracking-[0.15em] uppercase text-secondary">
                      <Orbit className="h-3 w-3 fill-current animate-spin-slow" />
                      Mystical Analysis
                    </div>
                    <DialogTitle className="reveal-up stagger-2 text-xl sm:text-4xl font-black tracking-tight leading-tight text-center">
                      Your Numerological <span className="text-gradient-gold">Blueprint</span>
                    </DialogTitle>
                    <DialogDescription className="reveal-up stagger-3 mx-auto mt-2 max-w-lg text-[10px] sm:text-sm leading-relaxed text-white/50">
                      Your cosmic vibration reveals hidden patterns. Based on your birth date, we've decoded your fundamental essence.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12 mb-4">
                    {/* Quick Insight Card - Fixed Mobile Order */}
                    <div className="reveal-up stagger-1 md:col-span-4 group relative overflow-hidden rounded-xl glass-morphism p-4 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.02] hover:border-secondary/30 hover:bg-white/[0.07] hover:shadow-2xl hover:shadow-secondary/10 order-2 md:order-1 flex flex-col">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/20 border border-secondary/30 mb-3 transition-colors duration-500">
                        <Zap className="h-5 w-5 text-secondary" />
                      </div>
                      <h4 className="text-[10px] sm:text-[10px] font-bold uppercase tracking-widest text-secondary/80 mb-1">Micro Hack</h4>
                      <h3 className="text-sm sm:text-sm font-bold text-white mb-2 transition-colors duration-500">Vibrational Micro-Remedy</h3>
                      <p className="text-xs sm:text-[11px] text-white/60 leading-relaxed italic border-l border-secondary/30 pl-3 py-0.5 transition-colors duration-500">
                        “{freeReport?.quickInsight ?? ""}”
                      </p>
                    </div>

                    {/* Life Path Central Card */}
                    <div className="reveal-up stagger-2 md:col-span-4 group relative overflow-hidden rounded-xl bg-gradient-to-b from-secondary/15 to-transparent border border-secondary/30 p-4 transition-all duration-500 hover:-translate-y-2 hover:scale-[1.03] hover:border-secondary/50 hover:shadow-2xl hover:shadow-secondary/20 order-1 md:order-2 flex flex-col justify-center min-h-[160px]">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/15 border border-secondary/25 mb-3 mx-auto md:mx-0 transition-all duration-500">
                        <Fingerprint className="h-5 w-5 text-secondary" />
                      </div>
                      <h4 className="text-[10px] sm:text-[10px] font-bold uppercase tracking-widest text-secondary/80 mb-1 text-center md:text-left">Core Identity</h4>
                      <h3 className="text-base sm:text-base font-black text-white text-center md:text-left transition-all duration-500">Life Path Number</h3>
                      <div className="mt-1 sm:mt-2 flex items-baseline justify-center transition-transform duration-700 ease-out">
                        <span className="text-6xl sm:text-7xl font-black text-gradient-gold drop-shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-all">
                          {freeReport?.lifePath ?? "-"}
                        </span>
                      </div>
                      <div className="mt-2 text-[9px] sm:text-[9px] text-center font-bold tracking-[0.1em] uppercase text-secondary/50 transition-colors duration-500">
                        {[11, 22, 33].includes(Number(freeReport?.lifePath)) ? "MASTER NUMBER" : "DESTINY PATHWAY"}
                      </div>
                    </div>

                    {/* Vibe & Details Column */}
                    <div className="md:col-span-4 flex flex-col gap-3 order-3">
                      {/* Lucky Color */}
                      <div className="reveal-up stagger-3 group relative overflow-hidden rounded-xl glass-morphism p-4 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.02] hover:border-secondary/20 hover:bg-white/5 hover:shadow-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <Palette className="h-4 w-4 text-secondary transition-transform" />
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-secondary/80">Vibrational Match</h4>
                        </div>
                        <div className="flex items-center gap-4">
                          <div
                            className="h-10 w-10 sm:h-10 sm:w-10 rounded-xl border-2 border-white/10 shadow-lg transition-all duration-500"
                            style={{
                              backgroundColor: freeReport?.luckyColor.hex,
                              boxShadow: `0 0 15px ${freeReport?.luckyColor.hex}44`
                            } as React.CSSProperties}
                          />
                          <div>
                            <p className="text-xs sm:text-xs font-bold text-white uppercase tracking-tight transition-colors">{freeReport?.luckyColor.name}</p>
                            <p className="text-[10px] sm:text-[9px] text-white/50 leading-tight mt-0.5 max-w-[140px] transition-colors">{freeReport?.luckyColor.line}</p>
                          </div>
                        </div>
                      </div>

                      {/* Date of Birth */}
                      <div className="reveal-up stagger-4 group relative overflow-hidden rounded-xl glass-morphism p-4 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.02] hover:border-secondary/20 hover:bg-white/5 hover:shadow-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <CalendarIcon className="h-4 w-4 text-secondary transition-transform" />
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-secondary/80">Foundation</h4>
                        </div>
                        <p className="text-base sm:text-base font-black text-white tracking-[0.15em] transition-colors duration-500">{freeReport?.dob}</p>
                      </div>
                    </div>
                  </div>

                  {/* Premium Teaser Sections */}
                  <div className="space-y-4 mb-6">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-px bg-gradient-to-r from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                      <span className="text-sm sm:text-base font-black uppercase tracking-[0.25em] text-gradient-gold drop-shadow-sm">Premium Insights</span>
                      <div className="h-px bg-gradient-to-l from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {freeReport?.premiumTeasers.map((teaser, idx) => (
                        <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-white/5 bg-[#030303]/60 p-5 transition-all duration-500 hover:border-secondary/30 shadow-lg">
                          {/* Razor-thin highlight */}
                          <div className="absolute inset-0 border border-transparent group-hover:border-secondary/10 rounded-[1.5rem] pointer-events-none transition-all duration-500" />

                          <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 rounded-xl bg-secondary/10 border border-secondary/20">
                              <Lock className="h-4 w-4 text-secondary/70" />
                            </div>
                            <h4 className="text-[13px] font-black text-white uppercase tracking-tight truncate">
                              {teaser.title}
                            </h4>
                          </div>
                          <div className="relative">
                            <p className="text-[11px] leading-relaxed text-white/40 select-none px-1 italic blur-[1.2px]">
                              {teaser.content}
                            </p>
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                              <span className="text-[7px] font-black uppercase tracking-[0.2em] text-secondary bg-black/80 px-2 py-1 rounded-full border border-secondary/20 shadow-xl">
                                Unlock Insight
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Core Premium Modules Section */}
                  <div className="space-y-4 mb-10">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="h-px bg-gradient-to-r from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                      <span className="text-sm sm:text-base font-black uppercase tracking-[0.25em] text-gradient-gold drop-shadow-sm text-center">Included in Full Report</span>
                      <div className="h-px bg-gradient-to-l from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {freeReport?.premiumModules.map((module, idx) => {
                        const colorThemes = [
                          { bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-emerald-400" },
                          { bg: "bg-blue-500/10", border: "border-blue-500/20", text: "text-blue-400" },
                          { bg: "bg-pink-500/10", border: "border-pink-500/20", text: "text-pink-400" },
                          { bg: "bg-purple-500/10", border: "border-purple-500/20", text: "text-purple-400" },
                          { bg: "bg-rose-500/10", border: "border-rose-500/20", text: "text-rose-400" },
                          { bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-400" }
                        ];
                        const tags = ["CORE PATH", "DAILY STRATEGY", "CAREER MAP", "SOUL LOGIC", "SUCCESS LOGIC", "BOND SYNERGY"];
                        const c = colorThemes[idx % colorThemes.length];
                        const tag = tags[idx % tags.length];

                        return (
                          <div
                            key={idx}
                            className={`group relative overflow-hidden rounded-[1.5rem] border ${c.border} bg-[#030303] p-5 md:p-6 transition-all duration-500 hover:border-opacity-50 shadow-xl cursor-pointer`}
                            onClick={handleUnlock}
                          >
                            <div className="absolute top-5 right-5 text-[9px] font-black uppercase tracking-widest text-white/30 group-hover:text-white/50 transition-colors">
                              {tag}
                            </div>
                            
                            <div className="flex flex-col h-full">
                              <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${c.border} ${c.bg} group-hover:scale-110 transition-transform duration-500 mb-5`}>
                                <span className={`material-icons-round ${c.text}`}>{module.icon}</span>
                              </div>
                              
                              <div className="space-y-2 flex-grow mb-6">
                                <h4 className="text-[15px] font-black text-white leading-snug pr-4">{module.title}</h4>
                                <p className="text-[12px] text-white/50 leading-relaxed italic">{module.description}</p>
                              </div>
                              
                              <div className={`mt-auto w-full py-2.5 rounded-xl border ${c.border} ${c.bg} flex items-center justify-center gap-2 group-hover:bg-opacity-20 transition-all duration-300`}>
                                <Lock className={`w-3.5 h-3.5 ${c.text}`} />
                                <span className={`text-[10px] font-black uppercase tracking-widest ${c.text}`}>Unlock to Read</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Premium Color Guidance Teaser */}
                  <div className="space-y-4 mb-10">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="h-px bg-gradient-to-r from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                      <span className="text-sm sm:text-base font-black uppercase tracking-[0.25em] text-gradient-gold drop-shadow-sm text-center">Color Alchemy & Guidance</span>
                      <div className="h-px bg-gradient-to-l from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        {
                          title: "Your Power Success Color",
                          description: freeReport?.colorTeasers.description || "The dominant frequency that attracts wealth and opportunities into your life.",
                          icon: "palette",
                          tag: "AURA BOOST",
                          c: { bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-emerald-400" }
                        },
                        {
                          title: "Energy-Draining Colors to Avoid",
                          description: "Colors that disrupt your natural vibration, causing fatigue, bad luck, or stagnation.",
                          icon: "shield",
                          tag: "PROTECTION",
                          c: { bg: "bg-rose-500/10", border: "border-rose-500/20", text: "text-rose-400" }
                        },
                        {
                          title: "Daily Attire Vibration Tuning",
                          description: "What to wear on important days (interviews, dates, investments) to maximize success.",
                          icon: "auto_awesome",
                          tag: "MAGNETIC",
                          c: { bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-400" }
                        }
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className={`group relative overflow-hidden rounded-[1.5rem] border ${item.c.border} bg-[#030303] p-5 md:p-6 transition-all duration-500 hover:border-opacity-50 shadow-xl cursor-pointer`}
                          onClick={handleUnlock}
                        >
                          <div className="absolute top-5 right-5 text-[9px] font-black uppercase tracking-widest text-white/30 group-hover:text-white/50 transition-colors">
                            {item.tag}
                          </div>
                          
                          <div className="flex flex-col h-full">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${item.c.border} ${item.c.bg} group-hover:scale-110 transition-transform duration-500 mb-5`}>
                              <span className={`material-icons-round ${item.c.text}`}>{item.icon}</span>
                            </div>
                            
                            <div className="space-y-2 flex-grow mb-6">
                              <h4 className="text-[15px] font-black text-white leading-snug pr-4">{item.title}</h4>
                              <p className="text-[12px] text-white/50 leading-relaxed italic">{item.description}</p>
                            </div>
                            
                            <div className={`mt-auto w-full py-2.5 rounded-xl border ${item.c.border} ${item.c.bg} flex items-center justify-center gap-2 group-hover:bg-opacity-20 transition-all duration-300`}>
                              <Lock className={`w-3.5 h-3.5 ${item.c.text}`} />
                              <span className={`text-[10px] font-black uppercase tracking-widest ${item.c.text}`}>Unlock to Read</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Premium Number Alignment Teaser */}
                  <div className="space-y-4 mb-10">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="h-px bg-gradient-to-r from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                      <span className="text-sm sm:text-base font-black uppercase tracking-[0.25em] text-gradient-gold drop-shadow-sm text-center">Cosmic Number Alignment</span>
                      <div className="h-px bg-gradient-to-l from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        {
                          title: freeReport?.numberTeasers.friendlyTitle || "Friendly / Lucky Numbers",
                          description: freeReport?.numberTeasers.description || "The numbers that naturally harmonize with your core vibration, bringing flow and ease.",
                          icon: "done_all",
                          tag: "SYNERGY",
                          c: { bg: "bg-blue-500/10", border: "border-blue-500/20", text: "text-blue-400" }
                        },
                        {
                          title: freeReport?.numberTeasers.growthTitle || "Challenging / Trigger Numbers",
                          description: "The numbers that clash with your energy, often causing friction, delays, or misunderstandings.",
                          icon: "warning_amber",
                          tag: "FRICTION",
                          c: { bg: "bg-purple-500/10", border: "border-purple-500/20", text: "text-purple-400" }
                        }
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className={`group relative overflow-hidden rounded-[1.5rem] border ${item.c.border} bg-[#030303] p-5 md:p-6 transition-all duration-500 hover:border-opacity-50 shadow-xl cursor-pointer`}
                          onClick={handleUnlock}
                        >
                          <div className="absolute top-5 right-5 text-[9px] font-black uppercase tracking-widest text-white/30 group-hover:text-white/50 transition-colors">
                            {item.tag}
                          </div>
                          
                          <div className="flex flex-col h-full">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${item.c.border} ${item.c.bg} group-hover:scale-110 transition-transform duration-500 mb-5`}>
                              <span className={`material-icons-round ${item.c.text}`}>{item.icon}</span>
                            </div>
                            
                            <div className="space-y-2 flex-grow mb-6">
                              <h4 className="text-[15px] font-black text-white leading-snug pr-4">{item.title}</h4>
                              <p className="text-[12px] text-white/50 leading-relaxed italic">{item.description}</p>
                            </div>
                            
                            <div className={`mt-auto w-full py-2.5 rounded-xl border ${item.c.border} ${item.c.bg} flex items-center justify-center gap-2 group-hover:bg-opacity-20 transition-all duration-300`}>
                              <Lock className={`w-3.5 h-3.5 ${item.c.text}`} />
                              <span className={`text-[10px] font-black uppercase tracking-widest ${item.c.text}`}>Unlock to Read</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Expanded Cosmic Remedies Library (Brighter & More Premium) */}
                  <div className="relative space-y-8 mb-12">
                    {/* Vibrant Background Glow for Section */}
                    <div className="absolute inset-0 -z-10 bg-secondary/5 blur-[80px] rounded-full opacity-60" />

                    <div className="flex flex-col items-center gap-2 mb-6">
                      <div className="flex items-center w-full gap-4">
                        <div className="h-px bg-gradient-to-r from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                        <span className="text-lg sm:text-xl font-black uppercase tracking-[0.2em] text-gradient-gold drop-shadow-sm">
                          The Sacred Remedies Library
                        </span>
                        <div className="h-px bg-gradient-to-l from-transparent via-secondary/40 to-secondary/60 flex-grow" />
                      </div>
                      <div className="text-center max-w-xl mx-auto px-4 mt-2">
                        <p className="text-[13px] sm:text-[14px] text-white/70 leading-relaxed font-medium italic">
                          Align with the hidden frequencies of your numbers. Explore spiritual rituals, manifestation days, and energy-shifting remedies tailored specifically for your vibrational blueprint.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* 1. Daily Habit */}
                      <div className="group relative overflow-hidden rounded-2xl bg-[#2a002a]/40 border border-white/20 hover:border-secondary/50 transition-all duration-500 hover:shadow-[0_0_30px_rgba(234,179,8,0.15)] flex flex-col h-full p-6">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="mb-4 flex items-center justify-between">
                            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                              <CalendarIcon className="h-5 w-5" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-secondary/60">Ritual Sync</span>
                          </div>
                          <h4 className="text-lg font-sans font-black text-white mb-3 tracking-tight leading-tight">Daily Habit</h4>
                          <p className="text-slate-400 text-sm leading-relaxed mb-6 flex-grow font-medium line-clamp-3">
                            {freeReport?.remedies.habit} {freeReport?.remedies.quickTip}
                          </p>
                          <div className="pt-4 border-t border-white/5 mt-auto">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary hover:text-black transition-all duration-300 cursor-pointer">
                              <Lock className="h-3 w-3" />
                              <span className="drop-shadow-[0_0_5px_rgba(234,179,8,0.3)]">Unlock Full Ritual</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 2. Power Color */}
                      <div className="group relative overflow-hidden rounded-2xl bg-[#2a002a]/40 border border-white/20 hover:border-secondary/50 transition-all duration-500 hover:shadow-[0_0_30px_rgba(234,179,8,0.15)] flex flex-col h-full p-6">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="mb-4 flex items-center justify-between">
                            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                              <Palette className="h-5 w-5" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-secondary/60">Auric Shield</span>
                          </div>
                          <h4 className="text-lg font-sans font-black text-white mb-3 tracking-tight leading-tight">Power Color</h4>
                          <p className="text-slate-400 text-sm leading-relaxed mb-6 flex-grow font-medium line-clamp-3">
                            Wear {freeReport?.remedies.color} tones on {freeReport?.remedies.bestDay}s to amplify your energy field and manifest absolute success.
                          </p>
                          <div className="pt-4 border-t border-white/5 mt-auto">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary hover:text-black transition-all duration-300 cursor-pointer">
                              <Lock className="h-3 w-3" />
                              <span className="drop-shadow-[0_0_5px_rgba(234,179,8,0.3)]">Unlock Full Shield</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3. Cosmic Frequency */}
                      <div className="group relative overflow-hidden rounded-2xl bg-[#2a002a]/40 border border-white/20 hover:border-secondary/50 transition-all duration-500 hover:shadow-[0_0_30px_rgba(234,179,8,0.15)] flex flex-col h-full p-6">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="mb-4 flex items-center justify-between">
                            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                              <Zap className="h-5 w-5" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-secondary/60">Soul Mantra</span>
                          </div>
                          <h4 className="text-lg font-sans font-black text-white mb-3 tracking-tight leading-tight">Cosmic Frequency</h4>
                          <p className="text-slate-400 text-sm leading-relaxed mb-6 flex-grow font-medium line-clamp-3">
                            "{freeReport?.cosmicFrequency.mantra}" - {freeReport?.cosmicFrequency.instruction}
                          </p>
                          <div className="pt-4 border-t border-white/5 mt-auto">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary hover:text-black transition-all duration-300 cursor-pointer">
                              <Lock className="h-3 w-3" />
                              <span className="drop-shadow-[0_0_5px_rgba(234,179,8,0.3)]">Unlock Full Mantra</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-gradient-to-br from-secondary/20 via-secondary/5 to-transparent border border-secondary/30 text-center shadow-2xl relative overflow-hidden group">
                      <div className="absolute inset-0 bg-secondary/5 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
                      <p className="text-[11px] text-white/80 leading-relaxed font-semibold relative z-10 text-center flex items-center justify-center gap-2">
                        <Orbit className="h-4 w-4 text-secondary shrink-0 animate-spin-slow" />
                        Claim Your High-Vibrational Future. Unlock your personalized Manifestation Day, Sacred Ritual Colors, and 12+ cosmic alignment shifts now.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer CTA - Always visible at bottom of modal */}
              <div className="relative z-30 bg-[#0a0518]/90 backdrop-blur-xl border-t border-white/10 p-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-[9px] sm:text-[10px] leading-tight text-white/40 max-w-[280px] text-center sm:text-left">
                  Full name-based analysis included in premium.
                  <div className="mt-0.5 opacity-50 italic">
                    {freeReport?.disclaimer}
                  </div>
                </div>

                <Button
                  className="w-full sm:w-auto gradient-gold text-secondary-foreground shadow-2xl hover:-translate-y-1 transition-all duration-500 px-6 py-4 sm:py-5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] premium-glow glow-pulse group/btn"
                  style={{
                    '--glow-color': `${freeReport?.luckyColor.hex}44`,
                    '--glow-color-bright': `${freeReport?.luckyColor.hex}aa`,
                  } as React.CSSProperties}
                  onClick={() => {
                    setIsSampleResultOpen(false);
                    if (sampleDob) setFullDob(sampleDob);
                    setTimeout(() => {
                      scrollToSection('premium-form-container');
                    }, 300);
                  }}
                  type="button"
                >
                  <Crown className="mr-2 h-4 w-4 sm:h-5 sm:w-5 fill-current transition-transform duration-500 group-hover/btn:rotate-12" />
                  Unlock Premium — {symbol}{amount}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Mobile Menu Overlay */}
        <div
          className={`fixed inset-0 z-[100] transition-all duration-300 md:hidden ${isMobileMenuOpen
            ? "opacity-100 pointer-events-auto visible"
            : "opacity-0 pointer-events-none invisible"
            }`}
        >
          {/* Background */}
          <div className="absolute inset-0 bg-[#050005]" />

          {/* Glow effects */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-60">
            <div className="absolute top-[-5%] right-[-5%] w-[80%] h-[60%] bg-[#D100D1]/20 blur-[130px] rounded-full animate-pulse" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[90%] h-[70%] bg-secondary/15 blur-[160px] rounded-full" />
          </div>

          <div className="absolute inset-0 flex flex-col pt-28 px-6 gap-4 overflow-y-auto custom-scrollbar">
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-6 right-6 p-3 rounded-full bg-secondary/10 border border-secondary/30 text-secondary z-50 hover:bg-secondary/20 transition-all shadow-[0_0_20px_rgba(234,179,8,0.2)]"
            >
              <X className="h-7 w-7" />
            </button>

            {/* Language Selector in Menu */}
            <div className={`transition-all duration-700 delay-100 flex justify-center mb-6 ${isMobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}>
              <LanguageTranslator id="google_translate_element_landing_mobile_menu" isLarge={true} />
            </div>

            <div className="space-y-4 relative z-10 flex-grow">
              {[
                { label: "Try Free Sample", icon: Gift, action: () => { scrollToTop(); setIsMobileMenuOpen(false); } },
                { label: "What is Numerology?", icon: Orbit, href: "#what-is-numerology" },
                { label: "Premium Report", icon: Crown, href: "#premium-report" },
                { label: "User Reviews", icon: Star, href: "/review" },
                { label: "Wisdom Blog", icon: BookOpen, href: "/blog" },
              ].map((item, i) => (
                item.action ? (
                  <button
                    key={i}
                    onClick={item.action}
                    className="w-full flex items-center gap-5 p-5 rounded-2xl bg-[#0d000d] border border-white/5 text-left transition-all active:scale-[0.98] active:bg-secondary/10 group"
                  >
                    <div className="p-3 rounded-xl bg-secondary/5 border border-secondary/20 text-secondary group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <span className="font-bold text-lg text-white/90 group-hover:text-secondary transition-colors uppercase tracking-widest">{item.label}</span>
                  </button>
                ) : item.href.startsWith("#") ? (
                  <a
                    key={i}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-5 p-5 rounded-2xl bg-[#0d000d] border border-white/5 transition-all active:scale-[0.98] active:bg-secondary/10 group"
                  >
                    <div className="p-3 rounded-xl bg-secondary/5 border border-secondary/20 text-secondary group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <span className="font-bold text-lg text-white/90 group-hover:text-secondary transition-colors uppercase tracking-widest">{item.label}</span>
                  </a>
                ) : (
                  <Link
                    key={i}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-5 p-5 rounded-2xl bg-[#0d000d] border border-white/5 transition-all active:scale-[0.98] active:bg-secondary/10 group"
                  >
                    <div className="p-3 rounded-xl bg-secondary/5 border border-secondary/20 text-secondary group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <span className="font-bold text-lg text-white/90 group-hover:text-secondary transition-colors uppercase tracking-widest">{item.label}</span>
                  </Link>
                )
              ))}
            </div>

            <div className="pb-12">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  const element = document.getElementById('premium-form-container');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full flex items-center justify-center gap-4 py-6 rounded-[2rem] bg-secondary text-black font-black uppercase tracking-widest shadow-[0_0_50px_rgba(234,179,8,0.4)]"
              >
                <Crown className="h-7 w-7 fill-black/20" />
                Get Premium Now
              </button>
            </div>
          </div>
        </div>

        {/* Top Navbar */}
        <nav className="w-full fixed top-0 z-50 glass-panel bg-background/70 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-2 group cursor-pointer" onClick={handleReset}>
                <div className="p-1.5 rounded-lg bg-secondary/10 border border-secondary/20 group-hover:bg-secondary/20 transition-all duration-500">
                  <Orbit className="h-6 w-6 text-secondary group-hover:rotate-180 transition-transform duration-1000 ease-in-out" />
                </div>
                <span className="font-bold text-2xl tracking-tighter group-hover:text-secondary transition-colors">NumGuru</span>
              </div>

              <div className="hidden md:flex items-center space-x-6">
                <button className="text-sm font-medium hover:text-secondary px-3 py-1.5 rounded-full hover:bg-secondary/5" onClick={scrollToTop}>Try Free Sample</button>
                <a className="text-sm font-medium hover:text-secondary px-3 py-1.5 rounded-full hover:bg-secondary/5" href="#what-is-numerology">What is Numerology?</a>
                <a className="text-sm font-medium hover:text-secondary px-3 py-1.5 rounded-full hover:bg-secondary/5" href="#premium-report">Premium Report</a>
                <Link className="text-sm font-medium hover:text-secondary px-3 py-1.5 rounded-full hover:bg-secondary/5" to="/review">Reviews</Link>
                <Link className="text-sm font-medium hover:text-secondary px-3 py-1.5 rounded-full hover:bg-secondary/5" to="/blog">Blog</Link>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center">
                  <LanguageTranslator id="google_translate_element_landing" />
                </div>
                <div className="md:hidden flex items-center">
                  <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 rounded-xl bg-secondary/10 border border-secondary/20 text-secondary transition-all"
                  >
                    {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </nav>

        <main id="main-content" className="flex-grow pt-14 md:pt-16">
          <section id="free-sample" className="relative isolate pt-4 pb-12 lg:pt-8 lg:pb-16 overflow-hidden bg-[#0d000d] scroll-mt-20">
            {/* Fallback & Loading State Gradient */}
            <div className="absolute inset-0 z-[-1] bg-gradient-to-br from-[#1a1b3a] via-[#0a0518] to-[#1a1b3a]" />

            <DecorativeVideo
              className="absolute inset-0 z-0 h-full w-full object-cover pointer-events-none transition-opacity duration-1000"
              src="/vidoes/hero%20sec.mp4"
              mobileSrc="/media/backgrounds/hero-mobile.mp4"
              poster="/media/backgrounds/hero-poster.webp"
              priority
            />
            <div className="absolute inset-0 z-10 bg-background/60 dark:bg-background/70 pointer-events-none" />

            <div className="absolute top-20 left-10 w-2 h-2 rounded-full bg-secondary opacity-50 animate-pulse" />
            <div className="absolute bottom-40 right-10 w-4 h-4 rounded-full bg-secondary opacity-30 animate-pulse delay-700" />
            <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl -z-10" />

            <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6 lg:gap-10">
              <div className="flex-1 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-semibold mb-4 border border-border">
                  <CheckCircle2 className="w-4 h-4 text-secondary" />
                  Pythagorean System
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.1] mb-4 tracking-tight">
                  Discover your <span className="text-secondary">Destiny</span> <br className="hidden sm:block" /> through Numbers
                </h1>

                <p className="text-base md:text-lg text-muted-foreground mb-5 max-w-lg mx-auto lg:mx-0">
                  Unlock the secrets of your personality, lucky numbers &amp; colors. Get a full comprehensive report or try a free sample now.
                </p>

                <div
                  className="bg-[#030303]/90 border border-secondary/20 p-5 sm:p-6 rounded-[2rem] shadow-2xl max-w-lg mx-auto lg:mx-0 mb-6 relative overflow-hidden group backdrop-blur-xl transition-all duration-500 hover:border-secondary/40 card-interactive"
                  id="free-sample-card"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
                  }}
                >
                  <div className="absolute -right-10 -top-10 w-32 h-32 bg-secondary/10 rounded-full blur-2xl group-hover:bg-secondary/20 transition-all duration-500" />
                  <div className="flex items-center gap-2 mb-4 relative z-10">
                    <Gift className="h-5 w-5 text-secondary" />
                    <h3 className="font-bold text-lg">Try a Free Sample Reading</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 relative z-10">
                    Enter your birth date to see your lucky number instantly.
                  </p>
                  <form className="flex flex-col sm:flex-row gap-3 relative z-10" onSubmit={handleSampleSubmit}>
                    <div className="relative flex-grow">
                      <Popover open={isSampleDobOpen} onOpenChange={setIsSampleDobOpen}>
                        <PopoverTrigger asChild>
                          <button
                            className="w-full px-4 py-2.5 rounded-lg bg-background border border-input text-foreground text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background text-sm"
                            onClick={() => setIsSampleDobOpen(true)}
                            type="button"
                          >
                            {sampleDob ? format(sampleDob, "dd-MM-yyyy") : "Select date of birth"}
                          </button>
                        </PopoverTrigger>
                        <button
                          aria-label="Open calendar"
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted"
                          onClick={() => setIsSampleDobOpen(true)}
                          type="button"
                        >
                          <CalendarIcon className="h-4 w-4" />
                        </button>
                        <PopoverContent
                          className="w-auto p-0 border-none bg-transparent shadow-none animate-in fade-in zoom-in-95 duration-300 z-[100] max-h-[calc(100vh-140px)] overflow-auto overscroll-contain"
                          align="center"
                          side="bottom"
                          sideOffset={8}
                          onInteractOutside={(e) => e.preventDefault()}
                          onPointerDownOutside={(e) => e.preventDefault()}
                        >
                          <Calendar
                            captionLayout="dropdown"
                            fromYear={1900}
                            toYear={today.getFullYear()}
                            mode="single"
                            selected={sampleDob}
                            defaultMonth={sampleDob || new Date(2000, 0)}
                            onSelect={(d) => {
                              setSampleDob(d);
                              if (d) setIsSampleDobOpen(false);
                            }}
                            disabled={{ before: minDob, after: today }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <button
                      className="whitespace-nowrap px-6 py-2.5 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
                      type="submit"
                    >
                      Show My Number
                    </button>
                  </form>
                  <p className="relative z-10 mt-3 text-[11px] text-muted-foreground">
                    Your birth date is saved to provide this sample. <Link to="/privacy-policy" className="underline hover:text-white">Privacy Policy</Link>
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 justify-center lg:justify-start text-xs font-medium text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <span className="material-icons-round text-secondary text-sm">bolt</span>
                    Instant Results
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="material-icons-round text-secondary text-sm">group</span>
                    10K+ Users
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="material-icons-round text-secondary text-sm">lock</span>
                    Private &amp; Secure
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full max-w-md mx-auto lg:mx-0" id="premium-form-container">
                <div
                  className="bg-[#030303]/95 glass-panel p-5 sm:p-6 rounded-[2rem] shadow-2xl border-2 border-secondary/40 relative transition-all duration-500 hover:border-secondary/70 card-interactive"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
                  }}
                >
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-secondary text-secondary-foreground font-black px-4 py-1 rounded-full text-[11px] shadow-lg border border-white/20 z-30 tracking-wider whitespace-nowrap">
                    FULL PREMIUM REPORT
                  </div>
                  <div className="text-center mb-3 mt-1">
                    <h3 className="text-base font-bold">Comprehensive Analysis</h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Deep dive into your Life Path, Soul Urge &amp; Destiny.</p>
                  </div>

                  <form className="space-y-3" onSubmit={handleFullSubmit}>
                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="fullname">
                        Your Full Legal Name
                      </label>
                      <input
                        className="w-full px-4 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all"
                        id="fullname"
                        placeholder="As per birth certificate"
                        required
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1.5" htmlFor="dob-full">
                        Date of Birth
                      </label>
                      <div className="relative">
                        <Popover open={isFullDobOpen} onOpenChange={setIsFullDobOpen}>
                          <PopoverTrigger asChild>
                            <button
                              className="w-full px-4 py-2 rounded-lg bg-background border border-input text-foreground text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all"
                              id="dob-full"
                              onClick={() => setIsFullDobOpen(true)}
                              type="button"
                            >
                              {fullDob ? format(fullDob, "dd-MM-yyyy") : "Select date of birth"}
                            </button>
                          </PopoverTrigger>
                          <button
                            aria-label="Open calendar"
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted"
                            onClick={() => setIsFullDobOpen(true)}
                            type="button"
                          >
                            <CalendarIcon className="h-4 w-4" />
                          </button>
                          <PopoverContent
                            className="w-auto p-0 border-none bg-transparent shadow-none animate-in fade-in zoom-in-95 duration-300 z-[100] max-h-[calc(100vh-140px)] overflow-auto overscroll-contain"
                            align="center"
                            side="bottom"
                            sideOffset={8}
                            onInteractOutside={(e) => e.preventDefault()}
                            onPointerDownOutside={(e) => e.preventDefault()}
                          >
                            <Calendar
                              captionLayout="dropdown"
                              fromYear={1900}
                              toYear={today.getFullYear()}
                              mode="single"
                              selected={fullDob}
                              defaultMonth={fullDob || new Date(2000, 0)}
                              onSelect={(d) => {
                                setFullDob(d);
                                if (d) setIsFullDobOpen(false);
                              }}
                              disabled={{ before: minDob, after: today }}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    <div className="bg-muted rounded-lg p-3 text-xs text-muted-foreground flex gap-2 items-start">
                      <span className="material-icons-round text-sm text-secondary mt-0.5">info</span>
                      <p>Full name is required for accurate Pythagorean calculation of your Soul Urge and Expression numbers.</p>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      Your name and birth date are saved for this report. <Link to="/privacy-policy" className="underline hover:text-white">Privacy Policy</Link>
                    </p>

                    <button
                      className="w-full py-3 px-6 rounded-lg gradient-gold text-secondary-foreground font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center gap-2 mt-2"
                      type="submit"
                    >
                      <span className="material-icons-round">lock_open</span>
                      Unlock Full Report
                    </button>

                    <div className="flex items-center justify-between text-xs mt-auto pt-3 border-t border-white/10">
                      {originalAmount !== null && <span className="text-white/40 line-through">{symbol}{originalAmount}</span>}
                      <div className="flex items-center gap-2">
                        {originalAmount !== null && <span className="bg-secondary/20 text-secondary px-1.5 py-0.5 rounded text-[10px] font-bold">90% OFF</span>}
                        <span className="font-bold text-xl text-white">{symbol}{amount}</span>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </section>

          <section className="py-24 relative overflow-hidden bg-[#0d000d]" id="insights">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="flex flex-col items-center justify-center mb-16 gap-6 text-center">
                <div className="flex flex-col items-center">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-[0.3em] mb-6">
                    Ancient Wisdom
                  </div>
                  <h2 className="text-4xl md:text-5xl font-sans font-black text-white tracking-tight leading-tight">
                    Cosmic <span className="text-secondary italic">Insights</span>
                  </h2>
                </div>
              </div>

              <Carousel
                opts={{
                  align: "start",
                  loop: true,
                  dragFree: false,
                }}
                plugins={[
                  Autoplay({
                    delay: 4000,
                    stopOnInteraction: false,
                    stopOnMouseEnter: false,
                  }),
                ]}
                className="w-full relative px-2 md:px-14"
              >
                <CarouselContent className="py-4 -ml-4">
                  {latestPosts.map((post, i) => (
                    <CarouselItem key={i} className="pl-4 md:basis-1/3 sm:basis-1/2 basis-full">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="group relative overflow-hidden rounded-[2rem] border border-white/5 bg-white/[0.02] transition-all duration-500 hover:border-secondary/30 hover:bg-white/[0.05] flex flex-col h-full"
                      >
                        <div className="aspect-[16/10] overflow-hidden grayscale-[0.3] group-hover:grayscale-0 transition-all duration-700 shrink-0">
                          <BlogImage src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2s]" sizes="(min-width: 1024px) 50vw, 100vw" />
                        </div>
                        <div className="p-6 flex flex-col items-center text-center flex-grow">
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-secondary/60 mb-3 block">{post.category}</span>
                          <h3 className="text-lg font-bold text-white mb-3 group-hover:text-secondary transition-colors line-clamp-2 leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-slate-400 text-sm line-clamp-2 leading-relaxed mb-5 font-medium flex-grow">
                            {post.excerpt}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-3 w-full">
                            <div className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-600 text-black font-black text-[9px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_15px_rgba(234,179,8,0.3)] hover:shadow-[0_0_25px_rgba(234,179,8,0.5)]">
                              Read More <ChevronRight className="h-3 w-3" />
                            </div>
                            <Link
                              to="/blog"
                              onClick={(e) => e.stopPropagation()}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-secondary/60 text-secondary font-black text-[9px] uppercase tracking-widest hover:bg-secondary hover:text-black hover:scale-105 active:scale-95 transition-all duration-300 shadow-[0_0_10px_rgba(234,179,8,0.1)] hover:shadow-[0_0_20px_rgba(234,179,8,0.4)]"
                            >
                              Magic Blogs <ChevronRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      </Link>
                    </CarouselItem>
                  ))}
                </CarouselContent>

                {/* Golden highlighted side arrows - always visible and enabled */}
                <CarouselPrevious
                  disabled={false}
                  className="absolute left-3 md:left-2 top-[52%] md:top-1/2 -translate-y-1/2 bg-gradient-to-br from-amber-300 to-amber-600 text-black border-none h-10 w-10 md:h-11 md:w-11 rounded-full shadow-[0_0_25px_rgba(234,179,8,0.5)] opacity-50 hover:opacity-100 active:opacity-100 transition-all duration-300 z-30"
                />
                <CarouselNext
                  disabled={false}
                  className="absolute right-3 md:right-2 top-[52%] md:top-1/2 -translate-y-1/2 bg-gradient-to-br from-amber-300 to-amber-600 text-black border-none h-10 w-10 md:h-11 md:w-11 rounded-full shadow-[0_0_25px_rgba(234,179,8,0.5)] opacity-50 hover:opacity-100 active:opacity-100 transition-all duration-300 z-30"
                />
              </Carousel>

              <div className="mt-16 flex justify-center">
                <Link
                  to="/blog"
                  className="group flex items-center gap-3 px-10 py-5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 text-black font-black transition-all duration-300 text-[11px] uppercase tracking-[0.25em] shadow-[0_0_30px_rgba(234,179,8,0.3)] hover:scale-105 active:scale-95 hover:shadow-[0_0_50px_rgba(234,179,8,0.5)]"
                >
                  Explore Full Library
                  <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </section>

          <section className="py-16 md:py-20 relative overflow-hidden" id="samples">
            {/* Background Video & Black Overlay */}
            <div className="absolute inset-0 z-0">
              <DecorativeVideo src="/vidoes/gradient 2.mp4" mobileSrc="/media/backgrounds/gradient-2-mobile.mp4" poster="/media/backgrounds/gradient-2-poster.webp" className="w-full h-full" />
              <div className="absolute inset-0 bg-black/60" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="text-center mb-12">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[9px] font-black uppercase tracking-[0.3em] mb-6 shadow-2xl">
                  Cosmic Preview
                </div>
                <h2 className="text-4xl md:text-5xl font-sans font-black mb-4 text-white tracking-tighter leading-none">
                  Try Your <span className="text-secondary italic drop-shadow-[0_0_20px_rgba(234,179,8,0.4)]">Free Sample</span>
                </h2>
                <p className="text-slate-400 max-w-xl mx-auto text-lg leading-relaxed font-semibold">
                  Stop guessing. Get an instant, high-vibrational snapshot of your numeric DNA. Accurate, fast, and 100% free.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                <div className="group relative p-5 rounded-2xl bg-[#2a002a]/40 backdrop-blur-md border border-white/20 transition-all duration-500 hover:-translate-y-2 hover:border-secondary/50 hover:shadow-[0_20px_40px_rgba(234,179,8,0.1)] overflow-hidden flex flex-col text-left">
                  <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-12 h-12 shrink-0 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center group-hover:scale-110 group-hover:bg-secondary group-hover:text-black transition-all duration-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                        <Hash className="h-6 w-6 text-secondary group-hover:text-black transition-colors" />
                      </div>
                      <div className="pt-0.5">
                        <div className="inline-block px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[8px] font-black uppercase tracking-[0.1em] mb-1.5 border border-secondary/20">
                          Vibration 01
                        </div>
                        <h3 className="text-lg md:text-xl font-sans font-black text-white tracking-tight">Life Path Number</h3>
                      </div>
                    </div>

                    <p className="text-slate-400 mb-6 leading-relaxed font-medium text-sm">
                      The core frequency of your soul. Reveals the innate strengths and the 'Divine Path' you were born to conquer.
                    </p>

                    <div className="w-full h-px bg-white/5 mb-8" />

                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Instant Reveal</span>
                    </div>
                  </div>
                </div>

                <div className="group relative p-5 rounded-2xl bg-[#2a002a]/40 backdrop-blur-md border border-white/20 transition-all duration-500 hover:-translate-y-2 hover:border-secondary/50 hover:shadow-[0_20px_40px_rgba(234,179,8,0.1)] overflow-hidden flex flex-col text-left">
                  <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-12 h-12 shrink-0 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center group-hover:scale-110 group-hover:bg-secondary group-hover:text-black transition-all duration-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                        <Zap className="h-6 w-6 text-secondary group-hover:text-black transition-colors" />
                      </div>
                      <div className="pt-0.5">
                        <div className="inline-block px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[8px] font-black uppercase tracking-[0.1em] mb-1.5 border border-secondary/20">
                          Vibration 02
                        </div>
                        <h3 className="text-lg md:text-xl font-sans font-black text-white tracking-tight">Micro-Remedy</h3>
                      </div>
                    </div>

                    <p className="text-slate-400 mb-6 leading-relaxed font-medium text-sm">
                      Instant alignment hacks to clear energy blocks. Daily rituals to keep your vibration high and attract luck.
                    </p>

                    <div className="w-full h-px bg-white/5 mb-8" />

                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Locked Inside</span>
                    </div>
                  </div>
                </div>

                <div className="group relative p-5 rounded-2xl bg-[#2a002a]/40 backdrop-blur-md border border-white/20 transition-all duration-500 hover:-translate-y-2 hover:border-secondary/50 hover:shadow-[0_20px_40px_rgba(234,179,8,0.1)] overflow-hidden flex flex-col text-left">
                  <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10">
                    <div className="flex items-start gap-4 mb-6">
                      <div className="w-12 h-12 shrink-0 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center group-hover:scale-110 group-hover:bg-secondary group-hover:text-black transition-all duration-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                        <Palette className="h-6 w-6 text-secondary group-hover:text-black transition-colors" />
                      </div>
                      <div className="pt-0.5">
                        <div className="inline-block px-2 py-0.5 rounded-full bg-secondary/10 text-secondary text-[8px] font-black uppercase tracking-[0.1em] mb-1.5 border border-secondary/20">
                          Vibration 03
                        </div>
                        <h3 className="text-lg md:text-xl font-sans font-black text-white tracking-tight">Vibrational Color</h3>
                      </div>
                    </div>

                    <p className="text-slate-400 mb-6 leading-relaxed font-medium text-sm">
                      The exact color frequencies that resonate with your numeric DNA. Use them to amplify your presence daily.
                    </p>

                    <div className="w-full h-px bg-white/5 mb-8" />

                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Daily Hacks</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Premium Report Showcase Section - REVAMPED */}
          <section id="premium-report" className="py-20 md:py-32 relative overflow-hidden bg-[#0d000d] scroll-mt-20">
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-[10%] left-[-5%] w-[50%] h-[50%] bg-secondary/15 rounded-full blur-[140px] opacity-40 animate-pulse" />
              <div className="absolute bottom-[10%] right-[-5%] w-[40%] h-[40%] bg-red-900/20 rounded-full blur-[120px] opacity-30 animate-pulse delay-1000" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="text-center mb-20">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-[0.4em] mb-8">
                  The Full Access Experience
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-7xl font-sans font-black mb-6 md:mb-8 text-white tracking-tight leading-[1.1] md:leading-[0.9]">
                  What's Inside Your <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary via-red-500 to-secondary italic">Premium Report?</span>
                </h2>
                <p className="text-slate-400 max-w-2xl mx-auto text-lg md:text-xl leading-relaxed font-medium">
                  We don't just give you numbers. We give you a <span className="text-white">strategic life-guide</span> designed to help you navigate every challenge with divine clarity.
                </p>
              </div>

              <div className="flex items-center gap-6 mb-12 mt-16">
                 <div className="h-px bg-white/10 flex-grow" />
                 <span className="text-xl md:text-2xl font-black uppercase tracking-[0.2em] text-[#FF00FF]">Premium Insights</span>
                 <div className="h-px bg-white/10 flex-grow" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: "One habit blocking your growth",
                    description: "Discover the specific subconscious pattern that acts as an 'anchor' preventing your natural career and personal expansion.",
                    insight: "INSIGHT 1"
                  },
                  {
                    title: "Inner conflict you face quietly",
                    description: "Identify the hidden dissonance between your desires and actions, and learn precisely how to harmonize your internal state.",
                    insight: "INSIGHT 2"
                  },
                  {
                    title: "Why you feel misunderstood",
                    description: "Understand the 'Vibrational Gap' between how you perceive yourself and how the world sees you, to improve every connection.",
                    insight: "INSIGHT 3"
                  },
                  {
                    title: "Decision-making patterns",
                    description: "Map your unique logic cycle to identify where you've compromised in the past and how to make 'Life-Correcting' choices.",
                    insight: "INSIGHT 4"
                  },
                  {
                    title: "What drains your energy faster",
                    description: "Uncover specific environments and personality types that clash with your frequency, and learn how to shield your aura.",
                    insight: "INSIGHT 5"
                  },
                  {
                    title: "Practical remedies for balance",
                    description: "Receive actionable, daily micro-rituals designed to recalibrate your energy and attract favorable 'synchronicity' events.",
                    insight: "INSIGHT 6"
                  }
                ].map((item, idx) => (
                  <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-[#3a153a] bg-[#160416] p-6 hover:border-secondary/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.2)] transition-all duration-500 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-[10px] border border-secondary/50 flex items-center justify-center bg-[#2a102a] shadow-[0_0_12px_rgba(234,179,8,0.25)] group-hover:shadow-[0_0_20px_rgba(234,179,8,0.5)] transition-shadow">
                         <Lock className="w-4 h-4 text-secondary" />
                      </div>
                      <span className="text-[10px] font-black text-secondary tracking-widest">{item.insight}</span>
                    </div>
                    
                    <div className="space-y-3 mb-8 flex-grow">
                       <h4 className="text-[17px] font-black text-white leading-snug">{item.title}</h4>
                       <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{item.description}</p>
                    </div>

                    <button 
                      onClick={() => {
                        const element = document.getElementById('premium-form-container');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }}
                      className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary/10 transition-colors w-full md:w-auto self-start"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock to Read
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-6 mb-12 mt-24">
                 <div className="h-px bg-white/10 flex-grow" />
                 <span className="text-xl md:text-2xl font-black uppercase tracking-[0.2em] text-white">
                   Included In <span className="text-[#FF00FF]">Full Report</span>
                 </span>
                 <div className="h-px bg-white/10 flex-grow" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    title: "Your Personal Growth Guidance",
                    description: "A comprehensive 15+ page breakdown of your life purpose, hidden hurdles, and the master plan for your spiritual and material evolution.",
                    icon: <Compass className="w-4 h-4 text-secondary" />,
                    tag: "CORE PATH"
                  },
                  {
                    title: "Do This, Avoid This (Guidance)",
                    description: "Specific, actionable list of behaviors to embrace and patterns to avoid based on your current numeric phase and planetary influences.",
                    icon: <Lightbulb className="w-4 h-4 text-secondary" />,
                    tag: "DAILY STRATEGY"
                  },
                  {
                    title: "Work Style & Career Environment",
                    description: "Discover the specific professional settings where you will naturally excel and the industries that best align with your 'Success Frequency'.",
                    icon: <Briefcase className="w-4 h-4 text-secondary" />,
                    tag: "CAREER MAP"
                  },
                  {
                    title: "Emotional Pattern Decoder",
                    description: "Deep analysis of why you react emotionally the way you do, helping you gain mastery over your reactions and find lasting inner calm.",
                    icon: <Fingerprint className="w-4 h-4 text-secondary" />,
                    tag: "SOUL LOGIC"
                  },
                  {
                    title: "Decision-Making Guide",
                    description: "A tactical manual on how to choose your battles, when to hit the accelerator, and when to step back for maximum strategic advantage.",
                    icon: <Scale className="w-4 h-4 text-secondary" />,
                    tag: "SUCCESS LOGIC"
                  },
                  {
                    title: "Relationship Communication Style",
                    description: "Decode how you naturally connect with others and learn the secret to resolving friction in your most important personal and professional bonds.",
                    icon: <HeartHandshake className="w-4 h-4 text-secondary" />,
                    tag: "BOND SYNERGY"
                  }
                ].map((item, idx) => (
                  <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-[#2a153a] bg-[#0d0416] p-6 hover:border-secondary/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.25)] transition-all duration-500 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-[10px] border border-secondary/40 flex items-center justify-center bg-[#1a0a20] shadow-[0_0_12px_rgba(234,179,8,0.15)] group-hover:shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-shadow">
                         {item.icon}
                      </div>
                      <span className="text-[10px] font-black text-secondary tracking-widest">{item.tag}</span>
                    </div>
                    
                    <div className="space-y-3 mb-8 flex-grow">
                       <h4 className="text-[17px] font-black text-white leading-snug">{item.title}</h4>
                       <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{item.description}</p>
                    </div>

                    <button 
                      onClick={() => {
                        const element = document.getElementById('premium-form-container');
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }}
                      className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary/10 transition-colors w-full md:w-auto self-start"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock to Read
                    </button>
                  </div>
                ))}
              </div>

              {/* Color Alchemy Section */}
              <div className="flex items-center gap-6 mb-12 mt-24">
                 <div className="h-px bg-white/10 flex-grow" />
                 <span className="text-xl md:text-2xl font-black uppercase tracking-[0.2em] text-white">
                   Color <span className="text-[#FF00FF]">Alchemy</span> & Guidance
                 </span>
                 <div className="h-px bg-white/10 flex-grow" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 rounded-[1.5rem] overflow-hidden border border-[#3a153a] shadow-[0_0_30px_rgba(255,0,255,0.1)] group">
                  <BlogImage src="/color_alchemy_side.jpg" alt="Color Alchemy" className="w-full h-full object-cover min-h-[300px] group-hover:scale-105 transition-transform duration-700" sizes="(min-width: 1024px) 50vw, 100vw" />
                </div>
                <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[
                    {
                      title: "Your Power Success Color",
                      description: "Identify the specific wavelength that amplifies your natural charisma and luck, making you more persuasive in important meetings and social events.",
                      icon: <Palette className="w-4 h-4 text-secondary" />,
                      tag: "AURA BOOST"
                    },
                    {
                      title: "Energy-Draining Colors to Avoid",
                      description: "Discover which colors create a 'Vibrational Leak' in your aura, causing unnecessary fatigue and slowing your progress during critical moments.",
                      icon: <Zap className="w-4 h-4 text-secondary" />,
                      tag: "PROTECTION"
                    },
                    {
                      title: "Daily Attire Vibration Tuning",
                      description: "Learn the secret of using colors as 'frequency controllers' to stay grounded, protected, and highly magnetic regardless of the environment.",
                      icon: <Star className="w-4 h-4 text-secondary" />,
                      tag: "MAGNETIC"
                    }
                  ].map((item, idx) => (
                    <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-[#2a153a] bg-[#0d0416] p-6 hover:border-secondary/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.25)] transition-all duration-500 flex flex-col">
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-10 h-10 rounded-[10px] border border-secondary/40 flex items-center justify-center bg-[#1a0a20] shadow-[0_0_12px_rgba(234,179,8,0.15)] group-hover:shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-shadow">
                           {item.icon}
                        </div>
                        <span className="text-[10px] font-black text-secondary tracking-widest">{item.tag}</span>
                      </div>
                      <div className="space-y-3 mb-8 flex-grow">
                         <h4 className="text-[17px] font-black text-white leading-snug">{item.title}</h4>
                         <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{item.description}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const element = document.getElementById('premium-form-container');
                          if (element) { element.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
                        }}
                        className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary/10 transition-colors w-full md:w-auto self-start"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock to Read
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cosmic Number Alignment Section */}
              <div className="flex items-center gap-6 mb-12 mt-24">
                 <div className="h-px bg-white/10 flex-grow" />
                 <span className="text-xl md:text-2xl font-black uppercase tracking-[0.2em] text-white">
                   Cosmic Number <span className="text-[#FF00FF]">Alignment</span>
                 </span>
                 <div className="h-px bg-white/10 flex-grow" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 order-2 lg:order-1">
                  {[
                    {
                      title: "Psychic & Life Path Synergy",
                      description: "Understand how your basic instincts and your higher destiny numbers interact, revealing the 'Master Frequency' that should guide your biggest life decisions.",
                      icon: <Orbit className="w-4 h-4 text-secondary" />,
                      tag: "DEEP SYNC"
                    },
                    {
                      title: "Name & Date of Birth Balancing",
                      description: "Discover if your legal name is in harmony with your birth date, and receive specific corrections to ensure your social presence matches your soul's blueprint.",
                      icon: <Hash className="w-4 h-4 text-secondary" />,
                      tag: "IDENTITY"
                    },
                    {
                      title: "Destiny Number Implementation",
                      description: "A tactical guide on how to 'embody' your destiny number daily, turning theoretical knowledge into a powerful magnet for real-world opportunities.",
                      icon: <Fingerprint className="w-4 h-4 text-secondary" />,
                      tag: "ACTION"
                    }
                  ].map((item, idx) => (
                    <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-[#2a153a] bg-[#0d0416] p-6 hover:border-secondary/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.25)] transition-all duration-500 flex flex-col">
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-10 h-10 rounded-[10px] border border-secondary/40 flex items-center justify-center bg-[#1a0a20] shadow-[0_0_12px_rgba(234,179,8,0.15)] group-hover:shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-shadow">
                           {item.icon}
                        </div>
                        <span className="text-[10px] font-black text-secondary tracking-widest">{item.tag}</span>
                      </div>
                      <div className="space-y-3 mb-8 flex-grow">
                         <h4 className="text-[17px] font-black text-white leading-snug">{item.title}</h4>
                         <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{item.description}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const element = document.getElementById('premium-form-container');
                          if (element) { element.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
                        }}
                        className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary/10 transition-colors w-full md:w-auto self-start"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock to Read
                      </button>
                    </div>
                  ))}
                </div>
                <div className="lg:col-span-1 rounded-[1.5rem] overflow-hidden border border-[#3a153a] shadow-[0_0_30px_rgba(255,0,255,0.1)] group order-1 lg:order-2">
                  <BlogImage src="/cosmic_number_side.jpg" alt="Cosmic Number Alignment" className="w-full h-full object-cover min-h-[300px] group-hover:scale-105 transition-transform duration-700" sizes="(min-width: 1024px) 50vw, 100vw" />
                </div>
              </div>

              {/* Sacred Remedies Library Section */}
              <div id="remedies" className="flex items-center gap-6 mb-12 mt-24">
                 <div className="h-px bg-white/10 flex-grow" />
                 <span className="text-xl md:text-2xl font-black uppercase tracking-[0.2em] text-white">
                   The Sacred <span className="text-[#FF00FF]">Remedies</span> Library
                 </span>
                 <div className="h-px bg-white/10 flex-grow" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1 rounded-[1.5rem] overflow-hidden border border-[#3a153a] shadow-[0_0_30px_rgba(255,0,255,0.1)] group">
                  <BlogImage src="/sacred_remedies_side.jpg" alt="Sacred Remedies Library" className="w-full h-full object-cover min-h-[300px] group-hover:scale-105 transition-transform duration-700" sizes="(min-width: 1024px) 50vw, 100vw" />
                </div>
                <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[
                    {
                      title: "Daily Habit",
                      description: "Identify the specific morning sequences—from the direction you face to the order of tasks—that align your physical body with the day's cosmic vibe.",
                      icon: <CalendarIcon className="w-4 h-4 text-secondary" />,
                      tag: "RITUAL SYNC",
                      btnText: "UNLOCK FULL RITUAL"
                    },
                    {
                      title: "Power Color",
                      description: "Discover the exact color frequencies that act as a shield for your unique aura, protecting you from negative vibrations and amplifying your presence.",
                      icon: <Palette className="w-4 h-4 text-secondary" />,
                      tag: "AURIC SHIELD",
                      btnText: "UNLOCK FULL SHIELD"
                    },
                    {
                      title: "Cosmic Frequency",
                      description: "Receive the sacred Sanskrit seed sounds and mantras that resonate with your birth frequency, clearing mental fog and activating your soul purpose.",
                      icon: <Zap className="w-4 h-4 text-secondary" />,
                      tag: "SOUL MANTRA",
                      btnText: "UNLOCK FULL MANTRA"
                    }
                  ].map((item, idx) => (
                    <div key={idx} className="group relative overflow-hidden rounded-[1.5rem] border border-[#2a153a] bg-[#0d0416] p-6 hover:border-secondary/50 hover:shadow-[0_0_30px_rgba(234,179,8,0.25)] transition-all duration-500 flex flex-col">
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-10 h-10 rounded-[10px] border border-secondary/40 flex items-center justify-center bg-[#1a0a20] shadow-[0_0_12px_rgba(234,179,8,0.15)] group-hover:shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-shadow">
                           {item.icon}
                        </div>
                        <span className="text-[10px] font-black text-secondary tracking-widest">{item.tag}</span>
                      </div>
                      <div className="space-y-3 mb-8 flex-grow">
                         <h4 className="text-[17px] font-black text-white leading-snug">{item.title}</h4>
                         <p className="text-[13px] text-slate-300 leading-relaxed font-medium">{item.description}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const element = document.getElementById('premium-form-container');
                          if (element) { element.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
                        }}
                        className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-[10px] font-black uppercase tracking-widest hover:bg-secondary/10 transition-colors w-full md:w-auto self-start"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {item.btnText}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

                <div className="mt-24 text-center">
                  <button
                    onClick={() => {
                      const element = document.getElementById('premium-form-container');
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                    className="group relative inline-flex items-center gap-2 md:gap-4 px-6 py-3.5 md:px-12 md:py-6 rounded-full overflow-hidden transition-all duration-500 hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(234,179,8,0.3)] animate-pulse-glow"
                  >
                    {/* Golden Gradient Background */}
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600" />

                    {/* Animated Shimmer Shine */}
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer-shine -skew-x-[30deg]" />
                    </div>

                    {/* Button Content */}
                    <div className="relative z-10 flex items-center gap-2 md:gap-3 text-black font-black text-[10px] sm:text-base md:text-lg uppercase tracking-[0.1em] md:tracking-[0.2em]">
                      <Crown className="h-4 w-4 md:h-6 md:w-6 fill-black/20 group-hover:rotate-12 transition-transform duration-500" />
                      <span className="whitespace-nowrap">Get My Premium Report Now</span>
                    </div>

                    {/* Subtle Overlay on Hover */}
                    <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <div className="mt-8 flex flex-col md:flex-row items-center justify-center gap-6 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                    <span className="flex items-center gap-2"><Lock className="h-3 w-3" /> Secure Payment</span>
                    <span className="flex items-center gap-2"><Crown className="h-3 w-3" /> Lifetime Access</span>
                    <span className="hidden md:block h-1 w-1 bg-slate-700 rounded-full" />
                    <span className="text-white">One-Time Payment: {symbol}{amount} Only</span>
                  </div>
                </div>
              </div>
          </section>

          {/* What is Numerology Section - SEO Optimized with Premium Layout */}
          <section id="what-is-numerology" className="relative overflow-hidden bg-[#0d000d] border-y border-white/5 scroll-mt-20">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[40%] h-[60%] bg-red-900/5 rounded-full blur-[120px]" />
            </div>

            <div className="relative max-w-7xl mx-auto flex flex-col md:flex-row items-stretch">
              {/* Left Side: Tall Premium Image */}
              <div className="w-full md:w-[45%] lg:w-[40%] relative min-h-[400px] md:min-h-[650px] overflow-hidden">
                <BlogImage
                  alt="Ancient stone tablet with golden numerology symbols, sacred geometry Metatron's cube, and mystical numbers representing the foundations of numerological science."
                  className="absolute inset-0 w-full h-full object-cover object-center grayscale-[0.2] contrast-[1.1] hover:scale-105 transition-transform duration-[2000ms]"
                  src="/images/what is num.jpg"
                />

                {/* Desktop Side Fade */}
                <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#0d000d] to-transparent hidden md:block" />

                {/* Mobile Mirror Fade (Top & Bottom) */}
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0d000d] via-[#0d000d]/60 to-transparent md:hidden" />
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0d000d] via-[#0d000d]/40 to-transparent md:hidden" />

                {/* Mobile Premium Golden Horizon Lines */}
                <div className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-secondary/50 to-transparent shadow-[0_0_15px_rgba(234,179,8,0.4)] md:hidden" />
                <div className="absolute bottom-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-secondary/50 to-transparent shadow-[0_0_15px_rgba(234,179,8,0.4)] md:hidden" />
              </div>

              {/* Right Side: Content */}
              <div className="flex-1 p-8 md:p-16 lg:p-20 flex flex-col justify-center relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-[0.3em] mb-6 w-fit">
                  Ancient Science
                </div>
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-sans font-black mb-8 text-white tracking-tight leading-tight">
                  What is <span className="text-secondary italic">Numerology?</span>
                </h2>

                <div className="space-y-6 text-slate-300 text-base md:text-lg leading-relaxed">
                  <p>
                    Numerology is the ancient art and science of decoding the hidden language of numbers that governs your life. For over 2,500 years, mystics, philosophers, and scientists have used <strong className="text-secondary" >numerology</strong> to unlock the blueprint of human destiny.
                  </p>
                  <p>
                    Unlike astrology, which looks to the stars, numerology finds meaning in the numbers embedded in your <strong>birth date</strong> and <strong>name</strong>. Every letter carries a vibrational frequency, and when combined, they reveal your <em className="text-white">life path number</em>, personality traits, and even future opportunities.
                  </p>
                  <p>
                    We use the time-tested <strong className="text-secondary">Pythagorean system</strong>—the same mathematical framework that ancient Greek philosophers relied on to understand the cosmos. By converting your name into numbers, we map your soul's <em className="italic text-white">energetic signature</em>.
                  </p>

                  <div className="mt-10 p-6 rounded-2xl bg-white/[0.03] border border-white/5 relative group overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative z-10 flex gap-4">
                      <div className="text-3xl">💡</div>
                      <div>
                        <p className="text-sm md:text-base">
                          <strong className="text-white block mb-1">The Digital DNA of Soul</strong>
                          Just as DNA encodes your biological instructions, numbers encode your spiritual blueprint. Numerology is the key to reading that code and aligning with your natural frequency.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                  <div className="mt-10 flex flex-wrap gap-6 items-center">
                    <a
                      className="group inline-flex items-center gap-2 text-secondary font-black text-sm uppercase tracking-widest hover:text-white transition-colors"
                      href="#how-it-works"
                    >
                      <span>Methodology</span>
                      <div className="w-8 h-px bg-secondary group-hover:w-12 group-hover:bg-white transition-all" />
                    </a>
                    
                    <Link
                      className="group inline-flex items-center gap-2 text-white/60 font-black text-sm uppercase tracking-widest hover:text-secondary transition-colors"
                      to="/blog/name-numerology-how-your-name-shapes-destiny"
                    >
                      <Orbit className="h-4 w-4 text-secondary/40 group-hover:text-secondary group-hover:rotate-90 transition-all" />
                      <span>Deep Dive Guide</span>
                      <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                    </Link>
                  </div>
                </div>
              </div>
          </section>

          <section className="py-24 relative overflow-hidden scroll-mt-20" id="how-it-works">
            {/* Background Video & Black Overlay */}
            <div className="absolute inset-0 z-0">
              <DecorativeVideo src="/vidoes/gradient 1.mp4" mobileSrc="/media/backgrounds/gradient-1-mobile.mp4" poster="/media/backgrounds/gradient-1-poster.webp" className="w-full h-full" />
              <div className="absolute inset-0 bg-black/60" />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="text-center mb-20">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[10px] font-black uppercase tracking-[0.3em] mb-6">
                  The Journey
                </div>
                <h2 className="text-4xl md:text-6xl font-sans font-black mb-6 text-white tracking-tight">
                  How It <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary to-yellow-400">Works</span>
                </h2>
                <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium">
                  Your path from curiosity to clarity takes only <span className="text-white">three simple steps</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
                {/* Connecting Line (Desktop) */}
                <div className="hidden md:block absolute top-[20%] left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-secondary/20 to-transparent z-0" />

                {[
                  {
                    step: "01",
                    title: "Soul DNA Input",
                    desc: "Provide your birth name and date. Our system treats your data as sacred and 100% private.",
                    icon: Fingerprint,
                    benefit: "Instant Identity Sync"
                  },
                  {
                    step: "02",
                    title: "Frequency Mapping",
                    desc: "We apply Pythagorean principles to map your unique vibrational code across the cosmos.",
                    icon: Activity,
                    benefit: "Precision Calculation"
                  },
                  {
                    step: "03",
                    title: "Destiny Reveal",
                    desc: "Unlock your full 20+ page blueprint and start aligning with your true purpose today.",
                    icon: Crown,
                    benefit: "Future Clarity"
                  }
                ].map((item, i) => (
                  <div key={i} className="group relative z-10">
                    <div className="flex flex-col items-center text-center">
                      <div className="relative mb-8">
                        <div className="w-24 h-24 rounded-full bg-black/40 border border-secondary/30 flex items-center justify-center group-hover:border-secondary group-hover:shadow-[0_0_30px_rgba(234,179,8,0.3)] transition-all duration-500 relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <item.icon className="h-10 w-10 text-secondary group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#0d000d] border border-secondary/40 flex items-center justify-center text-secondary text-[10px] font-black group-hover:bg-secondary group-hover:text-black transition-all">
                          {item.step}
                        </div>
                      </div>

                      <h3 className="text-2xl font-sans font-black text-white mb-3 tracking-tight">
                        {item.title}
                      </h3>
                      <p className="text-slate-400 text-base leading-relaxed mb-6 px-4 font-medium">
                        {item.desc}
                      </p>

                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/40 text-[9px] font-black uppercase tracking-widest group-hover:border-secondary/40 group-hover:text-secondary transition-all">
                        <div className="w-1 h-1 rounded-full bg-secondary animate-pulse" />
                        {item.benefit}
                      </div>
                    </div>
                  </div>
                ))}
                </div>
              </div>
            </section>

          <ReviewsSection />
          <FAQ />
          <section className="py-24 relative overflow-hidden bg-[#0d000d]" id="cta">
            {/* Background Video & Black Overlay */}
            <div className="absolute inset-0 z-0">
              <DecorativeVideo src="/vidoes/gradient 3.mp4" mobileSrc="/media/backgrounds/gradient-3-mobile.mp4" poster="/media/backgrounds/gradient-3-poster.webp" className="w-full h-full" />
              <div className="absolute inset-0 bg-black/60" />
            </div>

            <div className="absolute inset-0 pointer-events-none z-0">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-secondary/5 rounded-full blur-[160px]" />
            </div>

            <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary text-[12px] font-black uppercase tracking-[0.4em] mb-10 animate-pulse">
                The Final Revelation
              </div>

              <h2 className="text-3xl sm:text-4xl md:text-7xl font-sans font-black text-white mb-6 md:mb-8 tracking-tighter leading-[1.1] md:leading-none">
                Ready to Uncover Your <br />
                <span className="text-secondary italic">Divine Destiny?</span>
              </h2>

              <p className="text-slate-300 text-lg md:text-xl mb-12 max-w-3xl mx-auto font-medium leading-relaxed">
                Join over <span className="text-white font-black">50,000+ seekers</span> who have decoded their cosmic frequency.
                Your personalized master report is waiting to reveal your path to success, health, and harmony.
              </p>

              <div className="flex flex-col items-center gap-8">
                <button
                  onClick={() => {
                    const element = document.getElementById('premium-form-container');
                    if (element) {
                      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }}
                  className="group relative inline-flex items-center gap-2 md:gap-4 px-6 py-4 md:px-16 md:py-6 rounded-full overflow-hidden transition-all duration-500 hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(234,179,8,0.3)] animate-pulse-glow"
                >
                  {/* Golden Gradient Background */}
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600" />

                  {/* Animated Shimmer Shine */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer-shine -skew-x-[30deg]" />
                  </div>

                  {/* Button Content */}
                  <div className="relative z-10 flex items-center gap-2 md:gap-3 text-black font-black text-xs sm:text-lg md:text-2xl uppercase tracking-[0.05em] md:tracking-tight">
                    <span className="whitespace-nowrap">Get Your Premium Report Now</span>
                    <ChevronRight className="w-4 h-4 md:w-6 md:h-6 transition-transform group-hover:translate-x-2" />
                  </div>

                  {/* Subtle Overlay on Hover */}
                  <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>

                <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-4">
                  {[
                    { icon: Lock, text: "100% Privacy Secured" },
                    { icon: Zap, text: "Instant Digital Access" },
                    { icon: Star, text: "Expert Numerology Logic" }
                  ].map((marker, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <marker.icon className="w-5 h-5 text-secondary" />
                      <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">{marker.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
        <CheckoutModal 
          isOpen={isCheckoutOpen} 
          setIsOpen={setIsCheckoutOpen} 
          onSuccess={handlePaymentSuccess}
          readingName={reading?.name || fullName}
          readingDob={reading?.dob || fullDob || null}
          leadId={leadId}
        />
      </div >
    );
  }


  return (
    <>
      <Suspense fallback={<div role="status" className="min-h-screen bg-background text-foreground flex items-center justify-center">Loading your report…</div>}>
      <ResultPreview
        reading={reading}
        isUnlocked={isUnlocked}
        reportToken={reportToken}
        onUnlock={handleUnlock}
        onReset={handleReset}
        isLoading={isLoading}
      />
      </Suspense>
      <CheckoutModal 
        isOpen={isCheckoutOpen} 
        setIsOpen={setIsCheckoutOpen} 
        onSuccess={handlePaymentSuccess}
        readingName={reading.name}
        readingDob={reading.dob}
        leadId={leadId}
      />
    </>
  );
};

export default Index;
