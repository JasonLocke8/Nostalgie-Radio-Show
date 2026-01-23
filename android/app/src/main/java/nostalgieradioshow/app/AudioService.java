package nostalgieradioshow.app;

import android.app.Service;
import android.content.Intent;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Binder;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.NotificationChannel;
import android.app.PendingIntent;
import android.os.Build;
import android.util.Log;

public class AudioService extends Service {

    private static final int NOTIFICATION_ID = 1;
    private static final String CHANNEL_ID = "media_playback";
    private static final String STREAM_URL = "https://nostalgie.radioca.st/stream";
    private static final String TAG = "AudioService";
    
    private static final String ACTION_PLAY = "nostalgieradioshow.app.PLAY";
    private static final String ACTION_PAUSE = "nostalgieradioshow.app.PAUSE";
    private static final String ACTION_STOP = "nostalgieradioshow.app.STOP";
    private static final String ACTION_TOGGLE_PLAYBACK = "nostalgieradioshow.app.TOGGLE_PLAYBACK";

    private final IBinder binder = new LocalBinder();
    private MediaPlayer mediaPlayer;
    private MediaSession mediaSession;
    private NotificationManager notificationManager;
    private boolean isPreparing = false;
    private boolean shouldPlayWhenReady = false;
    
    public interface PlaybackStateListener {
        void onPlaybackStateChanged(boolean isPlaying);
    }
    
    private PlaybackStateListener playbackStateListener;
    
    public void setPlaybackStateListener(PlaybackStateListener listener) {
        this.playbackStateListener = listener;
    }
    
    private void notifyPlaybackStateChanged() {
        if (playbackStateListener != null) {
            playbackStateListener.onPlaybackStateChanged(isPlaying());
        }
    }

    public class LocalBinder extends Binder {
        AudioService getService() {
            return AudioService.this;
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        
        Log.d(TAG, "Creating AudioService");
        
        notificationManager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        
        // Crear canal de notificaciones para Android 8+
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Media Playback",
                    NotificationManager.IMPORTANCE_LOW
            );
            notificationManager.createNotificationChannel(channel);
        }
        
        initializeMediaPlayer();
        
