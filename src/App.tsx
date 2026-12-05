import React, { useState } from 'react';
import { Disc3, FolderOpen, Radio, Share2, User } from 'lucide-react';
import { MainTab, MediaEntry } from './types/media';
import { EncodalProvider, useEncodal } from './store/useEncodalStore';
import { StartupSplashOverlay } from './components/StartupSplashOverlay';
import { MiniPlayer } from './components/MediaCards';
import {
  AddStreamDialog,
  AddToPlaylistDialog,
  CreatePlaylistDialog,
  CutTrimDialog,
  LegalDialog,
  MediaActionsSheet,
  MediaInfoDialog,
  RenameDialog,
} from './components/Dialogs';
import { ImageViewerDialog } from './components/ImageViewerDialog';
import { LibraryScreen } from './screens/LibraryScreen';
import { MusicScreen } from './screens/MusicScreen';
import { StreamsScreen } from './screens/StreamsScreen';
import { TransferScreen } from './screens/TransferScreen';
import { MeScreen } from './screens/MeScreen';
import {
  CloudDriveScreen,
  MediaManagerScreen,
  PopupPlayScreen,
  PrivateFolderScreen,
  RecycleBinScreen,
  StatusSaverScreen,
} from './screens/MeFeatureScreens';
import { ThemeScreen } from './screens/ThemeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { PlayerScreen } from './screens/PlayerScreen';
import { BackgroundAudioEngine, MusicPlayerScreen } from './screens/MusicPlayerScreen';

const NAV_ITEMS: Array<{
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'library', label: 'Local', icon: FolderOpen },
  { id: 'music', label: 'Music', icon: Disc3 },
  { id: 'streams', label: 'Streams', icon: Radio },
  { id: 'transfer', label: 'Transfer', icon: Share2 },
  { id: 'me', label: 'Me', icon: User },
];

