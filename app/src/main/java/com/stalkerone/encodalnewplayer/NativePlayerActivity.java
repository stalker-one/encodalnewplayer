package com.stalkerone.encodalnewplayer;

import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.content.ContentUris;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.annotation.Nullable;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.PlayerView;
import androidx.media3.ui.TrackSelectionDialogBuilder;

import java.util.Locale;

public class NativePlayerActivity extends ComponentActivity {
    public static final String EXTRA_URI = "media_uri";
    public static final String EXTRA_TITLE = "media_title";
    public static final String EXTRA_MIME = "media_mime";

    private ExoPlayer player;
    private PlayerView playerView;
    private Button playPauseButton;
    private Button speedButton;
    private SeekBar seekBar;
    private TextView timeLabel;
    private final Handler uiHandler = new Handler(Looper.getMainLooper());
    private boolean userSeeking;
    private float touchDownX;
    private float touchDownY;
    private float playbackSpeed = 1.0f;
    private final float[] speeds = {0.5f, 0.75f, 1.0f, 1.25f, 1.5f, 2.0f};

    private final Runnable progressUpdater = new Runnable() {
        @Override public void run() {
            if (player != null && seekBar != null) {
                long duration = player.getDuration();
                long position = player.getCurrentPosition();
                if (duration != C.TIME_UNSET && duration > 0) {
                    if (!userSeeking) {
                        seekBar.setMax(1000);
                        seekBar.setProgress((int) Math.min(1000, position * 1000 / duration));
                    }
                    if (timeLabel != null) timeLabel.setText(formatTime(position) + "  /  " + formatTime(duration));
                } else if (timeLabel != null) {
                    timeLabel.setText(formatTime(position) + "  /  LIVE");
                    if (!userSeeking) seekBar.setProgress(0);
                }
            }
            uiHandler.postDelayed(this, 500);
        }
    };

    @Override protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(android.graphics.Color.BLACK);
        playerView = new PlayerView(this);
        playerView.setUseController(false);
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        playerView.setKeepScreenOn(true);
        root.addView(playerView, new FrameLayout.LayoutParams(-1, -1));
        installSwipeSeeking();

