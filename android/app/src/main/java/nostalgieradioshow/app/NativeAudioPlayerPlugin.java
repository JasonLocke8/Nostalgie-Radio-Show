package nostalgieradioshow.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.os.IBinder;
import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativeAudioPlayer")
public class NativeAudioPlayerPlugin extends Plugin {

    private static final String TAG = "NativeAudioPlayerPlugin";
    
    private AudioService audioService;
    private boolean isBound = false;

    private ServiceConnection serviceConnection = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName name, IBinder service) {
            Log.d(TAG, "Service connected");
            AudioService.LocalBinder binder = (AudioService.LocalBinder) service;
            audioService = binder.getService();
            isBound = true;
            
            // Escuchar cambios de estado
            audioService.setPlaybackStateListener(isPlaying -> {
                JSObject ret = new JSObject();
                ret.put("isPlaying", isPlaying);
                notifyListeners("playbackStateChanged", ret);
            });
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            Log.d(TAG, "Service disconnected");
            isBound = false;
        }
    };

    @Override
    public void load() {
        super.load();
        Log.d(TAG, "Plugin loaded");
        Intent intent = new Intent(getContext(), AudioService.class);
        getContext().bindService(intent, serviceConnection, Context.BIND_AUTO_CREATE);
        getContext().startService(intent);
    }

    @PluginMethod
    public void play(PluginCall call) {
        Log.d(TAG, "play() called - isBound: " + isBound + ", audioService: " + (audioService != null));
        if (isBound && audioService != null) {
            audioService.play();
            call.resolve();
        } else {
            Log.e(TAG, "Audio service not available");
            call.reject("Audio service not available");
        }
    }

    @PluginMethod
    public void pause(PluginCall call) {
        Log.d(TAG, "pause() called - isBound: " + isBound + ", audioService: " + (audioService != null));
        if (isBound && audioService != null) {
            audioService.pause();
            call.resolve();
        } else {
            Log.e(TAG, "Audio service not available");
            call.reject("Audio service not available");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Log.d(TAG, "stop() called - isBound: " + isBound + ", audioService: " + (audioService != null));
        if (isBound && audioService != null) {
            audioService.stop();
            call.resolve();
        } else {
            Log.e(TAG, "Audio service not available");
            call.reject("Audio service not available");
        }
    }

    @PluginMethod
    public void isPlaying(PluginCall call) {
        JSObject ret = new JSObject();
        if (isBound && audioService != null) {
            ret.put("isPlaying", audioService.isPlaying());
        } else {
            ret.put("isPlaying", false);
        }
        call.resolve(ret);
    }

    @Override
    protected void handleOnDestroy() {
        if (isBound) {
            getContext().unbindService(serviceConnection);
            isBound = false;
        }
    }
}
