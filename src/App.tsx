import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Compass, Home as HomeIcon, User as UserIcon } from 'lucide-react';
import { AddCarModal } from './components/AddCarModal';
import {
  CancelBookingModal,
  NeedHelpModal,
} from './components/BookingActionModals';
import { BookingConfirmationView } from './components/BookingConfirmationView';
import { BookingFlow } from './components/BookingFlow';
import { BookingsView } from './components/BookingsView';
import { BrandLogo } from './components/BrandLogo';
import { HomeView } from './components/HomeView';
import { IllustrationImage } from './components/IllustrationImage';
import { LoadingStateView } from './components/LoadingStateView';
import { LoginView } from './components/LoginView';
import { OpeningSequence } from './components/OpeningSequence';
import { ProfileView } from './components/ProfileView';
import { ScreenGate } from './components/ScreenGate';
import {
  addCarToUser,
  cancelBookingRpc,
  CatalogData,
  fetchCatalog,
  fetchUserBookings,
  findNextFreeSlot,
  getFallbackCatalog,
  loadUserProfile,
  logoutUser,
  removeCarFromUser,
  requestHelpRpc,
  splitUserBookings,
  subscribeLiveUpdates,
  updateProfile,
} from './services/baybookService';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import { SITE_DATA } from './siteData';
import {
  BayId,
  BookingRecord,
  CancellationReasonCode,
  ServiceId,
  UserProfile,
} from './types';

type TabRoute = 'home' | 'book' | 'bookings' | 'profile';

interface BookingPreset {
  dateISO?: string;
  time24?: string;
  carId?: string;
  serviceId?: ServiceId;
  initialStep?: 1 | 2 | 3;
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const userRef = useRef<UserProfile | null>(null);
  userRef.current = user;
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [showOpening, setShowOpening] = useState(true);
  const [activeTab, setActiveTab] = useState<TabRoute>('home');
  const [bookingPreset, setBookingPreset] = useState<BookingPreset | undefined>(
    undefined
  );

  const [catalog, setCatalog] = useState<CatalogData>(() => getFallbackCatalog());
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [nextFreeSlot, setNextFreeSlot] = useState<{
    dateISO: string;
    dateDisplay: string;
    time24: string;
    rawTime: string;
    timeDisplay: string;
    freeCount: number;
    firstFreeBayId: BayId;
  } | null>(null);

  const [liveRevision, setLiveRevision] = useState(0);

  const [confirmedTicket, setConfirmedTicket] = useState<{
    booking: BookingRecord;
    isFresh: boolean;
  } | null>(null);

  const [cancelledRecord, setCancelledRecord] = useState<BookingRecord | null>(null);

  const [showAddCarModal, setShowAddCarModal] = useState(false);
  const [helpModalBooking, setHelpModalBooking] = useState<BookingRecord | null>(null);
  const [cancelModalBooking, setCancelModalBooking] = useState<BookingRecord | null>(
    null
  );

  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [helpSentNotice, setHelpSentNotice] = useState<string | null>(null);

  const triggerBanner = useCallback((msg: string) => {
    setBannerNotice(msg);
    window.setTimeout(() => {
      setBannerNotice((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Load initial Supabase session and catalog, and subscribe to auth state
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      if (!isSupabaseConfigured || !supabase) {
        if (mounted) setIsBootstrapping(false);
        return;
      }

      try {
        const [sessionRes, loadedCatalog] = await Promise.all([
          supabase.auth.getSession(),
          fetchCatalog().catch(() => getFallbackCatalog()),
        ]);

        if (!mounted) return;
        setCatalog(loadedCatalog);

        const sessionUser = sessionRes.data.session?.user;
        if (sessionUser) {
          const profile = await loadUserProfile(sessionUser);
          if (mounted) setUser(profile);
        }
      } catch {
        // Keep clean login screen if initial session load fails
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    }

    void bootstrap();

    if (!isSupabaseConfigured || !supabase) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        setBookings([]);
        setConfirmedTicket(null);
        setCancelledRecord(null);
        setNextFreeSlot(null);
        setActiveTab('home');
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        // Avoid profile reloads / object churn on background token refreshes or tab-focus
        if (userRef.current?.id === session.user.id) {
          return;
        }
        void loadUserProfile(session.user)
          .then((profile) => {
            if (mounted) setUser(profile);
          })
          .catch(() => {
            // Handled by login flow
          });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshBookings = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser || !isSupabaseConfigured) return;
    try {
      const list = await fetchUserBookings(activeUser, catalog);
      setBookings(list);
    } catch {
      // Preserve last known bookings on transient network failure
    }
  }, [catalog]);

  const refreshNextFreeSlot = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser || !isSupabaseConfigured) return;
    try {
      const next = await findNextFreeSlot({
        catalog,
        currentUserId: activeUser.id,
      });
      setNextFreeSlot(next);
    } catch {
      // Preserve last known slot on transient failure
    }
  }, [catalog]);

