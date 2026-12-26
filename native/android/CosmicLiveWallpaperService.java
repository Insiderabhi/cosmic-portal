package com.cosmicportal.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.MediaPlayer;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;
import java.io.File;

public class CosmicLiveWallpaperService extends WallpaperService {
    public static final String PREFS_NAME = "cosmic_portal_wallpaper";
    public static final String KEY_VIDEO_PATH = "live_video_path";
    public static final String KEY_VIDEO_VERSION = "live_video_version";

    @Override
    public Engine onCreateEngine() {
        return new CosmicVideoEngine();
    }

    private class CosmicVideoEngine extends Engine {
        private MediaPlayer mediaPlayer;
        private boolean isVisible = false;
        private long loadedVersion = -1;
        private final SharedPreferences prefs;

        private final SharedPreferences.OnSharedPreferenceChangeListener prefsListener =
                (sharedPreferences, key) -> {
                    if (KEY_VIDEO_PATH.equals(key) || KEY_VIDEO_VERSION.equals(key)) {
                        startPlaybackIfReady(true);
                    }
                };

        CosmicVideoEngine() {
            prefs = getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        }

        @Override
        public void onCreate(SurfaceHolder surfaceHolder) {
            super.onCreate(surfaceHolder);
            prefs.registerOnSharedPreferenceChangeListener(prefsListener);
        }

        @Override
        public void onSurfaceCreated(SurfaceHolder holder) {
            super.onSurfaceCreated(holder);
            startPlaybackIfReady(true);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            startPlaybackIfReady(false);
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            isVisible = visible;
            if (visible) {
                startPlaybackIfReady(false);
            } else if (mediaPlayer != null) {
                try {
                    if (mediaPlayer.isPlaying()) {
                        mediaPlayer.pause();
                    }
                } catch (IllegalStateException ignored) {}
            }
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            super.onSurfaceDestroyed(holder);
            releasePlayer();
        }

        @Override
        public void onDestroy() {
            prefs.unregisterOnSharedPreferenceChangeListener(prefsListener);
            releasePlayer();
            super.onDestroy();
        }

        private void startPlaybackIfReady(boolean forceReload) {
            SurfaceHolder holder = getSurfaceHolder();
            if (holder == null || holder.getSurface() == null || !holder.getSurface().isValid()) {
                return;
            }

            long version = prefs.getLong(KEY_VIDEO_VERSION, 0);
            String path = prefs.getString(KEY_VIDEO_PATH, null);
            if (path == null) {
                File defaultFile = new File(getFilesDir(), "live_wallpaper.mp4");
                if (defaultFile.exists()) {
                    path = defaultFile.getAbsolutePath();
                }
            }
            if (path == null || !new File(path).exists()) {
                return;
            }

            if (mediaPlayer != null && !forceReload && loadedVersion == version) {
                try {
                    if (isVisible && !mediaPlayer.isPlaying()) {
                        mediaPlayer.start();
                    }
                } catch (IllegalStateException ignored) {}
                return;
            }

            releasePlayer();
            try {
                MediaPlayer mp = new MediaPlayer();
                mp.setDataSource(path);
                mp.setSurface(holder.getSurface());
                mp.setVolume(0f, 0f);
                mp.setLooping(true);
                mp.setVideoScalingMode(MediaPlayer.VIDEO_SCALING_MODE_SCALE_TO_FIT_WITH_CROPPING);
                mp.setOnPreparedListener(player -> {
                    loadedVersion = version;
                    if (isVisible) {
                        player.start();
                    }
                });
                mp.setOnErrorListener((player, what, extra) -> {
                    releasePlayer();
                    return true;
                });
                mediaPlayer = mp;
                mp.prepareAsync();
            } catch (Exception ignored) {
                releasePlayer();
            }
        }

        private void releasePlayer() {
            if (mediaPlayer != null) {
                try {
                    mediaPlayer.stop();
                } catch (Exception ignored) {}
                try {
                    mediaPlayer.release();
                } catch (Exception ignored) {}
                mediaPlayer = null;
            }
        }
    }
}
