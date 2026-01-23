package nostalgieradioshow.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
	@Override
	public void onCreate(Bundle savedInstanceState) {
		// IMPORTANTE: Registrar el plugin ANTES de llamar super.onCreate()
		registerPlugin(NativeAudioPlayerPlugin.class);
		
		super.onCreate(savedInstanceState);
		
		// Iniciar servicio de audio para reproducción en background
		Intent audioServiceIntent = new Intent(this, AudioService.class);
		if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
			startForegroundService(audioServiceIntent);
		} else {
			startService(audioServiceIntent);
		}
	}
	
	@Override
	public void onDestroy() {
		super.onDestroy();
		// Detener el servicio de audio cuando se cierra la app
		Intent audioServiceIntent = new Intent(this, AudioService.class);
		stopService(audioServiceIntent);
	}
}