        LinearLayout topBar = new LinearLayout(this);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setPadding(dp(16), dp(10), dp(16), dp(10));
        topBar.setBackgroundColor(0x99090B0E);
        Button backButton = makeControlButton("‹");
        backButton.setContentDescription("Back");
        backButton.setOnClickListener(v -> finish());
        topBar.addView(backButton, new LinearLayout.LayoutParams(dp(48), dp(44)));
        TextView titleView = new TextView(this);
        titleView.setTextColor(android.graphics.Color.WHITE);
        titleView.setTextSize(15);
        titleView.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        titleView.setSingleLine(true);
        titleView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(0, -2, 1);
        titleParams.leftMargin = dp(10);
        topBar.addView(titleView, titleParams);
        root.addView(topBar, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));

        LinearLayout bottomPanel = new LinearLayout(this);
        bottomPanel.setOrientation(LinearLayout.VERTICAL);
        bottomPanel.setPadding(dp(16), dp(12), dp(16), dp(18));
        bottomPanel.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0x00101010, 0xCC090B0E, 0xF2090B0E}));
        timeLabel = new TextView(this);
        timeLabel.setTextColor(0xFFE8EAF0);
        timeLabel.setTextSize(12);
        timeLabel.setText("00:00  /  00:00");
        bottomPanel.addView(timeLabel, new LinearLayout.LayoutParams(-1, -2));
        seekBar = new SeekBar(this);
        seekBar.setMax(1000);
        bottomPanel.addView(seekBar, new LinearLayout.LayoutParams(-1, dp(34)));

        LinearLayout transport = new LinearLayout(this);
        transport.setGravity(Gravity.CENTER);
        Button back10 = makeControlButton("−10");
        playPauseButton = makeControlButton("Ⅱ");
        Button forward10 = makeControlButton("+10");
        playPauseButton.setContentDescription("Play or pause");
        transport.addView(back10, new LinearLayout.LayoutParams(dp(64), dp(48)));
        LinearLayout.LayoutParams centerParams = new LinearLayout.LayoutParams(dp(76), dp(48));
        centerParams.leftMargin = dp(12);
        centerParams.rightMargin = dp(12);
        transport.addView(playPauseButton, centerParams);
        transport.addView(forward10, new LinearLayout.LayoutParams(dp(64), dp(48)));
        bottomPanel.addView(transport);

        LinearLayout options = new LinearLayout(this);
        options.setGravity(Gravity.CENTER);
        Button subtitlesButton = makeControlButton("Subtitles");
        Button audioButton = makeControlButton("Audio");
        speedButton = makeControlButton("1×");
        LinearLayout.LayoutParams optionParams = new LinearLayout.LayoutParams(0, dp(42), 1);
        optionParams.setMargins(dp(4), dp(8), dp(4), 0);
        options.addView(subtitlesButton, optionParams);
        options.addView(audioButton, optionParams);
        options.addView(speedButton, optionParams);
        bottomPanel.addView(options);
        root.addView(bottomPanel, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));

        back10.setOnClickListener(v -> seekBy(-10000));
        forward10.setOnClickListener(v -> seekBy(10000));
        playPauseButton.setOnClickListener(v -> {
            if (player == null) return;
            if (player.isPlaying()) player.pause(); else player.play();
            updatePlayPauseLabel();
        });
        subtitlesButton.setOnClickListener(v -> showTrackDialog(C.TRACK_TYPE_TEXT, "Subtitles"));
        audioButton.setOnClickListener(v -> showTrackDialog(C.TRACK_TYPE_AUDIO, "Audio tracks"));
        speedButton.setOnClickListener(v -> cyclePlaybackSpeed());
        seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar bar, int progress, boolean fromUser) {
                if (fromUser && player != null) {
                    long duration = player.getDuration();
                    if (duration != C.TIME_UNSET && duration > 0)
                        timeLabel.setText(formatTime(duration * progress / 1000) + "  /  " + formatTime(duration));
                }
            }
            @Override public void onStartTrackingTouch(SeekBar bar) { userSeeking = true; }
            @Override public void onStopTrackingTouch(SeekBar bar) {
                userSeeking = false;
                if (player != null) {
                    long duration = player.getDuration();
                    if (duration != C.TIME_UNSET && duration > 0)
                        player.seekTo(duration * bar.getProgress() / 1000);
                }
            }
        });
        setContentView(root);
        uiHandler.post(progressUpdater);

        String rawUri = getIntent().getStringExtra(EXTRA_URI);
        String title = getIntent().getStringExtra(EXTRA_TITLE);
        String mime = getIntent().getStringExtra(EXTRA_MIME);
        titleView.setText(title == null || title.trim().isEmpty() ? "Encodal Player" : title);
        if (rawUri == null || rawUri.trim().isEmpty()) {
            Toast.makeText(this, "No media URL was provided.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }

        Uri uri;
        try {
            uri = resolveMediaUri(Uri.parse(rawUri));
        } catch (Exception e) {
            Toast.makeText(this, "This media location could not be opened. Check its URI or permissions.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }

        try {
            // Use an explicit HTTP transport for HLS/CDN URLs. Some CDNs reject the
            // library's default user-agent or stall on the default network timeouts.
            DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
                    .setUserAgent("Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EncodalPlayer/1.0.7")
                    .setConnectTimeoutMs(20000)
                    .setReadTimeoutMs(30000)
                    .setAllowCrossProtocolRedirects(true);
            DefaultDataSource.Factory dataSourceFactory = new DefaultDataSource.Factory(this, httpFactory);
            player = new ExoPlayer.Builder(this)
                    .setMediaSourceFactory(new DefaultMediaSourceFactory(dataSourceFactory))
                    .build();
            playerView.setPlayer(player);
            player.addListener(new Player.Listener() {
                @Override public void onIsPlayingChanged(boolean isPlaying) { updatePlayPauseLabel(); }
                @Override public void onPlaybackStateChanged(int state) {
                    if (state == Player.STATE_BUFFERING && timeLabel != null)
                        timeLabel.setText("Buffering…");
                }
                @Override public void onPlayerError(PlaybackException error) {
                    String message;
                    switch (error.errorCode) {
                        case PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED:
                        case PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT:
                            message = "Network connection failed. Check your connection and stream URL.";
                            break;
                        case PlaybackException.ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED:
                        case PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED:
                            message = "This container or codec is not supported by this device.";
                            break;
                        default:
                            message = "Playback failed (" + error.getErrorCodeName()
                                    + "). Check that the stream URL is still valid and accessible; this server may require access permissions or a supported codec.";
                    }
                    Toast.makeText(NativePlayerActivity.this, message, Toast.LENGTH_LONG).show();
                }
            });

            MediaItem.Builder item = new MediaItem.Builder().setUri(uri)
                    .setMediaId(title == null ? uri.toString() : title);
            String lower = rawUri.toLowerCase(Locale.ROOT);
            String lowerMime = mime == null ? "" : mime.toLowerCase(Locale.ROOT);
            if (lower.contains(".m3u8") || lowerMime.contains("mpegurl")) {
                item.setMimeType(MimeTypes.APPLICATION_M3U8);
            } else if (lower.contains(".mpd") || lowerMime.contains("dash+xml")) {
                item.setMimeType(MimeTypes.APPLICATION_MPD);
            } else if (lower.contains(".ism") || lower.contains(".isml") || lowerMime.contains("vnd.ms-sstr")) {
                item.setMimeType(MimeTypes.APPLICATION_SS);
            }
            player.setMediaItem(item.build());
            player.prepare();
            player.play();
        } catch (Exception e) {
            Toast.makeText(this, "Could not start the Android media player: " + e.getClass().getSimpleName(),
                    Toast.LENGTH_LONG).show();
            finish();
        }
    }

    private void installSwipeSeeking() {
        playerView.setOnTouchListener((view, event) -> {
            if (event.getAction() == MotionEvent.ACTION_DOWN) {
                touchDownX = event.getX();
                touchDownY = event.getY();
                return true;
            }
            if (event.getAction() == MotionEvent.ACTION_UP) {
                float dx = event.getX() - touchDownX;
                float dy = event.getY() - touchDownY;
                if (Math.abs(dx) > dp(55) && Math.abs(dx) > Math.abs(dy) * 1.3f) {
                    seekBy(dx > 0 ? 10000 : -10000);
                    Toast.makeText(this, dx > 0 ? "Forward 10 seconds" : "Back 10 seconds",
                            Toast.LENGTH_SHORT).show();
                } else if (Math.abs(dx) < dp(12) && Math.abs(dy) < dp(12)) {
                    toggleSystemUi();
                }
                return true;
            }
            return true;
        });
    }

    private void toggleSystemUi() {
        int flags = getWindow().getDecorView().getSystemUiVisibility();
        boolean hidden = (flags & View.SYSTEM_UI_FLAG_FULLSCREEN) != 0;
        if (hidden) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private void showTrackDialog(int trackType, String title) {
        if (player == null) return;
        try {
            new TrackSelectionDialogBuilder(this, title, player, trackType).build().show();
        } catch (Exception e) {
            Toast.makeText(this, "Track selection is unavailable for this media.", Toast.LENGTH_SHORT).show();
        }
    }

    private void cyclePlaybackSpeed() {
        if (player == null) return;
        int next = 0;
        for (int i = 0; i < speeds.length; i++) {
            if (Math.abs(speeds[i] - playbackSpeed) < 0.01f) { next = (i + 1) % speeds.length; break; }
        }
        playbackSpeed = speeds[next];
        player.setPlaybackSpeed(playbackSpeed);
        speedButton.setText(String.format(Locale.getDefault(), "%s×", playbackSpeed == (int) playbackSpeed
                ? Integer.toString((int) playbackSpeed) : Float.toString(playbackSpeed)));
    }

    private void seekBy(long offsetMs) {
        if (player == null) return;
        long position = Math.max(0, player.getCurrentPosition() + offsetMs);
        long duration = player.getDuration();
        if (duration != C.TIME_UNSET && duration > 0) position = Math.min(position, duration);
        player.seekTo(position);
    }

    private Uri resolveMediaUri(Uri input) {
        String path = input.getPath();
        if ("appassets.androidplatform.net".equals(input.getHost()) && path != null && path.startsWith("/device-media/")) {
            String[] parts = path.split("/");
            if (parts.length >= 4) {
                String kind = parts[2];
                long id = Long.parseLong(parts[3]);
                Uri collection = "audio".equals(kind) ? MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                        : "image".equals(kind) ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                        : MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                return ContentUris.withAppendedId(collection, id);
            }
        }
        return input;
    }

    private Button makeControlButton(String text) {
        Button button = new Button(this);
        button.setText(text);
        button.setTextColor(android.graphics.Color.WHITE);
        button.setTextSize(13);
        button.setAllCaps(false);
        button.setMinWidth(0);
        button.setMinimumWidth(0);
        button.setPadding(dp(4), 0, dp(4), 0);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xCC252A31);
        bg.setCornerRadius(dp(12));
        button.setBackground(bg);
        return button;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private String formatTime(long millis) {
        if (millis < 0 || millis == C.TIME_UNSET) return "00:00";
        long seconds = millis / 1000;
        long hours = seconds / 3600;
        long minutes = (seconds % 3600) / 60;
        long remaining = seconds % 60;
        return hours > 0 ? String.format(Locale.getDefault(), "%d:%02d:%02d", hours, minutes, remaining)
                : String.format(Locale.getDefault(), "%02d:%02d", minutes, remaining);
    }

    private void updatePlayPauseLabel() {
        if (playPauseButton != null && player != null)
            playPauseButton.setText(player.isPlaying() ? "Ⅱ" : "▶");
    }

    @Override protected void onStop() {
        uiHandler.removeCallbacks(progressUpdater);
        releasePlayer();
        super.onStop();
    }

    @Override protected void onDestroy() {
        uiHandler.removeCallbacks(progressUpdater);
        releasePlayer();
        super.onDestroy();
    }

    private void releasePlayer() {
        if (playerView != null) playerView.setPlayer(null);
        if (player != null) {
            player.release();
            player = null;
        }
    }
}
