package com.stalkerone.encodalnewplayer;

import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.content.ContentUris;
import android.view.View;
import android.widget.FrameLayout;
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
        playerView.setUseController(true);
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        playerView.setKeepScreenOn(true);
        root.addView(playerView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        String rawUri = getIntent().getStringExtra(EXTRA_URI);
        String title = getIntent().getStringExtra(EXTRA_TITLE);
        String mime = getIntent().getStringExtra(EXTRA_MIME);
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
