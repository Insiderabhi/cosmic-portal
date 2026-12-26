package com.cosmicportal.app;

import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "WallpaperBridge")
public class WallpaperBridgePlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void setStillWallpaper(PluginCall call) {
        String base64 = call.getString("base64");
        String target = call.getString("target", "both");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing image data");
            return;
        }

        executor.execute(() -> {
            try {
                String clean = base64.contains(",") ? base64.substring(base64.indexOf(",") + 1) : base64;
                byte[] bytes = Base64.decode(clean, Base64.DEFAULT);
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bitmap == null) {
                    call.reject("Could not decode image");
                    return;
                }

                WallpaperManager wm = WallpaperManager.getInstance(getContext());
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    int flags = WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK;
                    if ("home".equals(target)) {
                        flags = WallpaperManager.FLAG_SYSTEM;
                    } else if ("lock".equals(target)) {
                        flags = WallpaperManager.FLAG_LOCK;
                    }
                    wm.setBitmap(bitmap, null, true, flags);
                } else {
                    wm.setBitmap(bitmap);
                }

                bitmap.recycle();
                JSObject result = new JSObject();
                result.put("ok", true);
                result.put("target", target);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Failed to set wallpaper: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void setLiveWallpaper(PluginCall call) {
        String urlStr = call.getString("url");
        if (urlStr == null || urlStr.isEmpty()) {
            call.reject("Missing video URL");
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                Context context = getContext();
                File tempFile = new File(context.getFilesDir(), "live_wallpaper_tmp.mp4");
                File finalFile = new File(context.getFilesDir(), "live_wallpaper.mp4");

                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.setInstanceFollowRedirects(true);
                conn.connect();

                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    call.reject("Video download failed with HTTP " + code);
                    return;
                }

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(tempFile)) {
                    byte[] buffer = new byte[16384];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                    }
                    out.flush();
                }

                if (finalFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    finalFile.delete();
                }
                if (!tempFile.renameTo(finalFile)) {
                    call.reject("Could not finalize live wallpaper video");
                    return;
                }

                SharedPreferences prefs = context.getSharedPreferences(
                        CosmicLiveWallpaperService.PREFS_NAME, Context.MODE_PRIVATE);
                long nextVersion = prefs.getLong(CosmicLiveWallpaperService.KEY_VIDEO_VERSION, 0) + 1;
                prefs.edit()
                        .putString(CosmicLiveWallpaperService.KEY_VIDEO_PATH, finalFile.getAbsolutePath())
                        .putLong(CosmicLiveWallpaperService.KEY_VIDEO_VERSION, nextVersion)
                        .apply();

                getActivity().runOnUiThread(() -> {
                    try {
                        Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
                        intent.putExtra(
                                WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                                new ComponentName(context, CosmicLiveWallpaperService.class)
                        );
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getActivity().startActivity(intent);

                        JSObject result = new JSObject();
                        result.put("ok", true);
                        call.resolve(result);
                    } catch (Exception e) {
                        call.reject("Live wallpaper picker unavailable: " + e.getMessage(), e);
                    }
                });
            } catch (Exception e) {
                call.reject("Failed to prepare live wallpaper: " + e.getMessage(), e);
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    @PluginMethod
    public void saveMedia(PluginCall call) {
        String base64 = call.getString("base64");
        String fileName = call.getString("fileName", "cosmic-portal.jpg");
        String mimeType = call.getString("mimeType", "image/jpeg");

        if (base64 == null || base64.isEmpty()) {
            call.reject("Missing media data");
            return;
        }

        executor.execute(() -> {
            try {
                String clean = base64.contains(",") ? base64.substring(base64.indexOf(",") + 1) : base64;
                byte[] bytes = Base64.decode(clean, Base64.DEFAULT);
                boolean isVideo = mimeType.startsWith("video/");

                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);

                Uri collection;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.put(
                            MediaStore.MediaColumns.RELATIVE_PATH,
                            (isVideo ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Cosmic Portal"
                    );
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    collection = isVideo
                            ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                            : MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                } else {
                    collection = isVideo
                            ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                            : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                }

                Uri uri = resolver.insert(collection, values);
                if (uri == null) {
                    call.reject("Could not create MediaStore entry");
                    return;
                }

                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) {
                        call.reject("Could not open output stream");
                        return;
                    }
                    out.write(bytes);
                    out.flush();
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.clear();
                    values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);
                }

                JSObject result = new JSObject();
                result.put("ok", true);
                result.put("uri", uri.toString());
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Failed to save media: " + e.getMessage(), e);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