  // Load user bookings + next free slot when authenticated user changes
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    void refreshBookings();
    void refreshNextFreeSlot();
  }, [userId, refreshBookings, refreshNextFreeSlot]);

  // Realtime subscriptions (slot_signals & bookings) + 30-second refresh for expired holds
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;

    const unsubscribe = subscribeLiveUpdates({
      userId,
      onSlotSignalsChange: () => {
        setLiveRevision((r) => r + 1);
        void refreshNextFreeSlot();
      },
      onBookingsChange: () => {
        void refreshBookings();
        setLiveRevision((r) => r + 1);
      },
    });

    const interval = window.setInterval(() => {
      setLiveRevision((r) => r + 1);
      void refreshNextFreeSlot();
      void refreshBookings();
    }, 30000);

    return () => {
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [userId, refreshBookings, refreshNextFreeSlot]);

  const { upcomingBookings, pastBookings } = useMemo(
    () => splitUserBookings(bookings),
    [bookings]
  );

  // Keep open ticket synced with live booking updates from Realtime
  const activeConfirmedBooking = useMemo(() => {
    if (!confirmedTicket) return null;
    return (
      bookings.find((b) => b.id === confirmedTicket.booking.id) ??
      confirmedTicket.booking
    );
  }, [confirmedTicket, bookings]);

  const handleStartBooking = (preset?: BookingPreset) => {
    setConfirmedTicket(null);
    setCancelledRecord(null);
    setHelpSentNotice(null);
    setBookingPreset(preset);
    setActiveTab('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCar = async (carInput: {
    brand: string;
    model: string;
    registrationNumber: string;
    needsVerification: boolean;
  }) => {
    if (!user) throw new Error('Not logged in');
    const createdCar = await addCarToUser(carInput);
    setUser((prev) =>
      prev ? { ...prev, cars: [createdCar, ...prev.cars] } : prev
    );
    setShowAddCarModal(false);
    triggerBanner(`Added ${createdCar.brand} ${createdCar.model} to your garage.`);
    return createdCar;
  };

  const handleRemoveCar = async (carId: string) => {
    if (!user) return;
    await removeCarFromUser(carId);
    setUser((prev) =>
      prev ? { ...prev, cars: prev.cars.filter((c) => c.id !== carId) } : prev
    );
  };

  const handleUpdateProfile = async (updates: {
    fullName?: string;
    mobile?: string | null;
    whatsappConsent?: boolean;
  }) => {
    if (!user) throw new Error('Not logged in');
    const updated = await updateProfile(user.id, updates);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            fullName: updated.fullName,
            firstName: updated.firstName,
            mobile: updated.mobile,
            whatsappConsent: updated.whatsappConsent,
          }
        : prev
    );
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setBookings([]);
      setConfirmedTicket(null);
      setCancelledRecord(null);
      setNextFreeSlot(null);
      setActiveTab('home');
      setBannerNotice(null);
    }
  };

  const handleConfirmCancel = async (
    reason: CancellationReasonCode,
    note?: string
  ) => {
    if (!user || !cancelModalBooking) return;
    await cancelBookingRpc({
      bookingId: cancelModalBooking.id,
      reason,
      note,
    });

    const cancelledCopy: BookingRecord = {
      ...cancelModalBooking,
      rawStatus: 'cancelled',
      state: 'cancelled',
      cancelledAt: new Date().toISOString(),
    };

    setCancelModalBooking(null);
    setConfirmedTicket(null);
    setCancelledRecord(cancelledCopy);
    setActiveTab('bookings');
    setLiveRevision((r) => r + 1);
    void refreshBookings();
    void refreshNextFreeSlot();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitHelp = async (message: string) => {
    if (!user || !helpModalBooking) return;
    await requestHelpRpc({
      bookingId: helpModalBooking.id,
      message,
    });

    setHelpModalBooking(null);
    const confirmationText =
      'Help request sent. Our team will reach out to you shortly.';
    if (confirmedTicket) {
      setHelpSentNotice(confirmationText);
    } else {
      triggerBanner(confirmationText);
    }
  };

  if (isBootstrapping) {
    return <LoadingStateView subtext="Loading BayBook..." />;
  }

  if (showOpening) {
    return (
      <OpeningSequence
        user={user}
        onComplete={() => setShowOpening(false)}
      />
    );
  }

  if (!user) {
    return (
      <LoginView
        onSuccess={(loggedUser) => {
          setUser(loggedUser);
          setActiveTab('home');
          setLiveRevision((r) => r + 1);
        }}
      />
    );
  }

  // Dedicated 4-step booking flow
  if (activeTab === 'book' && !activeConfirmedBooking) {
    return (
      <BookingFlow
        user={user}
        catalog={catalog}
        liveRevision={liveRevision}
        initialPreset={bookingPreset}
        onAddCar={handleAddCar}
        onUpdateProfile={async (updates) => {
          await handleUpdateProfile(updates);
        }}
        onExit={() => {
          setActiveTab('home');
          setBookingPreset(undefined);
        }}
        onBookingCreated={(booking) => {
          setBookings((prev) => [
            booking,
            ...prev.filter((b) => b.id !== booking.id),
          ]);
          setHelpSentNotice(null);
          setCancelledRecord(null);
          setConfirmedTicket({ booking, isFresh: true });
          setLiveRevision((r) => r + 1);
          void refreshBookings();
          void refreshNextFreeSlot();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const navItems: Array<{ id: TabRoute; label: string; icon: typeof HomeIcon }> = [
    { id: 'home', label: 'Home', icon: HomeIcon },
    { id: 'book', label: 'Book', icon: Compass },
    { id: 'bookings', label: 'My Bookings', icon: CalendarDays },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const handleTabClick = (tab: TabRoute) => {
    setConfirmedTicket(null);
    setCancelledRecord(null);
    setHelpSentNotice(null);
    if (tab === 'book') {
      handleStartBooking({ initialStep: 1 });
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="flex min-h-[100dvh] flex-col pb-24 lg:pb-12">
        {/* Responsive Top Header: compact below 1024px, full 3-zone nav at 1024px+ */}
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-2.5 md:px-6 lg:gap-8 lg:px-10 lg:py-3">
            {/* Left: BayBook logo */}
            <button
              type="button"
              onClick={() => handleTabClick('home')}
              aria-label={SITE_DATA.businessName}
              className="flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-lg"
            >
              <BrandLogo />
            </button>

            {/* Middle (1024px+ only): Home, Book, My Bookings, Profile */}
            <nav
              aria-label="Desktop navigation"
              className="hidden items-center gap-7 lg:flex"
            >
              {navItems.map((item) => {
                const isActive =
                  !activeConfirmedBooking && !cancelledRecord && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabClick(item.id)}
                    className={`min-h-[44px] cursor-pointer text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'font-semibold text-[var(--color-accent)] underline decoration-[var(--color-accent)] decoration-2 underline-offset-8'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right: Book a service + User name on desktop */}
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => handleStartBooking({ initialStep: 1 })}
                className="min-h-[44px] cursor-pointer rounded-xl bg-[var(--color-accent)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] whitespace-nowrap shrink-0 lg:px-5 lg:text-sm"
              >
                Book a service
              </button>

              <button
                type="button"
                onClick={() => handleTabClick('profile')}
                className="hidden min-h-[44px] max-w-[160px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-accent)]/50 lg:flex"
              >
                <UserIcon className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <span className="truncate">{user.firstName}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Container: max-w-1200px centered, 16px mobile / 24px tablet / 40px desktop */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 md:px-6 md:pt-7 lg:px-10 lg:pt-8">
          {bannerNotice && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm font-medium text-[var(--color-text)]"
            >
              {bannerNotice}
            </div>
          )}

          {cancelledRecord ? (
            <ScreenGate
              requiredImages={[SITE_DATA.images.cancelled]}
              nextImages={[SITE_DATA.images.noBookings, SITE_DATA.images.home]}
              loaderText="Updating booking status..."
            >
              <div className="space-y-5 py-4 text-center md:grid md:grid-cols-12 md:items-center md:gap-10 md:py-10 md:text-left">
                <div className="md:col-span-6">
                  <IllustrationImage
                    src={SITE_DATA.images.cancelled}
                    alt="Booking cancelled illustration"
                    imgClassName="max-h-[30dvh] md:max-h-[380px] lg:max-h-[480px]"
                  />
                </div>
                <div className="mx-auto w-full max-w-[480px] md:col-span-6 md:mx-0">
                  <p className="text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
                    {cancelledRecord.referenceCode} · {cancelledRecord.bayCode}
                  </p>
                  <h1 className="mt-1 font-heading text-2xl font-bold text-[var(--color-text)] lg:text-3xl">
                    Booking cancelled.
                  </h1>
                  <p className="mt-1.5 text-sm text-[var(--color-text-secondary)] md:text-base">
                    {cancelledRecord.bayCode} on {cancelledRecord.dateDisplay} at{' '}
                    {cancelledRecord.timeDisplay} is now free for other drivers.
                  </p>
                  <div className="mt-6 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCancelledRecord(null);
                        setActiveTab('bookings');
                      }}
                      className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)]"
                    >
                      View my bookings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCancelledRecord(null);
                        setActiveTab('home');
                      }}
                      className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-6 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
                    >
                      Back to Home
                    </button>
                  </div>
                </div>
              </div>
            </ScreenGate>
          ) : activeConfirmedBooking ? (
            <BookingConfirmationView
              booking={activeConfirmedBooking}
              isFreshConfirmation={confirmedTicket?.isFresh}
              helpSentNotice={helpSentNotice}
              onConfirmDone={() => {
                const ref = activeConfirmedBooking.referenceCode;
                const dt = activeConfirmedBooking.dateDisplay;
                setConfirmedTicket(null);
                setHelpSentNotice(null);
                setActiveTab('bookings');
                triggerBanner(`${ref} is confirmed for ${dt}.`);
              }}
              onOpenNeedHelp={() => setHelpModalBooking(activeConfirmedBooking)}
              onOpenCancel={() => setCancelModalBooking(activeConfirmedBooking)}
            />
          ) : activeTab === 'home' ? (
            <HomeView
              user={user}
              services={catalog.services}
              bayCount={catalog.bays.length}
              upcomingBookings={upcomingBookings}
              pastBookings={pastBookings}
              nextFreeSlot={nextFreeSlot}
              onStartBooking={handleStartBooking}
              onOpenAddCar={() => setShowAddCarModal(true)}
              onSelectBooking={(booking) => {
                setHelpSentNotice(null);
                setConfirmedTicket({ booking, isFresh: false });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : activeTab === 'bookings' ? (
            <BookingsView
              upcomingBookings={upcomingBookings}
              pastBookings={pastBookings}
              onViewTicket={(booking) => {
                setHelpSentNotice(null);
                setConfirmedTicket({ booking, isFresh: false });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNeedHelp={(booking) => setHelpModalBooking(booking)}
              onCancelBooking={(booking) => setCancelModalBooking(booking)}
              onBookAgain={(preset) => handleStartBooking(preset)}
              onStartNewBooking={() => handleStartBooking({ initialStep: 1 })}
            />
          ) : (
            <ProfileView
              user={user}
              onAddCar={() => setShowAddCarModal(true)}
              onRemoveCar={handleRemoveCar}
              onUpdateProfile={async (updates) => {
                await handleUpdateProfile(updates);
              }}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Fixed Bottom Navigation below 1024px (mobile + tablet) */}
      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
      >
        <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] pb-safe">
          <div className="mx-auto grid h-16 max-w-[1200px] grid-cols-4 items-center px-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                !activeConfirmedBooking && !cancelledRecord && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
                    isActive
                      ? 'text-[var(--color-accent)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                  <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Modals */}
      {showAddCarModal && (
        <AddCarModal
          onClose={() => setShowAddCarModal(false)}
          onSave={async (car) => {
            await handleAddCar(car);
          }}
        />
      )}

      {helpModalBooking && (
        <NeedHelpModal
          booking={helpModalBooking}
          onClose={() => setHelpModalBooking(null)}
          onSubmitHelp={handleSubmitHelp}
        />
      )}

      {cancelModalBooking && (
        <CancelBookingModal
          booking={cancelModalBooking}
          onClose={() => setCancelModalBooking(null)}
          onConfirmCancel={handleConfirmCancel}
        />
      )}
    </div>
  );
}
