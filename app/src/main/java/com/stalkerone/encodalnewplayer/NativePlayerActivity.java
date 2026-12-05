package com.stalkerone.encodalnewplayer;

import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.content.ContentUris;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import android.widget.SeekBar;
import android.os.Handler;
import android.os.Looper;
import android.graphics.Typeface;
import android.view.Gravity;
import android.graphics.drawable.GradientDrawable;
import android.widget.Toast;

import androidx.annotation.Nullable;
import androidx.activity.ComponentActivity;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.PlayerView;

public class NativePlayerActivity extends ComponentActivity {
    public static final String EXTRA_URI = "media_uri";
    public static final String EXTRA_TITLE = "media_title";
    public static final String EXTRA_MIME = "media_mime";

    private ExoPlayer player;
    private PlayerView playerView;
    private Button playPauseButton;
    private SeekBar seekBar;
    private TextView titleView;
    private final Handler uiHandler = new Handler(Looper.getMainLooper());
    private boolean userSeeking = false;
    private final Runnable progressUpdater = new Runnable() {
        @Override public void run() {
            if (player != null && seekBar != null && !userSeeking) {
                long duration = player.getDuration();
                long position = player.getCurrentPosition();
                if (duration > 0 && duration != androidx.media3.common.C.TIME_UNSET) {
                    seekBar.setMax(1000);
                    seekBar.setProgress((int) Math.min(1000, position * 1000 / duration));
                } else {
                    seekBar.setProgress(0);
                }
            }
            uiHandler.postDelayed(this, 500);
        }
    };

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        );

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(android.graphics.Color.BLACK);
        playerView = new PlayerView(this);
        playerView.setUseController(false); // Encodal owns the playback controls and visual design.
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        playerView.setKeepScreenOn(true);
        root.addView(playerView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        LinearLayout topBar = new LinearLayout(this);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setPadding(dp(16), dp(10), dp(16), dp(10));
        topBar.setBackgroundColor(0x99090B0E);
        Button backButton = makeControlButton("‹");
        backButton.setContentDescription("Back");
        backButton.setOnClickListener(v -> finish());
        topBar.addView(backButton, new LinearLayout.LayoutParams(dp(48), dp(44)));
        titleView = new TextView(this);
        titleView.setTextColor(android.graphics.Color.WHITE);
        titleView.setTextSize(15);
        titleView.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        titleView.setSingleLine(true);
        titleView.setEllipsize(android.text.TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(0, -2, 1);
        titleParams.leftMargin = dp(10);
        topBar.addView(titleView, titleParams);
        FrameLayout.LayoutParams topParams = new FrameLayout.LayoutParams(-1, -2, Gravity.TOP);
        root.addView(topBar, topParams);

        LinearLayout bottomPanel = new LinearLayout(this);
        bottomPanel.setOrientation(LinearLayout.VERTICAL);
        bottomPanel.setPadding(dp(16), dp(12), dp(16), dp(18));
        bottomPanel.setBackground(new GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0x00101010, 0xCC090B0E, 0xF2090B0E}));
        LinearLayout.LayoutParams panelParams = new LinearLayout.LayoutParams(-1, -2);
        TextView timeLabel = new TextView(this);
        timeLabel.setTextColor(0xFFE8EAF0);
        timeLabel.setTextSize(12);
        timeLabel.setText("00:00  /  00:00");
        bottomPanel.addView(timeLabel, new LinearLayout.LayoutParams(-1, -2));
        seekBar = new SeekBar(this);
        seekBar.setMax(1000);
        bottomPanel.addView(seekBar, new LinearLayout.LayoutParams(-1, dp(34)));
        LinearLayout controls = new LinearLayout(this);
        controls.setGravity(Gravity.CENTER);
        Button back10 = makeControlButton("−10");
        Button forward10 = makeControlButton("+10");
        playPauseButton = makeControlButton("Ⅱ");
        playPauseButton.setContentDescription("Play or pause");
        LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(dp(64), dp(48));
        controls.addView(back10, buttonParams);
        LinearLayout.LayoutParams mainButtonParams = new LinearLayout.LayoutParams(dp(76), dp(48));
        mainButtonParams.leftMargin = dp(12);
        mainButtonParams.rightMargin = dp(12);
        controls.addView(playPauseButton, mainButtonParams);
        controls.addView(forward10, buttonParams);
        bottomPanel.addView(controls);
        FrameLayout.LayoutParams bottomParams = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM);
        root.addView(bottomPanel, bottomParams);
        back10.setOnClickListener(v -> { if (player != null) player.seekTo(Math.max(0, player.getCurrentPosition() - 10000)); });
        forward10.setOnClickListener(v -> { if (player != null) player.seekTo(player.getCurrentPosition() + 10000); });
        playPauseButton.setOnClickListener(v -> {
            if (player == null) return;
            if (player.isPlaying()) player.pause(); else player.play();
            updatePlayPauseLabel();
        });
        seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar bar, int progress, boolean fromUser) {
                if (fromUser && player != null) {
                    long duration = player.getDuration();
                    if (duration > 0 && duration != androidx.media3.common.C.TIME_UNSET) {
                        timeLabel.setText(formatTime(duration * progress / 1000) + "  /  " + formatTime(duration));
                    }
                }
            }
            @Override public void onStartTrackingTouch(SeekBar bar) { userSeeking = true; }
            @Override public void onStopTrackingTouch(SeekBar bar) {
                userSeeking = false;
                if (player != null) {
                    long duration = player.getDuration();
                    if (duration > 0 && duration != androidx.media3.common.C.TIME_UNSET) player.seekTo(duration * bar.getProgress() / 1000);
                }
            }
        });
        uiHandler.post(progressUpdater);
        setContentView(root);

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
            Toast.makeText(this, "This media location could not be opened.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }

        try {
            player = new ExoPlayer.Builder(this).build();
            playerView.setPlayer(player);
            player.addListener(new Player.Listener() {
                @Override public void onIsPlayingChanged(boolean isPlaying) { updatePlayPauseLabel(); }
                @Override
                public void onPlayerError(PlaybackException error) {
                    String detail = "Playback failed: " + error.getErrorCodeName()
                            + ". This file may use an unsupported codec, require network access, or have an invalid URL.";
                    Toast.makeText(NativePlayerActivity.this, detail, Toast.LENGTH_LONG).show();
                }
            });

            MediaItem.Builder item = new MediaItem.Builder().setUri(uri)
                    .setMediaId(title == null ? uri.toString() : title);
            String lower = rawUri.toLowerCase();
            if (lower.contains(".m3u8") || (mime != null && mime.toLowerCase().contains("mpegurl"))) {
                item.setMimeType(MimeTypes.APPLICATION_M3U8);
            } else if (lower.contains(".mpd") || (mime != null && mime.toLowerCase().contains("dash+xml"))) {
                item.setMimeType(MimeTypes.APPLICATION_MPD);
            } else if (lower.contains(".ism") || lower.contains(".isml")
                    || (mime != null && mime.toLowerCase().contains("vnd.ms-sstr"))) {
                item.setMimeType(MimeTypes.APPLICATION_SS);
            }
            // For ordinary files, let Media3 sniff the container/codec instead of forcing
            // a possibly inaccurate MIME type supplied by a MediaStore provider.
            player.setMediaItem(item.build());
            player.prepare();
            player.play();
        } catch (Exception e) {
            Toast.makeText(this, "Could not start the Android media player.", Toast.LENGTH_LONG).show();
            finish();
        }
    }

    private Uri resolveMediaUri(Uri input) {
        String path = input.getPath();
        if ("appassets.androidplatform.net".equals(input.getHost())
                && path != null && path.startsWith("/device-media/")) {
            String[] parts = path.split("/");
            if (parts.length >= 4) {
                String kind = parts[2];
                long id = Long.parseLong(parts[3]);
                Uri collection = "audio".equals(kind)
                        ? MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                        : "image".equals(kind)
                        ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                        : MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                return ContentUris.withAppendedId(collection, id);
            }
        }
        return input;
    }

    @Override
    protected void onStop() {
        super.onStop();
        releasePlayer();
    }

    @Override
    protected void onDestroy() {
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