const EncodalShell: React.FC = () => {
  const {
    mainTab,
    setMainTab,
    meRoute,
    setMeRoute,
    activeMedia,
    playerMode,
    setPlayerMode,
    isPlaying,
    setIsPlaying,
    closePlayer,
    openMedia,
    toastMessage,
  } = useEncodal();

  const [showSplash, setShowSplash] = useState(true);
  const [streamDialogOpen, setStreamDialogOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);

  const [moreEntry, setMoreEntry] = useState<MediaEntry | null>(null);
  const [playlistEntry, setPlaylistEntry] = useState<MediaEntry | null>(null);
  const [infoEntry, setInfoEntry] = useState<MediaEntry | null>(null);
  const [renameEntry, setRenameEntry] = useState<MediaEntry | null>(null);
  const [cutEntry, setCutEntry] = useState<MediaEntry | null>(null);

  const selectTab = (tab: MainTab) => {
    setMainTab(tab);
    if (tab === 'me') setMeRoute('me');
  };

  const renderMainView = () => {
    if (mainTab === 'library') {
      return (
        <LibraryScreen
          onOpenStreamDialog={() => setStreamDialogOpen(true)}
          onSelectMore={setMoreEntry}
        />
      );
    }
    if (mainTab === 'music') {
      return (
        <MusicScreen
          onCreatePlaylist={() => setCreatePlaylistOpen(true)}
          onSelectMore={setMoreEntry}
        />
      );
    }
    if (mainTab === 'streams') {
      return <StreamsScreen onSelectMore={setMoreEntry} />;
    }
    if (mainTab === 'transfer') {
      return <TransferScreen />;
    }
    // Me tab & sub-routes
    switch (meRoute) {
      case 'private':
        return <PrivateFolderScreen />;
      case 'recycle':
        return <RecycleBinScreen />;
      case 'status':
        return <StatusSaverScreen />;
      case 'cloud':
        return <CloudDriveScreen />;
      case 'media_manager':
        return <MediaManagerScreen />;
      case 'popup_play':
        return <PopupPlayScreen />;
      case 'theme':
        return <ThemeScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <MeScreen onOpenLegal={() => setLegalOpen(true)} />;
    }
  };

  const showMiniPlayer =
    activeMedia &&
    playerMode === 'none' &&
    activeMedia.kind === 'audio' &&
    isPlaying;

  return (
    <div className="h-dvh max-h-dvh w-full min-w-0 overflow-hidden flex bg-[var(--encodal-bg)] text-[var(--encodal-text)]">
      {/* Desktop / Tablet NavigationRail (>= 640px) */}
      <aside className="hidden sm:flex flex-col items-center w-20 py-5 border-r border-[var(--encodal-outline)]/60 bg-[var(--encodal-surface)] shrink-0 sticky top-0 h-dvh z-30">
        <img
          src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
          alt="Encodal"
          className="w-10 h-10 rounded-xl object-cover mb-6 border border-white/10 shadow"
        />
        <nav className="flex flex-col gap-2 w-full px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = mainTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition ${
                  active
                    ? 'bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                    : 'text-[var(--encodal-text-muted)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold mt-1 whitespace-nowrap shrink-0">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="h-dvh min-w-0 min-h-0 flex flex-col overflow-hidden flex-1">
        <div className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain pb-24">{renderMainView()}</div>

        {/* Sticky MiniPlayer + Mobile Bottom Navigation */}
        <div className="mt-auto shrink-0 z-30">
          {showMiniPlayer && activeMedia && (
            <MiniPlayer
              entry={activeMedia}
              isPlaying={isPlaying}
              onOpen={() => setPlayerMode('music')}
              onTogglePlay={() => setIsPlaying(!isPlaying)}
              onClose={closePlayer}
            />
          )}

          <nav className="fixed inset-x-0 bottom-0 z-40 sm:hidden grid grid-cols-5 bg-[var(--encodal-surface)]/95 backdrop-blur-md border-t border-[var(--encodal-outline)]/60 px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = mainTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition ${
                    active ? 'text-[var(--encodal-accent)]' : 'text-[var(--encodal-text-muted)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap shrink-0">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </main>

      {/* Active Players & Viewers */}
      <BackgroundAudioEngine />
      <PlayerScreen />
      <MusicPlayerScreen />
      {activeMedia && playerMode === 'image' && (
        <ImageViewerDialog entry={activeMedia} onClose={closePlayer} />
      )}

      {/* Dialogs & Sheets */}
      <AddStreamDialog open={streamDialogOpen} onClose={() => setStreamDialogOpen(false)} />
      <CreatePlaylistDialog open={createPlaylistOpen} onClose={() => setCreatePlaylistOpen(false)} />
      <AddToPlaylistDialog entry={playlistEntry} onClose={() => setPlaylistEntry(null)} />
      <MediaInfoDialog entry={infoEntry} onClose={() => setInfoEntry(null)} />
      <RenameDialog entry={renameEntry} onClose={() => setRenameEntry(null)} />
      <CutTrimDialog entry={cutEntry} onClose={() => setCutEntry(null)} />
      <LegalDialog open={legalOpen} onClose={() => setLegalOpen(false)} />
      <MediaActionsSheet
        entry={moreEntry}
        onClose={() => setMoreEntry(null)}
        onPlay={(entry) => openMedia(entry)}
        onAddToPlaylist={setPlaylistEntry}
        onShowInfo={setInfoEntry}
        onRename={setRenameEntry}
        onCut={setCutEntry}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] text-center px-4 py-2 rounded-full bg-[#181D25] border border-[#303744] text-white text-xs font-medium shadow-2xl pointer-events-none">
          {toastMessage}
        </div>
      )}

      {showSplash && <StartupSplashOverlay onDone={() => setShowSplash(false)} />}
    </div>
  );
};

export const App: React.FC = () => (
  <EncodalProvider>
    <EncodalShell />
  </EncodalProvider>
);

export default App;