        // Crear Media Session
        mediaSession = new MediaSession(this, "AudioService");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                Log.d(TAG, "MediaSession onPlay");
                play();
            }

            @Override
            public void onPause() {
                Log.d(TAG, "MediaSession onPause");
                pause();
            }

            @Override
            public void onStop() {
                Log.d(TAG, "MediaSession onStop");
                stop();
            }
        });
    }

    private void initializeMediaPlayer() {
        if (mediaPlayer != null) {
            try {
                mediaPlayer.release();
            } catch (Exception e) {
                Log.e(TAG, "Error releasing mediaPlayer", e);
            }
        }
        
        mediaPlayer = new MediaPlayer();
        mediaPlayer.setAudioStreamType(android.media.AudioManager.STREAM_MUSIC);
        
        // Configurar listeners
        mediaPlayer.setOnPreparedListener(mp -> {
            Log.d(TAG, "MediaPlayer prepared, duration: " + mp.getDuration());
            isPreparing = false;
            if (shouldPlayWhenReady) {
                Log.d(TAG, "Starting playback after prepare");
                mediaPlayer.start();
                updatePlaybackState(PlaybackState.STATE_PLAYING);
                updateNotification("Playing");
                notifyPlaybackStateChanged();
            }
        });
        
        mediaPlayer.setOnErrorListener((mp, what, extra) -> {
            Log.e(TAG, "MediaPlayer Error: what=" + what + " extra=" + extra);
            isPreparing = false;
            shouldPlayWhenReady = false;
            updatePlaybackState(PlaybackState.STATE_ERROR);
            updateNotification("Error");
            return true;
        });
        
        mediaPlayer.setOnBufferingUpdateListener((mp, percent) -> {
            Log.d(TAG, "Buffering: " + percent + "%");
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d(TAG, "Service started");
        
        // Manejar acciones de la notificación
        if (intent != null && intent.getAction() != null) {
            String action = intent.getAction();
            Log.d(TAG, "Received action: " + action);
            
            switch (action) {
                case ACTION_PLAY:
                    play();
                    break;
                case ACTION_PAUSE:
                    pause();
                    break;
                case ACTION_STOP:
                    stop();
                    break;
                case ACTION_TOGGLE_PLAYBACK:
                    if (mediaPlayer != null && mediaPlayer.isPlaying()) {
                        stop();
                    } else {
                        play();
                    }
                    break;
            }
        }
        
        startForeground(NOTIFICATION_ID, buildNotification("Paused"));
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        Log.d(TAG, "Service bound");
        return binder;
    }

    public void play() {
        Log.d(TAG, "play() called - isPlaying: " + (mediaPlayer != null ? mediaPlayer.isPlaying() : "null"));
        
        if (mediaPlayer == null) {
            Log.e(TAG, "MediaPlayer is null");
            return;
        }
        
        try {
            if (mediaPlayer.isPlaying()) {
                Log.d(TAG, "Already playing");
                return;
            }
            
            if (isPreparing) {
                Log.d(TAG, "Already preparing");
                shouldPlayWhenReady = true;
                return;
            }
            
            Log.d(TAG, "Starting prepare - URL: " + STREAM_URL);
            shouldPlayWhenReady = true;
            isPreparing = true;
            
            mediaPlayer.reset();
            mediaPlayer.setDataSource(STREAM_URL);
            mediaPlayer.prepareAsync();
            
            updatePlaybackState(PlaybackState.STATE_BUFFERING);
            updateNotification("Buffering...");
            
        } catch (Exception e) {
            Log.e(TAG, "Error in play()", e);
            isPreparing = false;
            shouldPlayWhenReady = false;
            updatePlaybackState(PlaybackState.STATE_ERROR);
            updateNotification("Error");
        }
    }

    public void pause() {
        Log.d(TAG, "pause() called");
        
        if (mediaPlayer == null) {
            Log.e(TAG, "MediaPlayer is null");
            return;
        }
        
        try {
            if (mediaPlayer.isPlaying()) {
                mediaPlayer.pause();
                isPreparing = false;
                shouldPlayWhenReady = false;
                updatePlaybackState(PlaybackState.STATE_PAUSED);
                updateNotification("Paused");
                notifyPlaybackStateChanged();
                Log.d(TAG, "Paused successfully");
            } else {
                Log.d(TAG, "Not playing, nothing to pause");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error in pause()", e);
        }
    }

    public void stop() {
        Log.d(TAG, "stop() called");
        
        if (mediaPlayer == null) {
            Log.e(TAG, "MediaPlayer is null");
            return;
        }
        
        try {
            isPreparing = false;
            shouldPlayWhenReady = false;
            
            if (mediaPlayer.isPlaying()) {
                mediaPlayer.stop();
            }
            mediaPlayer.reset();
            
            updatePlaybackState(PlaybackState.STATE_STOPPED);
            updateNotification("Stopped");
            notifyPlaybackStateChanged();
            Log.d(TAG, "Stopped successfully");
        } catch (Exception e) {
            Log.e(TAG, "Error in stop()", e);
        }
    }

    private void updateNotification(String status) {
        if (notificationManager != null) {
            notificationManager.notify(NOTIFICATION_ID, buildNotification(status));
        }
    }

    public boolean isPlaying() {
        return mediaPlayer != null && mediaPlayer.isPlaying();
    }

    private void updatePlaybackState(int state) {
        if (mediaSession != null) {
            PlaybackState.Builder playbackStateBuilder = new PlaybackState.Builder();
            playbackStateBuilder.setState(state, 0, 1.0f);
            mediaSession.setPlaybackState(playbackStateBuilder.build());
        }
    }

    private Notification buildNotification(String status) {
        // Intent para toggle play/stop
        Intent toggleIntent = new Intent(this, AudioService.class);
        toggleIntent.setAction(ACTION_TOGGLE_PLAYBACK);
        PendingIntent togglePendingIntent = PendingIntent.getService(
            this, 1, toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        
        // Intent para abrir la app cuando se toca la notificación
        Intent openAppIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent openAppPendingIntent = PendingIntent.getActivity(
            this, 0, openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        
        boolean isPlaying = mediaPlayer != null && mediaPlayer.isPlaying();
        
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Nostalgie Radio Show")
                .setContentText(status)
                .setSmallIcon(isPlaying ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause)
                .setContentIntent(openAppPendingIntent)
                .setOngoing(true)
                .setShowWhen(false)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                    .setShowActionsInCompactView(0));
        
        // Agregar acción con icono (sin texto visible en la notificación compacta)
        if (isPlaying) {
            builder.addAction(android.R.drawable.ic_media_pause, "", togglePendingIntent);
        } else {
            builder.addAction(android.R.drawable.ic_media_play, "", togglePendingIntent);
        }
        
        return builder.build();
    }

    @Override
    public void onDestroy() {
        Log.d(TAG, "Service destroyed");
        super.onDestroy();
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
                mediaPlayer.release();
                mediaPlayer = null;
            } catch (Exception e) {
                Log.e(TAG, "Error releasing mediaPlayer", e);
            }
        }
        if (mediaSession != null) {
            try {
                mediaSession.release();
                mediaSession = null;
            } catch (Exception e) {
                Log.e(TAG, "Error releasing mediaSession", e);
            }
        }
        stopForeground(true);
    }
}


