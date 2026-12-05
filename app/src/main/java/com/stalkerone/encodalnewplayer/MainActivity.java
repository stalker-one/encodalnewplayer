package com.stalkerone.encodalnewplayer;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Size;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends ComponentActivity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/index.html";
    private static final String DEVICE_MEDIA_PREFIX = "/device-media/";
    private static final String DEVICE_THUMB_PREFIX = "/device-thumb/";

    private WebView webView;
    private FrameLayout rootContainer;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private ValueCallback<Uri[]> filePathCallback;

    private final ExecutorService mediaExecutor = Executors.newSingleThreadExecutor();
    private volatile boolean pageLoaded = false;
    private boolean startupPermissionPrompted = false;
    private volatile boolean nativePlayerLaunched = false;

    private final ActivityResultLauncher<String[]> permissionLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestMultiplePermissions(), result -> {
                // Immediately refresh device media library after user responds (Allow all, Select photos/videos, or Deny)
                scanAndPushMediaToWeb();
            });

    private final ActivityResultLauncher<Intent> filePickerLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (filePathCallback == null) return;
                Uri[] uris = null;
                if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    ClipData clipData = data.getClipData();
                    if (clipData != null && clipData.getItemCount() > 0) {
                        List<Uri> list = new ArrayList<>();
                        for (int i = 0; i < clipData.getItemCount(); i++) {
                            Uri itemUri = clipData.getItemAt(i).getUri();
                            if (itemUri != null) list.add(itemUri);
                        }
                        uris = list.toArray(new Uri[0]);
                    } else if (data.getData() != null) {
                        uris = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(uris);
                filePathCallback = null;
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootContainer = new FrameLayout(this);
        rootContainer.setBackgroundColor(Color.parseColor("#090B0E"));

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer, (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#090B0E"));
        rootContainer.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        setContentView(rootContainer);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);

        webView.addJavascriptInterface(new EncodalAndroidBridge(), "EncodalAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url != null && APP_HOST.equals(url.getHost())) {
                    String path = url.getPath();
                    if (path == null || path.equals("/") || path.isEmpty()) {
                        path = "/index.html";
                    }

                    if (path.startsWith(DEVICE_MEDIA_PREFIX)) {
                        return handleDeviceMediaRequest(path.substring(DEVICE_MEDIA_PREFIX.length()), request);
                    }
                    if (path.startsWith(DEVICE_THUMB_PREFIX)) {
                        return handleDeviceThumbRequest(path.substring(DEVICE_THUMB_PREFIX.length()));
                    }

                    String assetPath = "www" + path;
                    try {
                        InputStream stream = getAssets().open(assetPath);
                        return new WebResourceResponse(guessMimeType(assetPath), "UTF-8", stream);
                    } catch (IOException ignored) {
                        if (!path.contains(".")) {
                            try {
                                InputStream fallback = getAssets().open("www/index.html");
                                return new WebResourceResponse("text/html", "UTF-8", fallback);
                            } catch (IOException ignored2) {
                            }
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                scanAndPushMediaToWeb();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url != null && !APP_HOST.equals(url.getHost())
                        && ("http".equals(url.getScheme()) || "https".equals(url.getScheme()))) {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                    return true;
                }
                return false;
            }
        });

        WebChromeClient chromeClient = new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    filePickerLauncher.launch(intent);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                rootContainer.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                ));
                webView.setVisibility(View.GONE);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                rootContainer.removeView(customView);
                customView = null;
                webView.setVisibility(View.VISIBLE);
                if (customViewCallback != null) {
                    customViewCallback.onCustomViewHidden();
                    customViewCallback = null;
                }
            }
        };
        webView.setWebChromeClient(chromeClient);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (customView != null) {
                    chromeClient.onHideCustomView();
                } else if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });

        webView.loadUrl(START_URL);

        // Request media access automatically when the app opens
        requestStartupPermissionsIfNeeded();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pageLoaded) {
            scanAndPushMediaToWeb();
            if (nativePlayerLaunched && webView != null) {
                nativePlayerLaunched = false;
                webView.post(() -> webView.evaluateJavascript(
                        "if (window.__encodalNativePlayerReturned) window.__encodalNativePlayerReturned();", null));
            }
        }
    }

    private void requestStartupPermissionsIfNeeded() {
        if (startupPermissionPrompted) return;
        startupPermissionPrompted = true;
        PermissionStateSnapshot state = readPermissionState();
        if (!"granted".equals(state.status)) {
            permissionLauncher.launch(getRequiredMediaPermissions());
        }
    }

    private String[] getRequiredMediaPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            return new String[]{
                    Manifest.permission.READ_MEDIA_VIDEO,
                    Manifest.permission.READ_MEDIA_IMAGES,
                    Manifest.permission.READ_MEDIA_AUDIO,
                    Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED
            };
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return new String[]{
                    Manifest.permission.READ_MEDIA_VIDEO,
                    Manifest.permission.READ_MEDIA_IMAGES,
                    Manifest.permission.READ_MEDIA_AUDIO
            };
        } else {
            return new String[]{
                    Manifest.permission.READ_EXTERNAL_STORAGE
            };
        }
    }

    private boolean isGranted(String permission) {
        return ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED;
    }

    private PermissionStateSnapshot readPermissionState() {
        PermissionStateSnapshot snap = new PermissionStateSnapshot();
        snap.apiLevel = Build.VERSION.SDK_INT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            snap.hasVideo = isGranted(Manifest.permission.READ_MEDIA_VIDEO);
            snap.hasImages = isGranted(Manifest.permission.READ_MEDIA_IMAGES);
            snap.hasAudio = isGranted(Manifest.permission.READ_MEDIA_AUDIO);
            snap.hasLimitedVisual = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
                    && isGranted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)
                    && (!snap.hasVideo || !snap.hasImages);

            if (snap.hasVideo && snap.hasImages && snap.hasAudio) {
                snap.status = "granted";
            } else if (snap.hasLimitedVisual || snap.hasVideo || snap.hasImages || snap.hasAudio) {
                snap.status = "limited";
            } else {
                snap.status = "denied";
            }
        } else {
            boolean legacyGranted = isGranted(Manifest.permission.READ_EXTERNAL_STORAGE);
            snap.hasVideo = legacyGranted;
            snap.hasImages = legacyGranted;
            snap.hasAudio = legacyGranted;
            snap.hasLimitedVisual = false;
            snap.status = legacyGranted ? "granted" : "denied";
        }
        return snap;
    }

    private void scanAndPushMediaToWeb() {
        mediaExecutor.execute(() -> {
            PermissionStateSnapshot state = readPermissionState();
            JSONArray items = queryDeviceMedia(state);
            JSONObject payload = new JSONObject();
            try {
                payload.put("permissionState", state.toJson());
                payload.put("items", items);
            } catch (JSONException ignored) {
            }

            final String jsonString = payload.toString();
            runOnUiThread(() -> {
                if (webView != null) {
                    String js = "window.__encodalLastAndroidMediaSync = " + jsonString + ";"
                            + "if (window.__encodalOnAndroidMediaSync) { window.__encodalOnAndroidMediaSync(window.__encodalLastAndroidMediaSync); }";
                    webView.evaluateJavascript(js, null);
                }
            });
        });
    }

    private JSONArray queryDeviceMedia(PermissionStateSnapshot state) {
        JSONArray out = new JSONArray();
        ContentResolver cr = getContentResolver();

        if (state.hasVideo || state.hasLimitedVisual) {
            queryCollection(cr, MediaStore.Video.Media.EXTERNAL_CONTENT_URI, "video", out);
        }
        if (state.hasAudio) {
            queryCollection(cr, MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, "audio", out);
        }
        if (state.hasImages || state.hasLimitedVisual) {
            queryCollection(cr, MediaStore.Images.Media.EXTERNAL_CONTENT_URI, "image", out);
        }
        return out;
    }

    private void queryCollection(ContentResolver cr, Uri collection, String kind, JSONArray out) {
        List<String> cols = new ArrayList<>();
        cols.add(MediaStore.MediaColumns._ID);
        cols.add(MediaStore.MediaColumns.DISPLAY_NAME);
        cols.add(MediaStore.MediaColumns.MIME_TYPE);
        cols.add(MediaStore.MediaColumns.SIZE);
        cols.add(MediaStore.MediaColumns.DATE_ADDED);
        cols.add(MediaStore.MediaColumns.WIDTH);
        cols.add(MediaStore.MediaColumns.HEIGHT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            cols.add(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME);
        }
        if ("video".equals(kind) || "audio".equals(kind)) {
            cols.add(MediaStore.MediaColumns.DURATION);
        }
        if ("audio".equals(kind)) {
            cols.add(MediaStore.Audio.AudioColumns.ARTIST);
            cols.add(MediaStore.Audio.AudioColumns.ALBUM);
        }

        String sortOrder = MediaStore.MediaColumns.DATE_ADDED + " DESC";
        try (Cursor cursor = cr.query(collection, cols.toArray(new String[0]), null, null, sortOrder)) {
            if (cursor == null) return;
            int idCol = cursor.getColumnIndexOrThrow(MediaStore.MediaColumns._ID);
            int nameCol = cursor.getColumnIndex(MediaStore.MediaColumns.DISPLAY_NAME);
            int mimeCol = cursor.getColumnIndex(MediaStore.MediaColumns.MIME_TYPE);
            int sizeCol = cursor.getColumnIndex(MediaStore.MediaColumns.SIZE);
            int dateCol = cursor.getColumnIndex(MediaStore.MediaColumns.DATE_ADDED);
            int widthCol = cursor.getColumnIndex(MediaStore.MediaColumns.WIDTH);
            int heightCol = cursor.getColumnIndex(MediaStore.MediaColumns.HEIGHT);
            int bucketCol = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? cursor.getColumnIndex(MediaStore.MediaColumns.BUCKET_DISPLAY_NAME) : -1;
            int durCol = ("video".equals(kind) || "audio".equals(kind))
                    ? cursor.getColumnIndex(MediaStore.MediaColumns.DURATION) : -1;
            int artistCol = "audio".equals(kind)
                    ? cursor.getColumnIndex(MediaStore.Audio.AudioColumns.ARTIST) : -1;
            int albumCol = "audio".equals(kind)
                    ? cursor.getColumnIndex(MediaStore.Audio.AudioColumns.ALBUM) : -1;

            int count = 0;
            while (cursor.moveToNext() && count < 600) {
                long mediaId = cursor.getLong(idCol);
                String title = nameCol >= 0 ? cursor.getString(nameCol) : null;
                if (title == null || title.isEmpty()) {
                    title = kind + "_" + mediaId;
                }
                String mime = mimeCol >= 0 ? cursor.getString(mimeCol) : null;
                if (mime == null || mime.isEmpty()) {
                    mime = "audio".equals(kind) ? "audio/mpeg" : "image".equals(kind) ? "image/jpeg" : "video/mp4";
                }
                long sizeBytes = sizeCol >= 0 ? cursor.getLong(sizeCol) : 0L;
                long addedAtSec = dateCol >= 0 ? cursor.getLong(dateCol) : 0L;
                int width = widthCol >= 0 ? cursor.getInt(widthCol) : 0;
                int height = heightCol >= 0 ? cursor.getInt(heightCol) : 0;
                long durationMs = durCol >= 0 ? cursor.getLong(durCol) : 0L;
                String folderName = bucketCol >= 0 ? cursor.getString(bucketCol) : null;
                if (folderName == null || folderName.trim().isEmpty()) {
                    folderName = "audio".equals(kind) ? "Device Music"
                            : "image".equals(kind) ? "Device Photos" : "Device Videos";
                }

                JSONObject item = new JSONObject();
                item.put("id", "android_" + kind + "_" + mediaId);
                item.put("title", title);
                item.put("uri", "https://" + APP_HOST + DEVICE_MEDIA_PREFIX + kind + "/" + mediaId);
                item.put("mimeType", mime);
                item.put("kind", kind);
                item.put("durationMs", Math.max(0L, durationMs));
                item.put("sizeBytes", Math.max(0L, sizeBytes));
                item.put("width", Math.max(0, width));
                item.put("height", Math.max(0, height));
                item.put("folderName", folderName);
                item.put("addedAt", addedAtSec > 0 ? addedAtSec * 1000L : System.currentTimeMillis());

                if ("video".equals(kind) || "image".equals(kind)) {
                    item.put("thumbnailDataUrl",
                            "https://" + APP_HOST + DEVICE_THUMB_PREFIX + kind + "/" + mediaId);
                }
                if ("audio".equals(kind)) {
                    String artist = artistCol >= 0 ? cursor.getString(artistCol) : null;
                    String album = albumCol >= 0 ? cursor.getString(albumCol) : null;
                    if (artist != null && !artist.isEmpty() && !"<unknown>".equals(artist)) {
                        item.put("artist", artist);
                    }
                    if (album != null && !album.isEmpty()) {
                        item.put("album", album);
                    }
                }
                out.put(item);
                count++;
            }
        } catch (Exception ignored) {
        }
    }

    private WebResourceResponse handleDeviceMediaRequest(String tail, WebResourceRequest request) {
        String[] parts = tail.split("/");
        if (parts.length < 2) return null;
        String kind = parts[0];
        long mediaId;
        try {
            mediaId = Long.parseLong(parts[1]);
        } catch (NumberFormatException e) {
            return null;
        }

        Uri contentUri = contentUriFor(kind, mediaId);
        if (contentUri == null) return null;

        ContentResolver cr = getContentResolver();
        String mimeType = cr.getType(contentUri);
        if (mimeType == null || mimeType.isEmpty()) {
            mimeType = "audio".equals(kind) ? "audio/mpeg" : "image".equals(kind) ? "image/jpeg" : "video/mp4";
        }

        try {
            AssetFileDescriptor afd = cr.openAssetFileDescriptor(contentUri, "r");
            if (afd == null) return null;
            long totalLength = afd.getLength();
            // Some MediaStore providers report UNKNOWN_LENGTH (-1) on the AssetFileDescriptor
            // even when the underlying file descriptor knows its size. Resolve that size so
            // Android WebView can honour video seeking and byte-range requests.
            if (totalLength <= 0) {
                try {
                    totalLength = afd.getParcelFileDescriptor().getStatSize();
                } catch (Exception ignored) {
                    // Fall back to a sequential stream if the provider cannot report a size.
                }
            }
            if (totalLength <= 0) {
                FileInputStream fis = afd.createInputStream();
                Map<String, String> headers = new HashMap<>();
                headers.put("Access-Control-Allow-Origin", "*");
                return new WebResourceResponse(mimeType, null, 200, "OK", headers, fis);
            }

            String rangeHeader = null;
            if (request.getRequestHeaders() != null) {
                for (Map.Entry<String, String> entry : request.getRequestHeaders().entrySet()) {
                    if ("range".equalsIgnoreCase(entry.getKey())) {
                        rangeHeader = entry.getValue();
                        break;
                    }
                }
            }

            long start = 0;
            long end = totalLength - 1;
            boolean isPartial = false;

            if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                isPartial = true;
                String spec = rangeHeader.substring("bytes=".length()).trim();
                int comma = spec.indexOf(',');
                if (comma > 0) spec = spec.substring(0, comma).trim();
                int dash = spec.indexOf('-');
                if (dash >= 0) {
                    String sStart = spec.substring(0, dash).trim();
                    String sEnd = spec.substring(dash + 1).trim();
                    if (!sStart.isEmpty()) {
                        start = Long.parseLong(sStart);
                        if (!sEnd.isEmpty()) {
                            end = Math.min(totalLength - 1, Long.parseLong(sEnd));
                        }
                    } else if (!sEnd.isEmpty()) {
                        long suffix = Long.parseLong(sEnd);
                        start = Math.max(0, totalLength - suffix);
                    }
                }
            }

            if (start < 0 || start >= totalLength || end < start) {
                afd.close();
                Map<String, String> errHeaders = new HashMap<>();
                errHeaders.put("Content-Range", "bytes */" + totalLength);
                return new WebResourceResponse("text/plain", "UTF-8", 416, "Range Not Satisfiable",
                        errHeaders, new ByteArrayInputStream(new byte[0]));
            }

            long contentLength = end - start + 1;
            FileInputStream fis = afd.createInputStream();
            long skipped = 0;
            while (skipped < start) {
                long step = fis.skip(start - skipped);
                if (step <= 0) break;
                skipped += step;
            }

            InputStream bounded = new BoundedFdInputStream(fis, afd, contentLength);
            Map<String, String> headers = new HashMap<>();
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Length", String.valueOf(contentLength));
            headers.put("Access-Control-Allow-Origin", "*");

            if (isPartial) {
                headers.put("Content-Range", "bytes " + start + "-" + end + "/" + totalLength);
                return new WebResourceResponse(mimeType, null, 206, "Partial Content", headers, bounded);
            } else {
                return new WebResourceResponse(mimeType, null, 200, "OK", headers, bounded);
            }
        } catch (Exception ignored) {
            return null;
        }
    }

    private WebResourceResponse handleDeviceThumbRequest(String tail) {
        String[] parts = tail.split("/");
        if (parts.length < 2) return null;
        String kind = parts[0];
        long mediaId;
        try {
            mediaId = Long.parseLong(parts[1]);
        } catch (NumberFormatException e) {
            return null;
        }

        Uri contentUri = contentUriFor(kind, mediaId);
        if (contentUri == null) return null;

        try {
            Bitmap bmp = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                bmp = getContentResolver().loadThumbnail(contentUri, new Size(320, 180), null);
            } else if ("video".equals(kind)) {
                bmp = MediaStore.Video.Thumbnails.getThumbnail(
                        getContentResolver(), mediaId, MediaStore.Video.Thumbnails.MINI_KIND, null);
            } else if ("image".equals(kind)) {
                bmp = MediaStore.Images.Thumbnails.getThumbnail(
                        getContentResolver(), mediaId, MediaStore.Images.Thumbnails.MINI_KIND, null);
            }
            if (bmp == null) return null;
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 78, baos);
            bmp.recycle();
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "public, max-age=3600");
            return new WebResourceResponse("image/jpeg", null, 200, "OK", headers,
                    new ByteArrayInputStream(baos.toByteArray()));
        } catch (Exception ignored) {
            return null;
        }
    }

    private static Uri contentUriFor(String kind, long id) {
        if ("video".equals(kind)) {
            return ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id);
        }
        if ("audio".equals(kind)) {
            return ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
        }
        if ("image".equals(kind)) {
            return ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);
        }
        return null;
    }

    private static String guessMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    @Override
    protected void onDestroy() {
        mediaExecutor.shutdownNow();
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    private static class PermissionStateSnapshot {
        int apiLevel;
        String status = "denied";
        boolean hasVideo;
        boolean hasImages;
        boolean hasAudio;
        boolean hasLimitedVisual;

        JSONObject toJson() {
            JSONObject obj = new JSONObject();
            try {
                obj.put("isAndroid", true);
                obj.put("apiLevel", apiLevel);
                obj.put("status", status);
                obj.put("hasVideo", hasVideo);
                obj.put("hasImages", hasImages);
                obj.put("hasAudio", hasAudio);
                obj.put("hasLimitedVisual", hasLimitedVisual);
            } catch (JSONException ignored) {
            }
            return obj;
        }
    }

    private class EncodalAndroidBridge {
        @JavascriptInterface
        public String getPermissionState() {
            return readPermissionState().toJson().toString();
        }

        @JavascriptInterface
        public void requestMediaPermissions() {
            runOnUiThread(() -> permissionLauncher.launch(getRequiredMediaPermissions()));
        }

        @JavascriptInterface
        public void refreshDeviceMedia() {
            scanAndPushMediaToWeb();
        }

        @JavascriptInterface
        public void openNativePlayer(String uri, String title, String mimeType) {
            if (uri == null || uri.trim().isEmpty()) return;
            runOnUiThread(() -> {
                nativePlayerLaunched = true;
                Intent intent = new Intent(MainActivity.this, NativePlayerActivity.class);
                intent.putExtra(NativePlayerActivity.EXTRA_URI, uri);
                intent.putExtra(NativePlayerActivity.EXTRA_TITLE, title == null ? "" : title);
                intent.putExtra(NativePlayerActivity.EXTRA_MIME, mimeType == null ? "" : mimeType);
                startActivity(intent);
            });
        }

        @JavascriptInterface
        public void openWebsitePlayer(String url, String title) {
            if (url == null || url.trim().isEmpty()) return;
            Uri parsed = Uri.parse(url);
            String scheme = parsed.getScheme();
            if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) return;
            runOnUiThread(() -> {
                Intent intent = new Intent(MainActivity.this, WebsitePlayerActivity.class);
                intent.putExtra(WebsitePlayerActivity.EXTRA_URL, url);
                intent.putExtra(WebsitePlayerActivity.EXTRA_TITLE, title == null ? "Encodal Player" : title);
                startActivity(intent);
            });
        }

        @JavascriptInterface
        public void openAppSettings() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", getPackageName(), null));
                startActivity(intent);
            });
        }
    }

    private static class BoundedFdInputStream extends FilterInputStream {
        private final AssetFileDescriptor afd;
        private long remaining;

        BoundedFdInputStream(InputStream in, AssetFileDescriptor afd, long maxBytes) {
            super(in);
            this.afd = afd;
            this.remaining = maxBytes;
        }

        @Override
        public int read() throws IOException {
            if (remaining <= 0) return -1;
            int b = super.read();
            if (b != -1) remaining--;
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            if (remaining <= 0) return -1;
            int toRead = (int) Math.min(len, remaining);
            int readCount = super.read(b, off, toRead);
            if (readCount > 0) remaining -= readCount;
            return readCount;
        }

        @Override
        public void close() throws IOException {
            try {
                super.close();
            } finally {
                try {
                    afd.close();
                } catch (IOException ignored) {
                }
            }
        }
    }
}
