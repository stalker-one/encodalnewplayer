import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  QrCode,
  Radio,
  RefreshCw,
  Send,
  Share2,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { PeerDevice } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatDateShort, formatFileSize } from '../utils/format';

type TransferTab = 'send' | 'receive' | 'history';

export const TransferScreen: React.FC = () => {
  const {
    activeLibraryMedia,
    localDevice,
    peers,
    transferHistory,
    broadcastPresence,
    sendFileToPeer,
    clearTransferHistory,
    importFiles,
    showToast,
  } = useEncodal();

  const [tab, setTab] = useState<TransferTab>('send');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [manualHost, setManualHost] = useState('');
  const [manualPort, setManualPort] = useState('9842');
  const [manualPin, setManualPin] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const connectUri = `encodal://connect?h=${encodeURIComponent(localDevice.host)}&p=${localDevice.port}&k=${localDevice.pin}`;

  useEffect(() => {
    QRCode.toDataURL(connectUri, {
      width: 240,
      margin: 2,
      color: { dark: '#090B0E', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [connectUri]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSend = async (targetPeer: PeerDevice | null) => {
    const items = activeLibraryMedia.filter((m) => selectedIds.has(m.id));
    if (items.length === 0) {
      showToast('Select at least one file to send');
      return;
    }
    setTransferring(true);
    setProgressPct(10);
    for (let i = 0; i < items.length; i++) {
      await sendFileToPeer(targetPeer, items[i]);
      setProgressPct(Math.round(((i + 1) / items.length) * 100));
    }
    setTransferring(false);
    setSelectedIds(new Set());
  };

  const handleWebShareFallback = async () => {
    const items = activeLibraryMedia.filter((m) => selectedIds.has(m.id));
    if (items.length === 0) {
      showToast('Select a file first');
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: items[0].title,
          text: `Shared from Encodal Player (${formatFileSize(items[0].sizeBytes)})`,
          url: items[0].isStream ? items[0].uri : window.location.href,
        });
      } catch {
        // cancelled
      }
    } else {
      showToast('System share is not supported in this browser');
    }
  };

  return (
    <div className="flex flex-col min-h-full pb-24">
      <header
        className="px-4 pt-4 pb-3 border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-bold">File Transfer</h1>
            <p className="text-xs text-[var(--encodal-text-muted)]">
              {localDevice.name} · PIN <span className="font-mono-label text-[var(--encodal-accent)]">{localDevice.pin}</span>
            </p>
          </div>
          <button
            onClick={() => setShowQrModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] text-xs font-semibold"
          >
            <QrCode className="w-4 h-4 text-[var(--encodal-accent)]" />
            <span>Pair QR</span>
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {([
            ['send', 'Send'],
            ['receive', 'Receive'],
            ['history', 'History'],
          ] as Array<[TransferTab, string]>).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`py-2 rounded-xl text-xs font-semibold transition ${
                tab === key
                  ? 'bg-[var(--encodal-accent)] text-white'
                  : 'bg-[var(--encodal-surface)] text-[var(--encodal-text-secondary)] border border-[var(--encodal-outline)]/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="p-4 space-y-4 max-w-3xl w-full mx-auto">
        {tab === 'send' && (
          <>
            {/* Discovered Nearby Browser Peers (BroadcastChannel) */}
            <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[var(--encodal-accent)]" />
                  <h2 className="font-display text-sm font-bold">Nearby Devices &amp; Open Tabs</h2>
                </div>
                <button
                  onClick={broadcastPresence}
                  className="flex items-center gap-1 text-xs text-[var(--encodal-accent)] font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Scan</span>
                </button>
              </div>

              {peers.length === 0 ? (
                <p className="text-xs text-[var(--encodal-text-muted)] leading-relaxed">
                  Open Encodal Player in another browser tab to test live BroadcastChannel P2P transfer, or connect
                  manually via IP/PIN or System Share below.
                </p>
              ) : (
                <div className="space-y-2">
                  {peers.map((peer) => (
                    <div
                      key={peer.pin}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)]/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{peer.name}</p>
                          <p className="text-[11px] font-mono-label text-[var(--encodal-text-muted)]">
                            PIN {peer.pin} · {peer.host}:{peer.port}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSend(peer)}
                        disabled={transferring || selectedIds.size === 0}
                        className="px-3 py-1.5 rounded-lg bg-[var(--encodal-accent)] text-white text-xs font-semibold disabled:opacity-40"
                      >
                        Send ({selectedIds.size})
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {transferring && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Transferring...</span>
                    <span className="font-mono-label">{progressPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-[var(--encodal-accent)]" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}
            </div>

            {/* Select Files to Send */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-sm font-bold">
                  Select Media ({selectedIds.size} selected)
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleWebShareFallback}
                    disabled={selectedIds.size === 0}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--encodal-outline)] text-xs font-medium disabled:opacity-40"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                  <button
                    onClick={() => handleSend(peers[0] || null)}
                    disabled={selectedIds.size === 0}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Broadcast</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {activeLibraryMedia.filter((m) => !m.isStream).length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--encodal-text-muted)]">
                    Import local media in Library first to transfer files.
                  </p>
                ) : (
                  activeLibraryMedia
                    .filter((m) => !m.isStream)
                    .map((entry) => {
                      const checked = selectedIds.has(entry.id);
                      return (
                        <button
                          key={entry.id}
                          onClick={() => toggleSelect(entry.id)}
                          className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition ${
                            checked
                              ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/10'
                              : 'border-[var(--encodal-outline)]/60 bg-[var(--encodal-surface)]'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[var(--encodal-accent)] border-[var(--encodal-accent)] text-white'
                                : 'border-[var(--encodal-outline)]'
                            }`}
                          >
                            {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{entry.title}</p>
                            <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                              {formatFileSize(entry.sizeBytes)} · {entry.folderName}
                            </p>
                          </div>
                        </button>
                      );
                    })
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'receive' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 p-5 text-center">
              <p className="font-mono-label text-xs uppercase tracking-wider text-[var(--encodal-accent)]">
                Ready to Receive
              </p>
              <h2 className="font-display text-xl font-bold mt-1">PIN: {localDevice.pin}</h2>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Pairing QR"
                  className="w-44 h-44 mx-auto my-4 rounded-2xl bg-white p-2 shadow-lg"
                />
              )}
              <p className="text-xs text-[var(--encodal-text-muted)] break-all font-mono-label">
                {connectUri}
              </p>
              <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold cursor-pointer">
                <span>Import Incoming File Manually</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) importFiles(e.target.files, 'Encodal Received');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 p-4 space-y-3">
              <h3 className="font-display text-sm font-bold">Connect by Host &amp; PIN</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={manualHost}
                  onChange={(e) => setManualHost(e.target.value)}
                  placeholder="192.168.1.x or encodal://"
                  className="px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs"
                />
                <input
                  type="text"
                  value={manualPort}
                  onChange={(e) => setManualPort(e.target.value)}
                  placeholder="Port (9842)"
                  className="px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs"
                />
                <input
                  type="text"
                  value={manualPin}
                  onChange={(e) => setManualPin(e.target.value)}
                  placeholder="6-digit PIN"
                  className="px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs"
                />
              </div>
              <button
                onClick={() => {
                  if (!manualHost.trim()) return;
                  broadcastPresence();
                  showToast(`Listening for peer ${manualHost}:${manualPort}`);
                }}
                className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
              >
                Pair Peer
              </button>
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">
                Transfer History ({transferHistory.length})
              </h3>
              {transferHistory.length > 0 && (
                <button
                  onClick={clearTransferHistory}
                  className="flex items-center gap-1 text-xs text-rose-400 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {transferHistory.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
                <Clock className="w-8 h-8 text-[var(--encodal-text-muted)] mx-auto mb-2" />
                <p className="text-sm font-medium">No Transfers Recorded</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transferHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.direction === 'sent'
                          ? 'bg-sky-500/15 text-sky-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {item.direction === 'sent' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownLeft className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.fileName}</p>
                      <p className="text-xs text-[var(--encodal-text-muted)] truncate tabular-nums">
                        {item.direction === 'sent' ? 'To' : 'From'} {item.peerName} ·{' '}
                        {formatFileSize(item.sizeBytes)} · {formatDateShort(item.timestamp)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-mono-label ${
                        item.status === 'completed' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-sm">Scan to Pair</h3>
              <button onClick={() => setShowQrModal(false)} className="p-1 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            {qrDataUrl && <img src={qrDataUrl} alt="QR" className="w-48 h-48 mx-auto rounded-xl bg-white p-2" />}
            <p className="mt-3 font-mono-label text-xs text-[var(--encodal-accent)]">
              PIN {localDevice.pin}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
