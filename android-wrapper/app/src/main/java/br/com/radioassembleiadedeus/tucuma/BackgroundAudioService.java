package br.com.radioassembleiadedeus.tucuma;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

public class BackgroundAudioService extends Service {
    public static final String ACTION_PLAY = "br.com.radioassembleiadedeus.tucuma.PLAY";
    public static final String ACTION_PAUSE = "br.com.radioassembleiadedeus.tucuma.PAUSE";
    public static final String ACTION_RESUME = "br.com.radioassembleiadedeus.tucuma.RESUME";
    public static final String ACTION_STOP = "br.com.radioassembleiadedeus.tucuma.STOP";
    public static final String EXTRA_URL = "audio_url";
    public static final String EXTRA_TITLE = "audio_title";
    private static final String CHANNEL_ID = "radio_background_audio";
    private static final int NOTIFICATION_ID = 4107;
    private MediaPlayer player;
    private String title = "Música personalizada";
    private boolean prepared = false;

    @Override public void onCreate() {
        super.onCreate();
        createNotificationChannel();
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (ACTION_PLAY.equals(action)) {
            String url = intent.getStringExtra(EXTRA_URL);
            title = intent.getStringExtra(EXTRA_TITLE);
            if (title == null || title.trim().isEmpty()) title = "Música personalizada";
            if (url != null && (url.startsWith("https://") || url.startsWith("http://"))) startPlayback(url);
        } else if (ACTION_PAUSE.equals(action)) {
            if (player != null && player.isPlaying()) player.pause();
            updateNotification();
        } else if (ACTION_RESUME.equals(action)) {
            if (player != null && prepared) {
                try { player.start(); } catch (IllegalStateException ignored) {}
            }
            updateNotification();
        } else if (ACTION_STOP.equals(action)) {
            stopPlayback();
        }
        return START_NOT_STICKY;
    }

    private void startPlayback(String url) {
        releasePlayer();
        startForeground(NOTIFICATION_ID, buildNotification(false));
        player = new MediaPlayer();
        prepared = false;
        try {
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
            player.setDataSource(url);
            player.setOnPreparedListener(mp -> {
                prepared = true;
                mp.start();
                updateNotification();
            });
            player.setOnCompletionListener(mp -> stopPlayback());
            player.setOnErrorListener((mp, what, extra) -> {
                Log.e("RadioBackgroundAudio", "Erro MediaPlayer: " + what + "/" + extra);
                stopPlayback();
                return true;
            });
            player.prepareAsync();
        } catch (Exception error) {
            Log.e("RadioBackgroundAudio", "Não foi possível iniciar áudio", error);
            stopPlayback();
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Reprodução da rádio", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Controles da música personalizada em segundo plano");
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    private Notification buildNotification(boolean isPlaying) {
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent content = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String action = isPlaying ? ACTION_PAUSE : ACTION_RESUME;
        String label = isPlaying ? "Pausar" : "Continuar";
        Intent control = new Intent(this, BackgroundAudioService.class).setAction(action);
        PendingIntent controlPending = PendingIntent.getService(this, 2, control, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        builder.setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title)
            .setContentText("Rádio Assembleia de Deus Tucumã")
            .setContentIntent(content)
            .setOngoing(isPlaying)
            .setOnlyAlertOnce(true)
            .addAction(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, label, controlPending);
        return builder.build();
    }

    private void updateNotification() {
        boolean playing = player != null && prepared && player.isPlaying();
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        manager.notify(NOTIFICATION_ID, buildNotification(playing));
    }

    private void stopPlayback() {
        releasePlayer();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) stopForeground(STOP_FOREGROUND_REMOVE);
        else stopForeground(true);
        stopSelf();
    }

    private void releasePlayer() {
        prepared = false;
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) {}
            try { player.release(); } catch (Exception ignored) {}
            player = null;
        }
    }

    @Override public void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}