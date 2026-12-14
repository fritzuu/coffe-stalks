import { Export, Stamp } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { getCoffeStalksStore } from "./db/localStore";
import { DEFAULT_BOOK_SETTINGS } from "./db/repository";
import type {
  AlbumBackupData,
  BookSettings,
  PlaceWithVisits,
  UpdateBookSettingsInput,
  UpdatePlaceInput,
} from "./db/types";
import { AlbumSpreadPage } from "./features/book/AlbumSpreadPage";
import { BookCover } from "./features/book/BookCover";
import { ColophonDnaPage } from "./features/book/ColophonDnaPage";
import { StampSheetPage } from "./features/book/StampSheetPage";
import { TableOfContents } from "./features/book/TableOfContents";
import { CaptureView, type CaptureSubmitPayload } from "./features/capture/CaptureView";
import { MapBookmarkView } from "./features/map/MapBookmarkView";
import { computeStats } from "./features/passport/mockData";
import { CollectorCardModal } from "./features/share/CollectorCardModal";
import { pageVariants, SPRING_STAMP } from "./lib/motion";
import { triggerHaptic } from "./lib/native";

type BookView =
  | { kind: "cover" }
  | { kind: "index" }
  | { kind: "place"; placeId: string }
  | { kind: "stamps" }
  | { kind: "colophon" };

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("book");
  const [bookView, setBookView] = useState<BookView>({ kind: "cover" });
  const [flipDirection, setFlipDirection] = useState(1);
  const [lastPlaceId, setLastPlaceId] = useState<string | null>(null);

  const [settings, setSettings] = useState<BookSettings>(DEFAULT_BOOK_SETTINGS);
  const [places, setPlaces] = useState<PlaceWithVisits[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [revisitPlace, setRevisitPlace] = useState<PlaceWithVisits | null>(null);
  const [sharePlace, setSharePlace] = useState<PlaceWithVisits | null>(null);
  const [celebratedPlaceId, setCelebratedPlaceId] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      setLoadError(null);
      const store = await getCoffeStalksStore();
      const [rows, bookSettings] = await Promise.all([
        store.listPlacesWithVisits(),
        store.getBookSettings(),
      ]);
      setPlaces(rows);
      setSettings(bookSettings);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memuat buku CoffeStalks."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const stats = useMemo(() => computeStats(places), [places]);
  const totalBookPages = places.length + 3; // 01: Index, 02..N+1: Places, N+2: Stamps, N+3: Colophon

  const lastPlace = useMemo(
    () => places.find((p) => p.id === lastPlaceId) ?? null,
    [places, lastPlaceId]
  );

  const celebratedPlace = useMemo(
    () => places.find((p) => p.id === celebratedPlaceId) ?? null,
    [places, celebratedPlaceId]
  );

  const shareSerialNumber = useMemo(() => {
    if (!sharePlace) return 1;
    const idx = places.findIndex((p) => p.id === sharePlace.id);
    return idx >= 0 ? places.length - idx : 1;
  }, [places, sharePlace]);

  const openPlacePage = (placeId: string, direction = 1) => {
    setFlipDirection(direction);
    setLastPlaceId(placeId);
    setBookView({ kind: "place", placeId });
    setActiveTab("book");
  };

  const handleTabChange = (tab: AppTab) => {
    if (tab !== "capture") setRevisitPlace(null);

    if (tab === "book") {
      setActiveTab("book");
      if (bookView.kind === "index" || bookView.kind === "stamps") {
        setBookView(lastPlaceId ? { kind: "place", placeId: lastPlaceId } : { kind: "cover" });
      }
      return;
    }

    if (tab === "index") {
      setActiveTab("index");
      setBookView({ kind: "index" });
      return;
    }

    if (tab === "stamps") {
      setActiveTab("stamps");
      setFlipDirection(1);
      setBookView({ kind: "stamps" });
      return;
    }

    setActiveTab(tab);
  };

  const handleUpdateSettings = async (input: UpdateBookSettingsInput) => {
    const store = await getCoffeStalksStore();
    const updated = await store.updateBookSettings(input);
    setSettings(updated);
  };

  const handleCaptureSubmit = async (payload: CaptureSubmitPayload) => {
    const store = await getCoffeStalksStore();
    let targetPlaceId = payload.existingPlaceId;

    if (!targetPlaceId) {
      const created = await store.createPlace({
        name: payload.name,
        area: payload.area,
        chapter: payload.chapter,
        latitude: payload.latitude,
        longitude: payload.longitude,
        status: payload.status,
      });
      targetPlaceId = created.id;
    }

    if (payload.status === "visited") {
      await store.createVisit({
        placeId: targetPlaceId,
        menuOrdered: payload.menuOrdered ?? null,
        brewMethod: payload.brewMethod ?? null,
        flavorNotes: payload.flavorNotes,
        priceIdr: payload.priceIdr ?? null,
        coffeeRating: payload.coffeeRating ?? null,
        placeRating: payload.placeRating ?? null,
        notes: payload.notes ?? null,
        tags: payload.tags,
        bestFor: payload.bestFor,
        returnVerdict: payload.returnVerdict ?? null,
        nextOrderNote: payload.nextOrderNote ?? null,
        coffeePhotoPath: payload.coffeePhotoPath ?? null,
        interiorPhotoPath: payload.interiorPhotoPath ?? null,
      });
    }

    await refreshData();
    setRevisitPlace(null);
    openPlacePage(targetPlaceId, 1);
    setCelebratedPlaceId(targetPlaceId);
    triggerHaptic("stamp");
  };

  const handleUpdatePlace = async (id: string, input: UpdatePlaceInput) => {
    const store = await getCoffeStalksStore();
    await store.updatePlace(id, input);
    await refreshData();
  };

  const handleDeletePlace = async (id: string) => {
    const store = await getCoffeStalksStore();
    await store.deletePlace(id);
    if (lastPlaceId === id) setLastPlaceId(null);
    setBookView({ kind: "index" });
    setActiveTab("index");
    await refreshData();
  };

  const handleExportBackup = async (): Promise<AlbumBackupData> => {
    const store = await getCoffeStalksStore();
    return store.exportBackup();
  };

  const handleImportBackup = async (
    backup: AlbumBackupData
  ): Promise<{ placesImported: number }> => {
    const store = await getCoffeStalksStore();
    const res = await store.importBackup(backup);
    await refreshData();
    return res;
  };

  const renderBookContent = () => {
    if (bookView.kind === "cover") {
      return (
        <BookCover
          settings={settings}
          stats={stats}
          lastPageLabel={lastPlace?.name ?? null}
          onOpenBook={() => {
            setFlipDirection(1);
            setBookView({ kind: "index" });
            setActiveTab("index");
          }}
          onResumeLastPage={
            lastPlace ? () => openPlacePage(lastPlace.id, 1) : undefined
          }
          onUpdateSettings={handleUpdateSettings}
        />
      );
    }

    if (bookView.kind === "index") {
      return (
        <TableOfContents
          settings={settings}
          places={places}
          lastVisitedPlaceId={lastPlaceId}
          onOpenPlacePage={(id) => openPlacePage(id, 1)}
          onOpenCover={() => {
            setFlipDirection(-1);
            setBookView({ kind: "cover" });
            setActiveTab("book");
          }}
          onOpenStampSheet={() => {
            setFlipDirection(1);
            setBookView({ kind: "stamps" });
            setActiveTab("stamps");
          }}
          onOpenColophon={() => {
            setFlipDirection(1);
            setBookView({ kind: "colophon" });
            setActiveTab("book");
          }}
          onOpenCapture={() => {
            setRevisitPlace(null);
            setActiveTab("capture");
          }}
        />
      );
    }

    if (bookView.kind === "place") {
      const idx = places.findIndex((p) => p.id === bookView.placeId);
      const current = idx >= 0 ? places[idx] : places[0];
      if (!current) {
        return (
          <TableOfContents
            settings={settings}
            places={places}
            lastVisitedPlaceId={lastPlaceId}
            onOpenPlacePage={(id) => openPlacePage(id, 1)}
            onOpenCover={() => {
              setBookView({ kind: "cover" });
              setActiveTab("book");
            }}
            onOpenStampSheet={() => {
              setBookView({ kind: "stamps" });
              setActiveTab("stamps");
            }}
            onOpenColophon={() => {
              setBookView({ kind: "colophon" });
              setActiveTab("book");
            }}
            onOpenCapture={() => setActiveTab("capture")}
          />
        );
      }

      const safeIdx = idx >= 0 ? idx : 0;
      const pageNumber = safeIdx + 2;

      return (
        <AlbumSpreadPage
          place={current}
          pageNumber={pageNumber}
          totalPages={totalBookPages}
          direction={flipDirection}
          onPrevPage={() => {
            if (safeIdx === 0) {
              setFlipDirection(-1);
              setBookView({ kind: "index" });
              setActiveTab("index");
            } else {
              const prev = places[safeIdx - 1];
              if (prev) openPlacePage(prev.id, -1);
            }
          }}
          onNextPage={() => {
            if (safeIdx < places.length - 1) {
              const next = places[safeIdx + 1];
              if (next) openPlacePage(next.id, 1);
            } else {
              setFlipDirection(1);
              setBookView({ kind: "stamps" });
              setActiveTab("stamps");
            }
          }}
          onOpenIndex={() => {
            setFlipDirection(-1);
            setBookView({ kind: "index" });
            setActiveTab("index");
          }}
          onAddRevisit={(place) => {
            setRevisitPlace(place);
            setActiveTab("capture");
          }}
          onOpenShareCard={(place) => setSharePlace(place)}
          onUpdatePlace={handleUpdatePlace}
          onDeletePlace={handleDeletePlace}
        />
      );
    }

    if (bookView.kind === "stamps") {
      return (
        <StampSheetPage
          settings={settings}
          places={places}
          pageNumber={places.length + 2}
          totalPages={totalBookPages}
          direction={flipDirection}
          onSelectPlace={(id) => openPlacePage(id, -1)}
          onPrevPage={() => {
            const last = places[places.length - 1];
            if (last) {
              openPlacePage(last.id, -1);
            } else {
              setBookView({ kind: "index" });
              setActiveTab("index");
            }
          }}
          onNextPage={() => {
            setFlipDirection(1);
            setBookView({ kind: "colophon" });
            setActiveTab("book");
          }}
        />
      );
    }

    return (
      <ColophonDnaPage
        settings={settings}
        places={places}
        pageNumber={places.length + 3}
        totalPages={totalBookPages}
        direction={flipDirection}
        onSelectPlace={(id) => openPlacePage(id, -1)}
        onPrevPage={() => {
          setFlipDirection(-1);
          setBookView({ kind: "stamps" });
          setActiveTab("stamps");
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />
    );
  };

  const viewKey =
    activeTab === "map"
      ? "map"
      : activeTab === "capture"
        ? `capture-${revisitPlace?.id ?? "new"}`
        : bookView.kind === "place"
          ? `place-${bookView.placeId}`
          : bookView.kind;

  return (
    <div className="desk-surface min-h-dvh w-full">
      <main className="mx-auto min-h-dvh w-full max-w-[440px] border-x border-[var(--border-linen)] bg-[var(--canvas-cream)] shadow-[0_0_50px_rgba(30,22,18,0.12)]">
        {loadError && (
          <div
            role="alert"
            className="mx-5 mt-4 border-l-2 border-[var(--state-danger)] pl-3 text-xs text-[var(--state-danger)]"
          >
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="space-y-4 px-6 pt-8 pb-28" aria-busy="true">
            <div className="h-6 w-32 animate-pulse bg-[var(--surface-parchment)]" />
            <div className="h-[460px] w-full animate-pulse bg-[var(--surface-parchment)]" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {activeTab === "map" ? (
                <MapBookmarkView
                  places={places}
                  onSelectPlace={(place) => openPlacePage(place.id, 1)}
                  onOpenCapture={() => {
                    setRevisitPlace(null);
                    setActiveTab("capture");
                  }}
                />
              ) : activeTab === "capture" ? (
                <CaptureView
                  revisitPlace={revisitPlace}
                  onCancelRevisit={() => {
                    setRevisitPlace(null);
                    setActiveTab("book");
                  }}
                  onSubmit={handleCaptureSubmit}
                />
              ) : (
                renderBookContent()
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />

      {/* Physical Ink Stamp Celebration Dialog */}
      <AnimatePresence>
        {celebratedPlace && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/70 p-5"
          >
            <motion.div
              initial={{ scale: 1.18, rotate: -4, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={SPRING_STAMP}
              className="w-full max-w-[336px] border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-6 text-center shadow-2xl"
            >
              <motion.div
                initial={{ scale: 1.5, rotate: -16 }}
                animate={{ scale: 1, rotate: -5 }}
                transition={{ ...SPRING_STAMP, delay: 0.06 }}
                className="mx-auto flex h-18 w-18 items-center justify-center rounded-full border-2 border-dashed border-[var(--accent-terracotta)] text-[var(--accent-terracotta)]"
              >
                <Stamp size={34} weight="duotone" />
              </motion.div>
              <p className="font-mono-meta mt-4 text-xs text-[var(--accent-terracotta)]">
                HALAMAN TERCETAK DI BUKU
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink-espresso)]">
                {celebratedPlace.name}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-walnut)]">
                Stempel dan catatan kopimu sudah masuk ke album. Mau cetak kartu share?
              </p>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = celebratedPlace;
                    setCelebratedPlaceId(null);
                    setSharePlace(target);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[var(--brand-forest)] text-xs font-semibold text-[var(--canvas-cream)]"
                >
                  <Export size={16} weight="duotone" />
                  <span>Cetak Kartu Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCelebratedPlaceId(null)}
                  className="min-h-[40px] w-full border border-[var(--border-linen)] text-xs font-semibold text-[var(--ink-espresso)]"
                >
                  Baca Halaman Ini
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collector Card Studio */}
      <AnimatePresence>
        {sharePlace && (
          <CollectorCardModal
            place={sharePlace}
            serialNumber={shareSerialNumber}
            onClose={() => setSharePlace(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
